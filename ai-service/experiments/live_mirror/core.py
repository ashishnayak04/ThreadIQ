"""Bounded asynchronous generation and conservative source-to-current flow.

Masks are explicit experiment annotations, not inferred semantic guarantees.
No background task may modify the active garment or publish its own result.
"""

from __future__ import annotations

import time
from collections.abc import Callable
from concurrent.futures import Future, ThreadPoolExecutor
from dataclasses import dataclass
from typing import Any

import cv2
import numpy as np


@dataclass(frozen=True)
class Frame:
    sequence: int
    captured_ns: int
    garment_version: int
    crop_transform: tuple[float, ...]
    pixels: Any


@dataclass(frozen=True)
class Replacement:
    source: Frame
    model_revision: str
    pixels: Any
    duration_ms: float


class LatestGenerator:
    """One running job, zero queued frames. Caller retries with the newest frame."""

    def __init__(self, generate: Callable[[Frame], Replacement]) -> None:
        self._generate = generate
        self._pool = ThreadPoolExecutor(max_workers=1, thread_name_prefix="live-keyframe")
        self._future: Future[Replacement] | None = None
        self.closed = False
        self.dropped = 0
        self.last_completion: dict[str, Any] | None = None

    def submit(self, frame: Frame) -> bool:
        if self.closed or self._future is not None:
            self.dropped += 1
            return False
        self._future = self._pool.submit(self._generate, frame)
        return True

    def poll(self, current: Frame, max_age_ms: float) -> tuple[Replacement | None, str]:
        self.last_completion = None
        if self._future is None or not self._future.done():
            return None, "pending"
        future, self._future = self._future, None
        result = future.result()  # Explicit provider failure; no fallback.
        reason = validity(result, current, max_age_ms)
        self.last_completion = {
            "source_sequence": result.source.sequence,
            "garment_version": result.source.garment_version,
            "generation_ms": result.duration_ms,
            "turnaround_ms": (current.captured_ns - result.source.captured_ns) / 1e6,
            "status": reason,
        }
        return (result if reason == "valid" else None), reason

    def close(self) -> None:
        self.closed = True
        # A Python thread cannot safely interrupt a CUDA call. Drain it before release.
        self._pool.shutdown(wait=True, cancel_futures=True)
        self._future = None


def validity(result: Replacement, current: Frame, max_age_ms: float) -> str:
    source = result.source
    if source.garment_version != current.garment_version:
        return "garment_changed"
    if source.crop_transform != current.crop_transform:
        return "crop_changed"
    if source.sequence > current.sequence or source.captured_ns > current.captured_ns:
        return "future_frame"
    if (current.captured_ns - source.captured_ns) / 1e6 > max_age_ms:
        return "stale"
    if result.pixels.shape != current.pixels.shape:
        return "shape_changed"
    return "valid"


def propagate(
    result: Replacement,
    current: Frame,
    edit_mask: Any,
    protect_mask: Any,
    *,
    max_age_ms: float = 700,
    max_motion_px: float = 24,
) -> tuple[Any, dict[str, Any]]:
    """Backward warp from current pixels to the ORIGINAL source keyframe.

    Forward/backward consistency and photometric residual gate the whole patch.
    These detect some failures, not semantic occlusions or unseen skin.
    protect_mask is annotated in CURRENT-frame coordinates.
    """
    start = time.perf_counter_ns()
    reason = validity(result, current, max_age_ms)
    if reason != "valid":
        return current.pixels.copy(), {"state": reason, "composition_ms": 0.0}
    original = cv2.cvtColor(result.source.pixels, cv2.COLOR_BGR2GRAY)
    target = cv2.cvtColor(current.pixels, cv2.COLOR_BGR2GRAY)
    backward = cv2.calcOpticalFlowFarneback(target, original, None, 0.5, 3, 15, 3, 5, 1.2, 0)
    forward = cv2.calcOpticalFlowFarneback(original, target, None, 0.5, 3, 15, 3, 5, 1.2, 0)
    height, width = target.shape
    yy, xx = np.mgrid[:height, :width].astype(np.float32)
    mx, my = xx + backward[..., 0], yy + backward[..., 1]

    def warp(image: Any) -> Any:
        return cv2.remap(image, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)

    region = warp(edit_mask.astype(np.float32) / 255) > 0.99
    in_bounds = (mx >= 0) & (my >= 0) & (mx < width - 1) & (my < height - 1)
    fb_error = np.linalg.norm(backward + warp(forward), axis=2)
    photo_error = np.abs(warp(original).astype(float) - target.astype(float))
    reliable = in_bounds & (fb_error < 1.5) & (photo_error < 35)
    count = int(region.sum())
    coverage = float(reliable[region].mean()) if count else 0.0
    motion = float(np.percentile(np.linalg.norm(backward[region], axis=1), 95)) if count else 0
    state = (
        "replacement"
        if count and coverage >= 0.97 and motion <= max_motion_px
        else "motion_rejected"
    )
    output = current.pixels.copy()
    if state == "replacement":
        # Binary full replacement inside mask; no translucent old-shirt leakage.
        # Do not punch flow holes in the patch: reject the whole patch above instead.
        alpha = (region & (protect_mask < 128))[..., None]
        output = np.where(alpha, warp(result.pixels), output).astype(np.uint8)
    return output, {
        "state": state,
        "flow_coverage": coverage,
        "motion_p95_px": motion,
        "frame_age_ms": (current.captured_ns - result.source.captured_ns) / 1e6,
        "composition_ms": (time.perf_counter_ns() - start) / 1e6,
    }


def distribution(values: list[float]) -> dict[str, float | int | None]:
    return {
        "n": len(values),
        "p50": float(np.percentile(values, 50)) if values else None,
        "p95": float(np.percentile(values, 95)) if values else None,
    }
