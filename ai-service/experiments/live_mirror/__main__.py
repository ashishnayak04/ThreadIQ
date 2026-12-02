"""Run from ai-service: python -m experiments.live_mirror --help."""

from __future__ import annotations

import argparse
import hashlib
import json
import platform
import time
from itertools import pairwise
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from .core import Frame, LatestGenerator, Replacement, distribution, propagate


def image(path: Path, size: tuple[int, int], gray: bool = False) -> Any:
    result = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE if gray else cv2.IMREAD_COLOR)
    if result is None:
        raise ValueError(f"Cannot decode {path.name}")
    return cv2.resize(result, size, interpolation=cv2.INTER_NEAREST if gray else cv2.INTER_AREA)


def digest(path: Path) -> str:
    value = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            value.update(block)
    return value.hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Local-only ThreadIQ live experiment; no hosted APIs"
    )
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--mode", choices=("overlay", "replacement"), required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--authorized-media", action="store_true", required=True)
    parser.add_argument("--preview", action="store_true", help="Requires GUI-enabled OpenCV")
    parser.add_argument(
        "--record", action="store_true", help="Explicitly persist processed video locally"
    )
    parser.add_argument("--max-frames", type=int, default=300)
    args = parser.parse_args()
    spec = json.loads(args.manifest.read_text(encoding="utf-8"))
    root = args.manifest.resolve().parent
    width, height = spec.get("size", [256, 384])
    if width / height != 2 / 3 or not (64 <= width <= 576 and 96 <= height <= 864):
        raise ValueError("Use bounded 2:3 processing size, e.g. [256,384]")
    size = (width, height)
    selections = spec["selections"]
    if not selections or selections[0]["at_sequence"] != 0:
        raise ValueError("First garment selection must start at sequence 0")
    if any(a["at_sequence"] >= b["at_sequence"] for a, b in pairwise(selections)):
        raise ValueError("Selections must have strictly increasing sequence numbers")
    garment_paths = [root / selection["garment"] for selection in selections]
    garments = [image(path, size) for path in garment_paths]
    edits = {int(seq): image(root / path, size, True) for seq, path in spec["edit_masks"].items()}
    protection = spec["protection_masks"]  # Every sequence must have a reviewed current-frame mask.
    revision = spec.get("model_revision")
    pipeline = None
    warmup_ms = None
    precision = None
    gpu_name = None
    if args.mode == "replacement":
        if not revision or not spec.get("weights_dir"):
            raise ValueError(
                "Replacement requires an explicit local FASHN weights_dir and model_revision"
            )
        try:
            import torch
            from fashn_vton import TryOnPipeline
            from PIL import Image
        except ImportError as exc:
            raise RuntimeError(
                "Replacement unavailable: install local CUDA PyTorch and pinned FASHN in a separate environment; no provider fallback"
            ) from exc

        if not torch.cuda.is_available():
            raise RuntimeError(
                "Replacement inference unavailable: CUDA required by this experiment"
            )
        start = time.perf_counter_ns()
        pipeline = TryOnPipeline(weights_dir=str(root / spec["weights_dir"]), device="cuda")
        precision = str(pipeline.inference_dtype)
        gpu_name = torch.cuda.get_device_name()
        garment_images = [Image.open(path).convert("RGB") for path in garment_paths]
        # Warm up without person data; excluded from generation percentiles.
        pipeline(
            Image.new("RGB", size),
            garment_images[0],
            category="tops",
            garment_photo_type="flat-lay",
            seed=42,
        )
        torch.cuda.synchronize()
        warmup_ms = (time.perf_counter_ns() - start) / 1e6
        torch.cuda.reset_peak_memory_stats()

    def generate(frame: Frame) -> Replacement:
        assert pipeline is not None
        start = time.perf_counter_ns()
        out = pipeline(
            Image.fromarray(cv2.cvtColor(frame.pixels, cv2.COLOR_BGR2RGB)),
            garment_images[frame.garment_version - 1],
            category="tops",
            garment_photo_type="flat-lay",
            seed=42,
        ).images[0]
        torch.cuda.synchronize()
        pixels = cv2.resize(cv2.cvtColor(np.array(out), cv2.COLOR_RGB2BGR), size)
        return Replacement(frame, revision, pixels, (time.perf_counter_ns() - start) / 1e6)

    worker = LatestGenerator(generate) if pipeline is not None else None
    source = spec["source"]
    capture = cv2.VideoCapture(
        int(source["camera"]) if "camera" in source else str(root / source["video"])
    )
    args.output.mkdir(parents=True, exist_ok=True)
    records: list[dict[str, Any]] = []
    writer = None
    active = None
    version = 1
    started = time.perf_counter_ns()
    first_replacement_ms = None
    turnarounds: list[float] = []
    gpu_ms = 0.0
    failure = None
    try:
        if not capture.isOpened():
            raise RuntimeError(
                "Camera denied/unavailable or video cannot be opened; use photo mode"
            )
        fps = capture.get(cv2.CAP_PROP_FPS) or 30
        if args.record:
            writer = cv2.VideoWriter(
                str(args.output / "processed.avi"), cv2.VideoWriter_fourcc(*"MJPG"), fps, size
            )
            if not writer.isOpened():
                raise RuntimeError("Recording encoder unavailable")
        for sequence in range(args.max_frames):
            deadline = started + int(sequence / fps * 1e9)
            remaining = (deadline - time.perf_counter_ns()) / 1e9
            if remaining > 0:
                time.sleep(remaining)
            tick = time.perf_counter_ns()
            ok, raw = capture.read()
            if not ok:
                break
            next_version = sum(selection["at_sequence"] <= sequence for selection in selections)
            if next_version != version:
                version = next_version
                active = None
            # Explicit center crop; keep transform attached to every generation.
            rh, rw = raw.shape[:2]
            cw, ch = min(rw, int(rh * 2 / 3)), min(rh, int(rw * 3 / 2))
            x, y = (rw - cw) // 2, (rh - ch) // 2
            pixels = cv2.resize(raw[y : y + ch, x : x + cw], size)
            frame = Frame(sequence, tick, version, (x, y, cw, ch, width, height), pixels)
            mask_path = protection.get(str(sequence))
            protect = (
                image(root / mask_path, size, True)
                if mask_path
                else np.full((height, width), 255, np.uint8)
            )
            event: dict[str, Any] = {
                "sequence": sequence,
                "captured_ns": tick,
                "playback_lag_ms": max(0, (tick - deadline) / 1e6),
                "garment_version": version,
                "crop_transform": frame.crop_transform,
                "model_revision": revision,
                "state": "preparing",
            }
            if worker:
                result, reason = worker.poll(frame, spec.get("max_age_ms", 700))
                event["result_status"] = reason
                if worker.last_completion:
                    event["completion"] = worker.last_completion
                    turnarounds.append(worker.last_completion["turnaround_ms"])
                    gpu_ms += worker.last_completion["generation_ms"]
                if result:
                    active = result
                if sequence in edits and mask_path is not None:
                    worker.submit(frame)
            output = pixels.copy()
            if mask_path is None:
                event["state"] = "missing_protection_annotation"
            elif args.mode == "overlay":
                # Same flow baseline, intentionally NOT clothing removal.
                if active is None and sequence in edits:
                    edit = edits[sequence]
                    garment = garments[version - 1]
                    overlay = np.where((edit > 127)[..., None], garment, pixels)
                    active = Replacement(frame, "overlay-no-generator", overlay, 0)
                if active:
                    output, measured = propagate(
                        active,
                        frame,
                        edits[active.source.sequence],
                        protect,
                        max_age_ms=spec.get("max_age_ms", 700),
                    )
                    event.update(measured)
                    if event["state"] == "replacement":
                        event["state"] = "overlay_only"
                    else:
                        active = None
                else:
                    event["state"] = "missing_edit_annotation"
            elif active:
                output, measured = propagate(
                    active,
                    frame,
                    edits[active.source.sequence],
                    protect,
                    max_age_ms=spec.get("max_age_ms", 700),
                )
                event.update(measured)
                event["source_sequence"] = active.source.sequence
                if event["state"] == "replacement" and first_replacement_ms is None:
                    first_replacement_ms = (time.perf_counter_ns() - started) / 1e6
            label = "OVERLAY ONLY" if args.mode == "overlay" else "EXPERIMENTAL REPLACEMENT"
            cv2.putText(output, label, (4, 15), cv2.FONT_HERSHEY_SIMPLEX, 0.32, (255, 255, 255), 1)
            encode_start = time.perf_counter_ns()
            encoded_ok, _ = cv2.imencode(".jpg", output)
            if not encoded_ok:
                raise RuntimeError("Encoding failed")
            event["encode_ms"] = (time.perf_counter_ns() - encode_start) / 1e6
            if writer:
                writer.write(output)
            if args.preview:
                cv2.imshow("ThreadIQ local experiment", output)
            event["local_processing_ms"] = (time.perf_counter_ns() - tick) / 1e6
            records.append(event)
            if args.preview and cv2.waitKey(1) & 0xFF == ord("q"):
                break
    except Exception as exc:
        failure = {"type": type(exc).__name__, "message": str(exc)}
        raise
    finally:
        capture.release()
        if writer:
            writer.release()
        if args.preview:
            cv2.destroyAllWindows()
        if worker:
            worker.close()
        peak_vram = torch.cuda.max_memory_allocated() if pipeline is not None else None
        pipeline = None
        if worker:
            torch.cuda.empty_cache()
        elapsed_s = (time.perf_counter_ns() - started) / 1e9
        report = {
            "status": "failed" if failure else "experiment_only",
            "failure": failure,
            "mode": args.mode,
            "hardware": platform.platform(),
            "opencv": cv2.__version__,
            "numpy": np.__version__,
            "size": size,
            "garment_sha256": [digest(path) for path in garment_paths],
            "model_revision_user_supplied": revision,
            "warmup_ms": warmup_ms,
            "gpu_name": gpu_name,
            "precision": precision,
            "inference_settings": {
                "steps": 30,
                "guidance_scale": 1.5,
                "seed": 42,
                "category": "tops",
                "segmentation_free": True,
                "garment_photo_type": "flat-lay",
            },
            "frames": len(records),
            "elapsed_s_including_drain": elapsed_s,
            "display_fps": None,
            "network_ms": None,
            "decode_render_ms": None,
            "local_processing_ms": distribution([r["local_processing_ms"] for r in records]),
            "playback_lag_ms": distribution([r["playback_lag_ms"] for r in records]),
            "keyframe_turnaround_ms": distribution(turnarounds),
            "first_replacement_ms": first_replacement_ms,
            "generation_wall_ms_per_active_minute": gpu_ms * 60 / elapsed_s if elapsed_s else None,
            "gpu_kernel_time_ms": None,
            "peak_allocated_vram_bytes": peak_vram,
            "generation_submissions_dropped": worker.dropped if worker else 0,
            "note": "Local processing excludes network/browser/display scanout. No target claimed.",
        }
        (args.output / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        (args.output / "frames.jsonl").write_text(
            "\n".join(json.dumps(r) for r in records), encoding="utf-8"
        )
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
