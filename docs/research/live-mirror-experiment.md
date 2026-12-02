# Live mirror: verified direction and first experiment

2 December 2026. **Experimental; genuine moving-person replacement has not been demonstrated.** The user has confirmed that no CUDA host or person media will be supplied. No resources were purchased, private media uploaded, models downloaded, public deployment made or commits pushed.

## Outcome

Implemented an isolated [local experiment](../../ai-service/experiments/live_mirror/README.md), a flow-warped overlay control, an optional local reference-FASHN generator, generation/version/age guards, explicit protection annotations and reproducible timing reports. The photo fitting room and approved visual design remain unchanged. No live mode is advertised in the customer app.

CPU-only synthetic validation passed. It does **not** establish garment replacement quality, photo-model equivalence, physical fit or a responsive live experience. The local composition target was missed; GPU targets and the adult-person validation matrix remain unmeasured. Product UI implementation is deferred because the technical replacement gate has not passed.

## Source verification and tool availability

[Fresh source fingerprints](live-mirror-recheck.json) contain pinned commit IDs, root files, readme/license hashes, access errors and maintenance timestamps. Reproduce with `python scripts/recheck-live-sources.py` from the repository root. No model code is executed by that script. GitHub's detected license is recorded as metadata, never as clearance.

- **Parallel:** public Search succeeded (`search_33fdad947d79e8f02491310b1907b500`). Deep Research returned `UNAUTHORIZED` and requires OAuth. No research response ID was returned and no duplicate billable retry was made.
- **SciSpace:** search succeeded, including an exact LiveVVT paper match. Search summaries are discovery aids; release findings below use official sources.
- **GitHub:** public API/raw HTTP worked for most projects. There is no dedicated GitHub connector exposed. CatVTON and CatV2TON direct repository API requests returned 404; indexed official pages/model cards remained accessible. Do not infer a license revocation or repository deletion from that access error.
- **Web:** official repository pages, source, model cards and papers were accessible. No specialist code/checkpoint reproducibility execution was possible.
- **Product Design:** local index, context preflight and existing-design guidance used. No saved context exists. No callable Product Design browser or canvas tools are exposed here. No new rendered product screen or visual QA is claimed. Existing source references remain `design-qa.md` and `docs/audit/`.

## Verified shortlist

All performance below is **author-reported**, not measured by ThreadIQ. An available source/checkpoint is not a reproducible deployment until its environment, inputs and full dependency chain have been tested. Dataset photos and garment assets need their own permissions for every candidate.

| Candidate and official evidence | Release, modality and preprocessing | Separate rights and feasibility finding |
| --- | --- | --- |
| [FASHN v1.5 code](https://github.com/fashn-AI/fashn-vton-1.5), [weights](https://huggingface.co/fashn-ai/fashn-vton-1.5) | Inference source, main weights and DWPose download script available. Still-image person/garment conditioning; pose and parser preprocessing. Model output 576×864, approximately 8 GB VRAM and 5 seconds on H100. No released live-camera path in this pipeline. | Main code/weights Apache-2.0. Human parser inherits NVIDIA SegFormer noncommercial research/evaluation terms. DWPose/YOLOX checkpoint provenance must be checked separately; Apache on the main model does not cover them. No external diffusion base model is loaded by this architecture. First still-quality candidate, insufficient advertised refresh speed. |
| [Leffa code](https://github.com/franciszzj/Leffa), [weights](https://huggingface.co/franciszzj/Leffa) | Source and image try-on/pose-transfer checkpoints available; author reports float16 image generation in 6 seconds on A100. Demo uses SCHP and DensePose. Not continuous video. | Code and weight-card labels MIT. That is not clearance for bundled pretrained components, SD/base-model assets, parser weights or datasets; complete component audit unresolved. Quality comparison candidate, no established subsecond camera latency. |
| [CatVTON card](https://huggingface.co/zhengchong/CatVTON), [IDM-VTON code](https://github.com/yisol/IDM-VTON), [IDM card](https://huggingface.co/yisol/IDM-VTON) | Still-image implementations/checkpoints. CatVTON direct source access failed in the recheck. IDM documented evaluation uses 768×1024, 30 steps and DensePose; demo has human segmentation. Neither is a native continuous-live pipeline. | Cards label CC BY-NC-SA 4.0; IDM README explicitly applies this to code and checkpoints. Diffusion bases, SCHP/DensePose/OpenPose and assets retain separate terms. Existing hosted ThreadIQ adapter is a still-job adapter, not a live worker. No measured hardware minimum established here. |
| [SwiftTry code](https://github.com/VinAIResearch/SwiftTry), [linked weights](https://huggingface.co/NMHung/SwiftTry) | Training and inference source, video/image scripts and linked checkpoints exist. Prepared pose/video inputs, temporal attention and ShiftCaching. Recorded-video/chunk processing; no demonstrated camera latency. | Source BSD-3-Clause; weight page has no model card. README uses Stable Diffusion v1.5 and contains a commented SD-Turbo licensing caveat. Inspect the actual selected configuration/base checkpoint; do not assign BSD to the complete stack. Reproduction and weight terms unresolved. |
| [CatV2TON code](https://github.com/Zheng-Chong/CatV2TON), [weights](https://huggingface.co/zhengchong/CatV2TON) | Indexed README lists released 256/512 checkpoints and image/video evaluation scripts. Direct API recheck failed. DensePose/EasyAnimate components are visible in the indexed tree. Offline video, not verified continuous capture. | Weight card CC BY-NC-ND 4.0; card body empty. Code/component/base-model rights and environment need direct retrieval. Do not borrow CatVTON's memory footprint. Not selected for the first runnable experiment. |
| [MagicTryOn / Turbo](https://github.com/vivoCameraResearch/Magic-TryOn), [Turbo weights](https://huggingface.co/LuckyLiGY/MagicTryOn-Turbo) | Code and linked checkpoints, including Turbo, released. Customized video preprocessing produces agnostic, mask and DensePose clips. Turbo command invokes bidirectional inference. Fast clip generation is not end-to-end live latency. | README explicitly says code/checkpoints/demo CC BY-NC-SA 4.0 despite an Apache-linked badge. Wan2.1-I2V-14B, SCHP, OpenPose and DensePose have separate rights. CUDA video-model path, not appropriate for this Intel-only host; exact end-to-end VRAM/time unmeasured. |
| [LiveMirror paper](https://arxiv.org/html/2611.30461v1) | Architecture lead: asynchronous keyframes plus optical flow and blended refreshes. Authors report 25 FPS display at 720p and 370–490 ms keyframes on RTX 4080 16 GB. Those are distinct metrics, not an arbitrary-garment camera SLA. No author-linked runnable source/weights verified. | CatVTON upstream restrictions still matter. Paper distribution permission does not license implementation or trained weights. No implementation reproduced here. Small synthetic motion tests do not validate crossed arms or novel surfaces. |
| [LiveVVT official repository](https://github.com/caoyushe/LiveVVT), [paper](https://arxiv.org/html/2608.26714v2) | **Correction:** official repo found at `caoyushe/LiveVVT`, but its pinned tree contains only README and LICENSE; README says code is under preparation. No runnable code or released weights verified. Authors report 22.39 FPS generation and 1.56 seconds to first chunk at 512×384. Eight A100 80 GB is a training setup, not a verified inference requirement. | Repository Apache-2.0 currently covers the published stub, not missing checkpoints. Paper CC BY-NC-ND is separate. Do not build against an unreleased implementation. |
| [StreamDiffusionV2 code](https://github.com/chenfengxu714/StreamDiffusionV2), [project](https://streamdiffusionv2.github.io/) | Released general video generation/streaming infrastructure, Linux/CUDA, single/multi-GPU paths. Headline 58.28/64.52 FPS uses four H100 GPUs. No garment-identity try-on conditioning is supplied by those throughput claims. | Code Apache-2.0; selected base/checkpoint licenses separate. Not a drop-in clothing replacement model. Useful scheduling/cache reference, not a laptop performance baseline. |
| [Drakit0/Try-On](https://github.com/Drakit0/Try-On) | Runnable webcam-oriented Streamlit/MediaPipe control-point/TPS warp and compositing source. Tracking and overlay control only: does not generate removed clothing or skin. | Code MIT, dress photographs explicitly excluded. Useful baseline reference; no clothing-replacement or physical-simulation claim. No pretrained VTON generator/base model involved. |
| [MediaPipe browser guide](https://developers.google.com/mediapipe/solutions/vision/pose_landmarker/web_js), [official worker sample](https://github.com/google-ai-edge/mediapipe-samples-web/blob/main/src/workers/pose-landmarker.worker.ts) | Pose estimation on images/video; synchronous browser calls should run in workers. Pose is not garment semantics. Model-specific segmentation categories require separate validation. | Framework/sample license and each model asset's terms must be checked separately. Web workers, transferable ImageBitmap/OffscreenCanvas, canvas/WebGL composition and binary WebRTC are integration options, not evidence that replacement works. |

Source metadata provides maintenance dates/archival state; release age and active commits do not establish supported dependencies. No candidate's full installation/checkpoints were reproduced. Missing dependency terms are unresolved findings, not implied permissive licenses.

## FASHN parser investigation

Inspected the actual [`pipeline.py`](https://github.com/fashn-AI/fashn-vton-1.5/blob/7c0f10af3f91ad4048fe9729c470a13ef905d25a/src/fashn_vton/pipeline.py) and [`agnostic.py`](https://github.com/fashn-AI/fashn-vton-1.5/blob/7c0f10af3f91ad4048fe9729c470a13ef905d25a/src/fashn_vton/preprocessing/agnostic.py) data flow. Construction initializes try-on, pose and parser models. Calling the pipeline computes person pose, dummy flat-lay garment pose, then **both parser predictions**. Only afterward do the two disabled-masking branches return the RGB input unchanged. RGB images, pose renders and category tensors then enter sampling. Preprocessing imports parser constants too.

This suggests the parser predictions are unused for the narrow segmentation-free/flat-lay case. That is a **source-level inference**, not validated numerical equivalence. No parser-free adapter is implemented or recommended as cleared. The experiment deliberately retains the reference parser and its restrictions.

Before any adapter: pin code/weights/environment; compare pre-resize, RGB/pose/category tensors, padding/unpadding, dtype, RNG states and output at fixed seeds against reference across authorized samples; confirm no imported parser modules or auto-downloaded parser assets remain; inspect DWPose/YOLOX provenance and other dependencies separately. Removing the two prediction calls alone leaves construction, imports and packaging dependencies intact. Output equality has not been measured.

## Architecture decision and actual implementation

Choose generated keyframes with **source-to-current** motion propagation as the smallest testable architecture, keeping the generator replaceable. It can test original-clothing removal without requiring an unavailable streaming VTON release. FASHN is a still-quality reference, not the presumed final low-latency generator.

Implemented: one background generation and no waiting-frame queue; garment-version/crop/sequence/monotonic-time metadata; stale/switch/crop rejection; warm reference pipeline and decoded garment reuse; binary local media; full-region replacement and annotated current-frame protection; conservative flow/photometric/motion checks; explicit failure rather than fake provider substitution; camera/file cleanup and opt-in local recording. No raw frames are persisted by default.

Not implemented: automatic body-part segmentation, semantic occlusion/new-surface detection, keyframe cross-fades, process-isolated cancellation, GPU/browser flow, off-thread browser tracking, authenticated live-session API, remote binary transport, reconnect/backoff, server retention, capture-to-existing-saved-look integration. Local OpenCV flow still blocks its preview loop. The existing browser hook remains synchronous and is not newly connected to this experiment. Production integration before proving replacement would conceal rather than resolve these gaps.

Future server split: reuse backend user authentication and asset ownership, but create ephemeral live-session IDs and a dedicated GPU worker pool outside still-job quotas/status. Use one in-flight plus latest eligible source, cached garment preparation keyed by content hash/model/settings, server-monotonic timings plus client capture/presentation timings, and versioned responses. Stream binary WebRTC or bounded binary messages after explicit processing consent. Keep display/composition independent of inference. Never reuse the current base64 still-job polling path for each camera frame.

## Actual measurements

Reference host: Windows 11 build 26300, Intel Core i5-12450H, Intel UHD graphics, 16,857,817,088 bytes RAM; Python 3.13.1, OpenCV 5.1.0 (12 threads), NumPy 2.5.5. No NVIDIA device, CUDA PyTorch, model weights or person recordings. Synthetic seeded random texture, 256×384, 10 warmup + 120 measured frames with small translations; two CPU Farneback passes, reliability gating, masked composition and JPEG encoding.

| Metric | Actual result | Interpretation |
| --- | --- | --- |
| Flow + composition | p50 134.65 ms; **p95 151.43 ms** | Misses the proposed <100 ms local delay even without browser/network overhead. CPU flow is a measured bottleneck. |
| JPEG encoding | p50 2.41 ms; p95 2.94 ms | Independent encode-only measurement. |
| Display ≥24 FPS | Unmeasured | No real display/browser scanout benchmark. |
| First replacement p95 <3 s | Unmeasured | No actual inference, only synthetic generated pixels in the control. |
| Generated keyframe p95 <700 ms | Unmeasured | No CUDA worker available. |
| Identity, garment quality, frame age/drop rate in real motion | Unmeasured | Synthetic translation cannot answer these questions. |
| GPU time/VRAM/concurrency | Unmeasured | No GPU inference performed. |

[Raw report](live-mirror-results/synthetic-report.json) and [synthetic flow diagnostic](live-mirror-results/synthetic-flow.png) are committed. The diagnostic contains noise fields and a synthetic region, not a fashion mockup. It must not be presented as a clothing-replacement screenshot. Actual clip runs record per-frame states/age, crop and rejected completions; no clip results exist here.

Validation: the AI service suite passed **103 tests**. After the final report/error-handling edits, all **12 experiment tests** passed again; Ruff lint/format passed for the experiment and its tests. Tests cover flow direction, exact protected/background preservation on static input, scene-cut rejection, stale/crop/future/version rejection, a blocked in-flight garment switch, provider failure, measurement of rejected generations, actual synthetic AVI playback without recording, and camera-denial release. No frontend/backend code changed and no new browser verification is claimed.

## Product workflow and release gate

Preserve cream canvas, restrained controls and large photo stage from the approved design. Proposed camera-first or garment-first entry → explicit server-processing explanation/consent → shoulders/waist framing → real-camera preparation view → supported small-movement mirror → original comparison → capture → existing authenticated save/download. Switching garments keeps camera open while invalidating old results. Keep photo mode explicit when live inference is unavailable.

| Failure | Required behavior before product integration |
| --- | --- |
| Camera denial | Retry guidance and photo upload; preserve garment. |
| No person / turn / crossed arms / lost correspondence | Fade to real camera, ask user to face forward; no floating stale patch. Current harness rejects directly, without animated fade. |
| Slow inference / stale generation | Keep real camera visible; show preparation/paused state and offer photo mode. |
| Garment switch race | Invalidate previous garment immediately; discard its delayed results. |
| Disconnect / unavailable GPU | Pause, bounded reconnect/retry, explicit photo fallback. No overlay substitution. |
| Exit / hidden tab | Stop tracks, worker and session, release GPU resources; hidden-tab behavior needs browser implementation. |
| Capture/save | Explicit snapshot action using existing private asset/saved-look path; live stream must not auto-create still jobs or public shares. |

The local harness has no server streaming and saves no raw media automatically. Future cloud retention and save controls are requirements, not privacy claims about existing code. Define actual deletion behavior and temporary-cache lifetime before streaming; explain them before frames leave the browser.

The requested quality matrix (body/skin variation, sleeve removal, hair, boundaries, prints, occlusion and recovery), browser/real-camera recordings, network simulation and CUDA benchmarks are **blocked by unavailable hardware/media**. The user's refusal to supply either is respected. This completes the CPU-only feasibility work; it does not complete or validate the live replacement product.
