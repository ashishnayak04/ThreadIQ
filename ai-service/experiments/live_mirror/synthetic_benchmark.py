"""Synthetic flow microbenchmark. NOT a person, model, display or quality benchmark."""

import argparse
import json
import platform
import time
from pathlib import Path

import cv2
import numpy as np

from .core import Frame, Replacement, distribution, propagate


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    rng = np.random.default_rng(42)
    pixels = rng.integers(20, 230, (384, 256, 3), dtype=np.uint8)
    mask = np.zeros((384, 256), np.uint8)
    mask[100:300, 60:200] = 255
    protect = np.zeros_like(mask)
    protect[180:200] = 255
    generated = pixels.copy()
    generated[mask > 0] = (180, 40, 20)
    source = Frame(0, 1_000_000_000, 1, (0, 0, 256, 384), pixels)
    result = Replacement(source, "synthetic-pixels-NOT-INFERENCE", generated, 0)
    samples, encoding, states = [], [], {}
    for index in range(130):
        dx, dy = index % 4, index % 3
        current_pixels = cv2.warpAffine(pixels, np.float32([[1, 0, dx], [0, 1, dy]]), (256, 384))
        current = Frame(
            index, source.captured_ns + 30_000_000, 1, source.crop_transform, current_pixels
        )
        output, stats = propagate(result, current, mask, protect)
        start = time.perf_counter_ns()
        cv2.imencode(".jpg", output)
        duration = (time.perf_counter_ns() - start) / 1e6
        if index >= 10:
            samples.append(stats["composition_ms"])
            encoding.append(duration)
            states[stats["state"]] = states.get(stats["state"], 0) + 1
    args.output.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(
        str(args.output / "synthetic-flow.png"), np.hstack((pixels, current_pixels, output))
    )
    report = {
        "scope": "Synthetic texture flow microbenchmark only; NO try-on inference or person media",
        "hardware": "Intel Core i5-12450H / Intel UHD / 16,857,817,088 bytes RAM; CPU OpenCV",
        "platform": platform.platform(),
        "python": platform.python_version(),
        "opencv": cv2.__version__,
        "numpy": np.__version__,
        "resolution": [256, 384],
        "opencv_threads": cv2.getNumThreads(),
        "warmup_frames": 10,
        "flow_and_composition_ms": distribution(samples),
        "jpeg_encode_ms": distribution(encoding),
        "states": states,
        "display_fps": None,
        "tracking_ms": None,
        "network_ms": None,
        "first_replacement_ms": None,
        "generated_keyframe_ms": None,
        "vram_bytes": None,
        "gpu_time_per_minute": None,
        "quality_gate": "not evaluated",
        "targets_met": "not established",
    }
    (args.output / "synthetic-report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
