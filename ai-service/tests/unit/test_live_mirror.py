"""CPU correctness checks; synthetic pixels never establish try-on quality."""

from concurrent.futures import Future
from threading import Event

import cv2
import numpy as np
import pytest
from experiments.live_mirror.core import Frame, LatestGenerator, Replacement, propagate, validity


def fixture():
    rng = np.random.default_rng(42)
    pixels = rng.integers(0, 255, (96, 64, 3), dtype=np.uint8)
    mask = np.zeros((96, 64), np.uint8)
    mask[20:70, 15:50] = 255
    frame = Frame(0, 1_000_000_000, 1, (0, 0, 64, 96), pixels)
    generated = pixels.copy()
    generated[mask > 0] = (20, 40, 220)
    return frame, Replacement(frame, "synthetic-test-only", generated, 10), mask


@pytest.mark.parametrize(
    "seq,ns,version,crop,reason",
    [
        (1, 1_010_000_000, 2, (0, 0, 64, 96), "garment_changed"),
        (1, 1_800_000_000, 1, (0, 0, 64, 96), "stale"),
        (1, 1_010_000_000, 1, (1, 0, 64, 96), "crop_changed"),
        (-1, 1_010_000_000, 1, (0, 0, 64, 96), "future_frame"),
    ],
)
def test_rejected_results_leave_camera_untouched(seq, ns, version, crop, reason):
    source, result, mask = fixture()
    current = Frame(seq, ns, version, crop, source.pixels)
    output, stats = propagate(result, current, mask, np.zeros_like(mask))
    assert stats["state"] == reason
    np.testing.assert_array_equal(output, source.pixels)


def test_current_protected_pixels_and_background_are_preserved():
    source, result, mask = fixture()
    protection = np.zeros_like(mask)
    protection[30:40] = 255
    output, stats = propagate(result, source, mask, protection)
    assert stats["state"] == "replacement"
    np.testing.assert_array_equal(output[protection > 0], source.pixels[protection > 0])
    np.testing.assert_array_equal(output[mask == 0], source.pixels[mask == 0])
    np.testing.assert_array_equal(
        output[(mask > 0) & (protection == 0)], result.pixels[(mask > 0) & (protection == 0)]
    )


def test_backward_flow_moves_replacement_in_correct_direction():
    source, result, mask = fixture()
    transform = np.float32([[1, 0, 2], [0, 1, 1]])
    moved = cv2.warpAffine(source.pixels, transform, (64, 96))
    current = Frame(1, source.captured_ns + 33_000_000, 1, source.crop_transform, moved)
    output, stats = propagate(result, current, mask, np.zeros_like(mask))
    assert stats["state"] == "replacement"
    np.testing.assert_array_equal(output[30:60, 25:40], result.pixels[29:59, 23:38])


def test_scene_cut_rejects_whole_patch():
    source, result, mask = fixture()
    current = Frame(
        1, source.captured_ns + 33_000_000, 1, source.crop_transform, np.zeros_like(source.pixels)
    )
    output, stats = propagate(result, current, mask, np.zeros_like(mask))
    assert stats["state"] == "motion_rejected"
    np.testing.assert_array_equal(output, current.pixels)


def test_late_old_garment_is_discarded_and_queue_bounded():
    source, result, _ = fixture()
    entered, release = Event(), Event()

    def generate(_):
        entered.set()
        assert release.wait(2)
        return result

    worker = LatestGenerator(generate)
    try:
        assert worker.submit(source)
        assert entered.wait(2)
        assert not worker.submit(source)
        assert worker.dropped == 1
        release.set()
        worker._future.result(timeout=2)
        newer = Frame(1, source.captured_ns + 10_000_000, 2, source.crop_transform, source.pixels)
        assert worker.poll(newer, 700) == (None, "garment_changed")
        assert validity(result, newer, 700) == "garment_changed"
    finally:
        release.set()
        worker.close()
    assert not worker.submit(source)


def test_provider_failure_is_not_an_overlay():
    source, _, _ = fixture()
    worker = LatestGenerator(lambda _: None)
    failed = Future()
    failed.set_exception(RuntimeError("inference unavailable"))
    worker._future = failed
    try:
        with pytest.raises(RuntimeError, match="inference unavailable"):
            worker.poll(source, 700)
    finally:
        worker.close()


def test_rejected_generation_is_still_measured():
    source, result, _ = fixture()
    worker = LatestGenerator(lambda _: result)
    completed = Future()
    completed.set_result(result)
    worker._future = completed
    try:
        current = Frame(
            1, source.captured_ns + 5_000_000_000, 1, source.crop_transform, source.pixels
        )
        assert worker.poll(current, 700) == (None, "stale")
        assert worker.last_completion["turnaround_ms"] == 5000
        assert worker.last_completion["generation_ms"] == 10
    finally:
        worker.close()


def test_cli_playback_and_recording_are_opt_in(tmp_path, monkeypatch):
    import json
    import sys

    from experiments.live_mirror.__main__ import main

    source, _, mask = fixture()
    writer = cv2.VideoWriter(
        str(tmp_path / "input.avi"), cv2.VideoWriter_fourcc(*"MJPG"), 30, (64, 96)
    )
    assert writer.isOpened()
    for _ in range(4):
        writer.write(source.pixels)
    writer.release()
    cv2.imwrite(str(tmp_path / "garment.png"), source.pixels)
    cv2.imwrite(str(tmp_path / "edit.png"), mask)
    cv2.imwrite(str(tmp_path / "protect.png"), np.zeros_like(mask))
    manifest = {
        "source": {"video": "input.avi"},
        "size": [64, 96],
        "selections": [{"at_sequence": 0, "garment": "garment.png"}],
        "edit_masks": {"0": "edit.png"},
        "protection_masks": {str(i): "protect.png" for i in range(4)},
    }
    (tmp_path / "manifest.json").write_text(json.dumps(manifest))
    monkeypatch.setattr(
        sys,
        "argv",
        [
            "live_mirror",
            "--manifest",
            str(tmp_path / "manifest.json"),
            "--output",
            str(tmp_path / "out"),
            "--mode",
            "overlay",
            "--authorized-media",
        ],
    )
    main()
    report = json.loads((tmp_path / "out/report.json").read_text())
    assert report["frames"] == 4
    assert report["first_replacement_ms"] is None
    assert not (tmp_path / "out/processed.avi").exists()
    assert report["display_fps"] is None


def test_camera_denial_releases_capture_and_reports_failure(tmp_path, monkeypatch):
    import json
    import sys

    from experiments.live_mirror.__main__ import main

    source, _, mask = fixture()
    cv2.imwrite(str(tmp_path / "garment.png"), source.pixels)
    cv2.imwrite(str(tmp_path / "mask.png"), mask)
    manifest = {
        "source": {"camera": 0},
        "size": [64, 96],
        "selections": [{"at_sequence": 0, "garment": "garment.png"}],
        "edit_masks": {"0": "mask.png"},
        "protection_masks": {},
    }
    (tmp_path / "manifest.json").write_text(json.dumps(manifest))
    released = []

    class DeniedCamera:
        def isOpened(self):
            return False

        def release(self):
            released.append(True)

    monkeypatch.setattr(cv2, "VideoCapture", lambda _: DeniedCamera())
    monkeypatch.setattr(
        sys,
        "argv",
        [
            "live_mirror",
            "--manifest",
            str(tmp_path / "manifest.json"),
            "--output",
            str(tmp_path / "out"),
            "--mode",
            "overlay",
            "--authorized-media",
        ],
    )
    with pytest.raises(RuntimeError, match="Camera denied"):
        main()
    assert released == [True]
    assert json.loads((tmp_path / "out/report.json").read_text())["frames"] == 0
