# ThreadIQ local live-mirror experiment

This is an isolated feasibility harness, **not a customer live mirror**. The production photo flow, authentication, storage and saved looks are untouched. No new API or hosted provider is registered. It compares a flow-warped overlay control with an optional local FASHN-generated person replacement. Replacement inference has not run on the current Intel UHD machine; no CUDA PyTorch or weights are installed.

## Run the measured CPU control

From `ai-service` in PowerShell:

```powershell
.\.venv\Scripts\python.exe -m experiments.live_mirror.synthetic_benchmark --output ../docs/research/live-mirror-results
.\.venv\Scripts\python.exe -m pytest tests/unit/test_live_mirror.py -q
```

New environments need `pip install -e '.[dev,live-experiment]'`. Use a separate environment for FASHN to avoid changing production dependencies. The synthetic benchmark needs no person media and measures only CPU optical flow/composition and JPEG encoding. Its generated pixels are explicitly synthetic fixtures, never evidence of try-on inference.

## Authorized playback and optional replacement

Copy `manifest.example.json` beside your authorized files. Paths resolve relative to that manifest. Prepare an adult, front-facing upper-body recording and flat-lay garment photos. Keep that input directory outside Git. Add its local path to `.git/info/exclude` if it is inside the checkout.

`edit_masks` maps **source sequence numbers** to reviewed binary PNGs in the cropped processing coordinates. White covers the union of old clothing, new clothing and areas requiring reconstructed skin, including the old sleeves for a sleeveless replacement. Black preserves the source. A too-small mask leaks the original garment; a too-large one can overwrite identity. This requires human quality review.

`protection_masks` maps **every displayed sequence** to a current-frame binary PNG: white preserves face, hair, hands/arms and background as appropriate; black permits replacement. It must account for parts the generator should reconstruct rather than blindly preserving all original garment pixels. Missing annotations show only the original view. Empty protection masks are acceptable only for synthetic fixtures, not as evidence of semantic preservation. Masks are resized with nearest-neighbor interpolation; annotation dimensions must describe the center-cropped 2:3 view. They are not automatic parsing.

Selections switch garments without reopening input. Versioned results from an earlier garment are discarded. Add edit masks at frequent eligible keyframes. The example's sparse masks demonstrate the schema, not a viable refresh cadence.

```powershell
.\.venv\Scripts\python.exe -m experiments.live_mirror --manifest D:/AuthorizedTrials/manifest.json --mode overlay --authorized-media --output D:/AuthorizedTrials/overlay-results
.\.venv\Scripts\python.exe -m experiments.live_mirror --manifest D:/AuthorizedTrials/manifest.json --mode replacement --authorized-media --output D:/AuthorizedTrials/replacement-results
```

`--authorized-media` is the operator's explicit assertion of permission, not an implemented consent system. There are no uploads. By default only metadata/timing reports are written; `--record` explicitly persists processed frames in `processed.avi` until you delete them. Input files and model caches remain where the operator placed them. No automatic retention policy is implemented. Do not check private recordings or outputs into Git.

For local camera input replace `source` with `{"camera":0}`. Current-frame annotations are still required, so this is principally a repeatable-playback harness, not an automatic wearable-camera feature. `--preview` opens an OpenCV window only when requested and requires GUI-enabled OpenCV instead of the headless wheel; `q` exits. Headless runs open no windows. Input acquisition, flow and composition are synchronous CPU work and can miss frame deadlines. `playback_lag_ms` exposes that instead of claiming real-time display. Webcam timestamps are host-read start times, not sensor exposure timestamps.

For replacement, supply an existing CUDA host with sufficient memory and a separately installed upstream FASHN checkout, pinned to the recorded code SHA. Review the [upstream instructions](https://github.com/fashn-AI/fashn-vton-1.5), [main weights](https://huggingface.co/fashn-ai/fashn-vton-1.5) and [parser license](https://github.com/fashn-AI/fashn-human-parser/blob/main/LICENSE) first. Provision main, DWPose and parser weights locally before the run; upstream initialization can download missing public weights. No private media is sent by this harness. Record actual weight hashes, package freeze, CUDA/driver versions, GPU and parser checkpoint revisions with the run. The manifest revision is a user-supplied label, not verified provenance. Do not use the example placeholder as benchmark evidence.

The adapter uses the **unaltered reference pipeline**, including its parser, 30 steps, CFG 1.5, seed 42, segmentation-free person and flat-lay garment. Initialization plus synthetic warmup is recorded separately. The pipeline stays resident for the session, and garment images are decoded once per selection. Model-level garment pose/tensor caching has not been implemented. FASHN's 576×864 output is resized to the 2:3 experiment frame; report both resolutions. Reduced composition resolution does not reduce model generation resolution.

## Interpretation and limits

One background generation may run; no waiting generation frames are retained. The next submission uses the newest eligible frame. Results carry sequence, host monotonic timestamp, garment version, crop transform and model revision. Rejected completions still contribute to turnaround timings. Source-to-current forward/backward Farneback flow avoids accumulated sequential drift. Whole-patch coverage, photometric error, displacement and age checks reject some invalid motion. Protection masks apply in current coordinates. There is no blend between old and new keyframes yet, so accepted updates may flicker.

The 700 ms default age gate deliberately rejects multi-second FASHN results. Increasing `max_age_ms` can help inspect static quality, but cannot establish the proposed freshness target. A 5-second generator will not become a live generator because the camera is smooth. Warping cannot create unseen surfaces or reconstruct newly exposed skin. Flow consistency cannot certify body-part ordering, torso yaw, crossed arms or hallucination quality. Whole-patch rejection returns directly to the original; graceful fading remains future browser work.

Reports separate local read/decode/flow/encode processing, generation turnaround and warmup. Display FPS, browser rendering, remote network, sensor latency and GPU kernel time remain null. Generation wall time per active minute excludes discarded work drained at shutdown and is **not** GPU utilization or billable GPU seconds. Peak allocated CUDA memory excludes other processes, driver overhead and some ONNX allocations. Record external GPU telemetry for VRAM/GPU-time claims. First replacement is one observation per session; collect at least 20 independent warm sessions before reporting its p95.

`finally` releases video capture, recording and optional windows, drains the generation thread, drops the pipeline and clears the PyTorch cache. A running CUDA call cannot be interrupted safely by a Python thread; exit may wait for it. A process-isolated cancellable GPU worker, timeout/restart, authenticated binary transport, inference reconnect, semantic segmentation, browser worker and capture/save integration remain blocked product work. No fallback changes replacement into an overlay.

## Validation matrix still required

Use identical recordings/settings for both modes, retain frame logs, and review original/replacement side by side. Cover plain, striped, printed tops; contrasting old colors and silhouettes; sleeveless over sleeves; varied adult bodies and skin tones; hair over shoulders; lateral movement and gentle turns; crossed arms/large motions as recovery cases. Grade old-clothing leakage, skin reconstruction, neckline/sleeve/hem edges, print fidelity, identity, flicker and alignment **per case**. Repeat garment switches during generation, stale results, missing annotations, denied camera and cleanup. Camera-denial/cleanup, switch races and inference failure have automated synthetic coverage. Network/reconnect and real-camera quality have no implementation or measurements yet.

The current benchmark misses the local 100 ms composition target. Do not enable a customer live-mode CTA until authorized person trials, generation, semantic occlusion, browser display and transport all have measured evidence.
