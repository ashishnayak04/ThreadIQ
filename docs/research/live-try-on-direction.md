# Live camera try-on research and product direction

> Follow-up: [verified source recheck and measured local experiment](live-mirror-experiment.md). This corrects tool availability and identifies the official LiveVVT placeholder repository. Synthetic CPU composition missed the proposed latency target; genuine replacement remains unvalidated without GPU/media.

Research date: 2 December 2026. Decision status: proposed engineering direction, not an implemented live feature.

ThreadIQ should investigate a **generated-keyframe live mirror for one front-facing person wearing a top**, with small movements. Preserve the existing photo fitting room as a separate, working mode. Do not present a flat garment overlay as successful clothing replacement.

There is useful public code, but this review did not establish a commercially cleared, plug-and-play system that makes arbitrary uploaded clothes follow a webcam user realistically. The next investment should be a measured technical experiment before another UI implementation.

## Research scope and evidence

The user's goal is camera-first clothing replacement, with small live movements; bending, full rotation and physically accurate sizing are later scope. The existing ThreadIQ implementation captures a photo, runs an asynchronous image job and displays a still result. Its older AR component transforms a flat garment image using pose boxes. Those are useful foundations, but neither implements video clothing replacement.

SciSpace and Parallel were requested. Neither exposed callable research tools in this session; plugin discovery did not provide a usable connection. No findings below are attributed to those plugins. Research instead used official repositories, raw source, model cards and papers. Published speeds are author-reported, not ThreadIQ benchmarks. No new model weights were downloaded, third-party code executed, paid GPU rented or commercial deployment made.

[Source checks](live-try-on-source-checks.json) record repository trees, observed access failures and the files inspected. GitHub's automatically detected license field is not a substitute for reading the license text.

## What the Google screenshot gets right and misses

FASHN v1.5 is a real release. Its model card specifies 972M parameters, person and garment images as input, tops/bottoms/one-pieces, 576 x 864 output, approximately 8 GB inference VRAM and approximately five seconds on an H100. Its code and main weights are labeled Apache-2.0. These establish an image candidate, not a webcam mirror or a speed guarantee on a laptop. [Official model card](https://huggingface.co/fashn-ai/fashn-vton-1.5), [code](https://github.com/fashn-AI/fashn-vton-1.5).

The default pipeline still initializes the FASHN human parser and calls it for both images, including when `segmentation_free=True`. That option does not remove the dependency. The parser inherits the NVIDIA SegFormer license, whose section 3.3 restricts use to noncommercial research/evaluation. Resolve this dependency before a commercial launch; replacing it requires compatibility and quality testing, not merely changing a package name. [Pipeline source](https://github.com/fashn-AI/fashn-vton-1.5/blob/main/src/fashn_vton/pipeline.py), [parser license](https://github.com/fashn-AI/fashn-human-parser/blob/main/LICENSE), [upstream license](https://github.com/NVlabs/SegFormer/blob/master/LICENSE).

A specific experiment may help: for segmentation-free person input plus a flat-lay garment, both preprocessing functions bypass masking and return the images unchanged. This suggests a narrowly scoped parser-free inference adapter could avoid those computations and the parser dependency altogether. This is a source-level inference, not a tested adapter or a rights clearance. It must omit the parser initialization/imports, preserve the other model inputs, compare outputs against the reference pipeline and remain limited to supported input types. [Preprocessing branches](https://github.com/fashn-AI/fashn-vton-1.5/blob/main/src/fashn_vton/preprocessing/agnostic.py).

The screenshot's starter repository is not a live-camera solution: its README announces that maintainer updates stopped in February 2024 and points to a Colab/Gradio workflow. No root license file appeared in the inspected tree. It is a learning reference, not the recommended foundation. [SwayamInSync/clothes-virtual-try-on](https://github.com/SwayamInSync/clothes-virtual-try-on).

## Projects worth evaluating

| Project | Actual role and release evidence | ThreadIQ decision |
| --- | --- | --- |
| [FASHN v1.5](https://github.com/fashn-AI/fashn-vton-1.5) | Image generation; inference code and weights available. Main release Apache-2.0, parser issue above. | First image-quality benchmark candidate; not the current live generator. |
| [Leffa](https://github.com/franciszzj/Leffa) | Image try-on and pose transfer. Code is MIT; its weight card also labels MIT and reports six seconds per image on A100. | Compare garment-detail quality against FASHN; inspect bundled parsers/base models separately. Image pose transfer is not continuous video. [Weight card](https://huggingface.co/franciszzj/Leffa), [code license](https://github.com/franciszzj/Leffa/blob/main/LICENSE). |
| [CatVTON](https://huggingface.co/zhengchong/CatVTON) / [IDM-VTON](https://github.com/yisol/IDM-VTON) | Image baselines already used by ThreadIQ's hosted adapter. Both weight cards label CC BY-NC-SA 4.0. | Keep as research comparisons, not an assumed commercial model choice. [IDM weight card](https://huggingface.co/yisol/IDM-VTON). |
| [CatV2TON](https://github.com/Zheng-Chong/CatV2TON) | Indexed official documentation provides image/video evaluation scripts; weight card labels CC BY-NC-ND 4.0. Direct GitHub API/raw access failed in this session although indexed pages were readable. | Recorded-video research reference; source access and permission must be resolved before integration. Do not transfer CatVTON's memory claims to this model. [Weights](https://huggingface.co/zhengchong/CatV2TON). |
| [SwiftTry](https://github.com/VinAIResearch/SwiftTry) | Video inpainting with temporal attention and ShiftCaching. Training/inference code and linked checkpoints are available; source BSD-3-Clause. The linked weight page has no model card. | Useful recorded-video baseline, not a proven low-latency live service. Clarify checkpoint and component terms. [Actual README](https://github.com/VinAIResearch/SwiftTry/blob/master/README.MD), [weights](https://huggingface.co/NMHung/SwiftTry). |
| [MagicTryOn and Turbo](https://github.com/vivoCameraResearch/Magic-TryOn) | Video model with released code and checkpoints, including Turbo. Repository states CC BY-NC-SA 4.0 for code/checkpoints/demo; customized inputs require preprocessing. | Evaluate video quality in permitted research; Turbo naming alone does not establish webcam latency. Commercial use needs different rights. |
| [Drakit0/Try-On](https://github.com/Drakit0/Try-On) | MIT Streamlit webcam demo: garment control points, thin-plate-spline warping, smoothing, segmentation and alpha compositing. Garment photos excluded from its license. | Best small reference for low-cost tracking/warping experiments. It still overlays clothing. [Composition code](https://github.com/Drakit0/Try-On/blob/main/src/overlay.py). |
| [Softwear](https://github.com/TechAngelX/softwear) | React/Three.js/MediaPipe with prepared GLB garment assets. README states MIT but no standalone license file was found. | Useful 3D workflow reference; asset rights remain separate. Not evidence that arbitrary garment photos become realistic 3D clothes. |
| [StreamDiffusionV2](https://github.com/chenfengxu714/StreamDiffusionV2) | Apache-2.0 streaming infrastructure with released checkpoints, Linux/CUDA requirements and single-/multi-GPU examples. It is general video-to-video generation. | Study scheduling, caches and transport; it does not supply garment identity conditioning by itself. Base-model and checkpoint terms are separate. |
| [OutfitAnyone](https://github.com/HumanAIGC/OutfitAnyone) | Official repository describes demos with preset people and garment uploads. A public demo is not self-hostable model weights. | Do not depend on it for this implementation without released inference assets and suitable terms. |

Softwear's README claims cloth physics, but the inspected `garmentPhysics.js` contains a TODO and computes a smoothed sway velocity. Its pose engine caps yaw at about 57 degrees and drops pitch/roll. This supports a limited tracking reference, not a verified fabric simulation or full turning solution. [Physics source](https://github.com/TechAngelX/softwear/blob/main/src/vto/garmentPhysics.js), [pose source](https://github.com/TechAngelX/softwear/blob/main/src/vto/VtoPoseEngine.js).

## Research closest to the requested experience

**LiveMirror**, submitted 23 November 2026, describes asynchronous generated keyframes, optical-flow propagation and blended updates. Authors report 25 FPS display at 720p with 370–490 ms keyframes on RTX 4080 16 GB. Its motion-quality measurements use synthetic small rotations; side views, crossed arms and fast turns are untested. No author-linked runnable repository or weight release was verified. Its CatVTON-based implementation also carries upstream permission constraints. Treat it as an architecture lead requiring reproduction. [Paper and limitations](https://arxiv.org/html/2611.30461v1).

**LiveVVT**, revised 28 August 2026, describes rolling video generation with temporal and garment-appearance memories. Authors report 1.56 seconds to first chunk and 22.39 FPS at 512 x 384. The reviewed text specifies eight A100 80 GB GPUs for training; that is not an established inference requirement. No official runnable release or checkpoint license was verified. The paper's own license does not grant software/weight rights. This is a longer-term streaming-model direction, not an available dependency. [Paper](https://arxiv.org/html/2608.26714v2).

StreamDiffusionV2's headline 58.28/64.52 FPS results use four H100 GPUs, according to the authors' project page. Those numbers are not evidence of consumer-device performance or exact clothing reproduction. [Official project page](https://streamdiffusionv2.github.io/).

These findings change the earlier proposal: a recorded clip is useful for comparison, but the direct next research experiment can target a **live generated-keyframe mirror**. It is not necessary to build only a recorded-video product first.

## Recommended technical direction

Keep the model choice replaceable. Run two experiments against the same motion recordings and garment inputs:

1. **Tracking reference:** local pose plus deformable garment preview. This measures tracking, recovery and device performance, and provides an honest overlay baseline.
2. **Replacement experiment:** a generated person/garment patch plus motion propagation between fresh generations. Evaluate whether it actually removes the old clothing and remains credible during small movements.

Only the second can qualify as ThreadIQ's clothing-replacement mirror. A failed replacement experiment must not silently ship as an overlay.

```mermaid
flowchart LR
    Camera[Live camera] --> Browser[Local framing and pose worker]
    Browser --> Display[Display loop]
    Browser --> Media[Authenticated media session]
    Garment[Selected garment] --> Cache[Prepared garment cache]
    Media --> Latest[Newest eligible frame]
    Latest --> GPU[GPU replacement worker]
    Cache --> GPU
    GPU --> Patch[Result with source frame ID and mask]
    Patch --> Align[Align to current frame and validate]
    Align --> Display
    Display --> Capture[Capture and save by choice]
```

This is a proposed division of responsibilities, not code already running. Start with generation, flow and composition together on a GPU host to measure quality without browser/remote alignment complexity. Then test the split browser/server version. Cloud transport, encoding and network delay must be included in the second result.

Proposed implementation rules:

- Use the existing camera lifecycle; put tracking off the React/UI thread. Google's worker sample provides a starting pattern. [Official example](https://github.com/google-ai-edge/mediapipe-samples-web/blob/main/src/workers/pose-landmarker.worker.ts).
- Give every frame a sequence number and monotonic capture time. Return the source sequence, garment version, crop transform, model revision and validity region with every generated result.
- Permit at most one in-flight generation and one replaceable pending frame per user. Drop obsolete work; never let a delayed garment switch overwrite a newer selection.
- Cache garment preparation per garment/model configuration and keep model weights warm. Cache only model inputs that are truly independent of the person/pose.
- For small motion, align the generated replacement region to the latest source frame. Reject poor correspondence, newly exposed areas and stale masks. A complete old photo must not be stretched over a moving face.
- Use body-part masks for arm/hair ordering. A binary person/background mask cannot distinguish an arm from a shirt. MediaPipe's available segmentation models vary in categories; choose and validate the actual model. [Official segmentation guide](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter).
- Begin with OpenCV flow on the server as a reference implementation; benchmark browser GPU rendering separately. Warping cannot synthesize an unseen back view or newly exposed skin.
- Use a binary media transport for the live path. Evaluate WebRTC with Python's aiortc; do not base64-post every frame through the existing image upload API. [aiortc repository](https://github.com/aiortc/aiortc).
- Pause processing when the page is hidden or camera is stopped. Stop tracks, release the session and cancel generation on exit.

FASHN's reported five-second generation is too slow for frequent live refreshes without substantial acceleration. Do not assume fewer diffusion steps preserve logos or eliminate latency. An accelerated generator must pass both latency and garment-fidelity tests before entering this pipeline. The presently observed Intel UHD machine can host the app and browser experiment; no CUDA inference benchmark has been established on it. GPU inference needs a suitable separate host.

## Product workflow proposal

Preserve ThreadIQ's approved cream canvas, restrained navigation and large photo stage. Extend the fitting room into a mirror; do not add another onboarding wizard or expose model/debug settings in the customer view.

```mermaid
flowchart TD
    Entry[Open fitting room] --> Choose[Choose garment]
    Choose --> Start[Start live mirror]
    Start --> Permission{Camera available?}
    Permission -->|No| Photo[Upload photo or retry camera]
    Permission -->|Yes| Frame[Frame shoulders and waist]
    Frame --> Prepare[Prepare first replacement]
    Prepare --> Mirror[Live mirror with small movements]
    Mirror --> Change[Choose another garment]
    Change --> Prepare
    Mirror --> Save[Capture look]
    Mirror --> Recover[Face forward to resume]
    Recover --> Frame
    Prepare -->|Service unavailable| Fallback[Retry or choose photo try-on]
```

The user may open the camera before choosing a garment; keep both entry orders valid. The first replacement can require a brief front-facing hold, explained once. Show the real camera while preparing; do not label it an active try-on before the replacement exists.

| State | Customer-facing behavior |
| --- | --- |
| Ready | Large camera area, selected garment and one primary Start live mirror action. Photo try-on remains available. |
| Camera permission denied | Explain how to retry and offer photo upload without losing the garment. |
| Framing | One short instruction appropriate to the problem, such as “Step back slightly.” |
| Preparing | “Preparing your try-on” over the live camera; garment controls remain understandable. |
| Live | Replacement follows supported small movement. Capture, original-view toggle and garment change are the main controls. |
| Garment changed | Keep camera running; clearly prepare the new selection. Never show the old garment as the new result. |
| Tracking unreliable | Fade the generated region back to the actual camera and say “Face forward to resume.” Do not leave a frozen garment floating. |
| Service slow or disconnected | State that live try-on is paused. Offer retry and photo try-on. No silent quality downgrade. |
| Captured | Open existing save/download/compare actions. Public sharing remains an explicit separate action. |

Proposed release scope: one adult user, front-facing upper body, a tested set of tops, even lighting, stationary camera, small lateral motion and gentle torso turns. Set a measured angle range after testing, rather than inventing an accuracy threshold. Dresses, layering, full turns, bending and guaranteed physical fit remain outside the initial claim.

Offer untested garment categories in photo mode without claiming live support. The longer-term upload-any-garment goal remains, but catalogue validation should precede a universal promise. Each garment needs a trustworthy input image, category and rights; a single front image cannot establish its actual back construction.

For the proposed cloud feature, explain before streaming that camera frames are processed on the server. Default to transient processing without saving raw video. Save only on explicit capture/record actions, with a defined retention policy. These are requirements to implement, not claims about a live service already deployed.

## Experiment and release gates

The following are proposed targets, not measured performance:

| Metric | Initial experiment gate |
| --- | --- |
| Display | At least 24 FPS on named reference devices for a two-minute session; report dropped-frame rate. |
| Local tracking/composition delay | Aim for p95 below 100 ms; measure independently of generation. |
| First replacement | Aim for p95 within three seconds with a warm worker; report cold-start separately. |
| New generated keyframe | Aim for p95 below 700 ms on the selected GPU. Missing this gate means the live approach is not yet validated. |
| Garment freshness | Log source-frame age, pose change and mask validity. Never keep a stale patch simply to preserve an FPS claim. |
| Realism | No visible old-clothing leakage in the accepted motion range; inspect neckline, sleeves, hem, skin and print identity. |
| Recovery | Stop showing the generated region when validity fails; test return to supported pose. |
| Reliability | Garment-switch races, reconnects, tab hiding and session termination leave no old work or camera tracks active. |
| Economics | Record GPU seconds and bandwidth per active minute; measure concurrency before projecting user capacity. |

Benchmark the same authorized input set: plain/printed/striped tops; similar and very different original clothes; a sleeveless replacement over a sleeved original; varied body shapes and skin tones; hair over shoulders; two backgrounds; slow lateral movement; gentle turn; raised/crossed arms as failure/recovery tests. Keep separate quality results per case rather than one aggregate score. Add a real-camera run after deterministic playback.

Use source-video playback to repeat movements across candidates. First generate normal high-quality stills, then test faster settings, then motion propagation, then remote transport. Record model/weight revision, precision, resolution, GPU, warmup, step count, preprocessing, inference, encoding, network and decode times. Do not compare an H100 model-only number to a laptop end-to-end number.

GPU cost per active minute should be estimated from measured concurrent sessions, utilization, idle time and bandwidth. Open weights remove one possible licensing fee; they do not remove inference costs. No pricing or capacity has been assumed here.

## Fit with the existing codebase

| Existing part | Proposed change |
| --- | --- |
| `frontend/src/components/studio/fitting-room.tsx` | Preserve approved result view; later add explicit live-session states and garment switching. |
| `frontend/src/components/studio/live-camera-overlay.tsx` | Reuse permission, video sizing, mirroring and cleanup. Replace flat-image composition for the real live mode. |
| `frontend/src/lib/hooks/use-pose-tracker.ts` | Worker boundary, richer pose/orientation output, timing and tracking-quality signals. |
| `ai-service/app/tryon/` | Keep image provider interfaces separate from a persistent live-session worker. No per-frame use of the current Gradio job adapter. |
| Backend auth and saved looks | Reuse ownership and capture/save behavior; issue short-lived live-session credentials and manage cancellation. |
| Model deployment | Dedicated warm GPU service; independent image/live capacity and health reporting. |

The next concrete work item is a **local, repeatable replacement experiment**, using recorded camera-like inputs and one top, with timing and side-by-side original/result playback. Evaluate FASHN and Leffa for still-image quality; evaluate a legally permitted accelerated baseline for live keyframes. If source/weight rights or speed cannot be established, retain the photo product while resolving the blocker. Do not spend design effort disguising failed inference as a polished live mirror.

The final generator choice remains open pending measured results. The workflow above is sufficiently defined for a future visual exploration; this research change does not alter the approved app or claim that a live mirror has been built.
