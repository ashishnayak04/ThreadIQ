# Browser try-on and Ask ThreadIQ validation

5 December 2026. The live fitting room supports front-facing tops on the device using the existing MediaPipe Pose Landmarker Lite checkpoint. Ask ThreadIQ ranks outfit ideas from the user's inputs and wardrobe and can open an owned top directly in the live fitting room.

## Live fitting room

Open `/try-on`, choose or photograph a top, then select **Live try-on**. The app also accepts saved wardrobe garments and product images. When a retailer blocks image access, upload a saved product photo. Front-facing flat-lay images with a contrasting backdrop give the garment preparation worker a reliable boundary. The worker preserves existing transparency or separates the background and extracts a textured mesh. Only the source garment is processed in that worker.

The camera preview renders independently of CPU/WASM pose inference. The pose worker accepts one downscaled frame at a time. The compositor smooths body anchors and warps the garment across its shoulders, chest, torso, and hem. It uses a local color matte to keep forward hands and arms visible, adapts to partial hip visibility, and fades out when shoulder tracking expires. Camera frames stay in the browser, and the snapshot action downloads a composite locally.

The MediaPipe CPU/WASM graph aborted on a detected person when native segmentation output was enabled. The same checkpoint now runs landmark-only inference. ThreadIQ builds a pose-guided occlusion matte from the camera pixels within forward arm and hand regions. The matte handles local occlusion and can miss edges or cut into the preview when clothing and nearby pixels have similar colors. [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker)

### Measured performance

Production Next.js build, Microsoft Edge 158.0.4370.61 on Windows, Intel Core i5-12450H with 12 logical processors. Each run used roughly 10 seconds of foreground sampling and five two-second metric windows. Compositor FPS counts canvas updates, camera FPS counts delivered video frames, and pose FPS counts completed inference results.

| Input | Compositor | Camera delivery | Pose completions | Mean pose latency by window | Garment prep |
| --- | ---: | ---: | ---: | ---: | ---: |
| Integrated webcam, 640 × 640, room without a trackable subject | 30.0 FPS | 9.8–10.5 FPS | 1.5–5.0 FPS | 80.1–268.3 ms | 128.0 ms |
| Repeated front-facing photo, 480 × 640 camera replay | 29.5–30.0 FPS | 14.5–15.5 FPS | 1.0–4.4 FPS | 106.5–495.8 ms | 156.7 ms |
| Moving subject, 416 × 544 camera replay | 30.0 FPS | 14.8–15.2 FPS | 2.5–6.9 FPS | 74.7–98.4 ms | 83.1 ms |

The moving-subject replay reached 97–100% usable pose coverage after its first window, and p95 pose latency ranged from 105.9 to 153.7 ms. Adaptive input size dropped from 360 to 224 pixels on the long edge. Browser process CPU averaged 82.8% of one logical core during this run and 64.0% during the physical-camera run. The page's reported JavaScript heap was about 9.25 MB and 8.38 MB respectively. These heap readings exclude worker and native allocations. The physical webcam reported a 30 FPS setting while delivering about 10 FPS in the measured lighting. The production result establishes compositor cadence on this device and subject tracking on camera replay. A person moving in front of the physical webcam, low-end hardware, and physical mobile devices remain unmeasured. The moving replay was cropped and resampled from footage by Taco Fleur. [Jumping jacks and burpees](https://commons.wikimedia.org/wiki/File:Jumping_jacks_and_burpees.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

Browser checks covered local garment preparation, a visible garment mesh on supported poses, download, garment switching without restarting the stream, camera release on exit, and denied camera permission on a mobile-sized viewport. A local product page with a browser-accessible image passed metadata import and segmentation. An invalid link exposed an upload fallback, and camera capture selected the captured garment. Blocking the model download kept the camera open, disabled snapshots, and exposed a retry. An animated replay with a deliberately blank interval confirmed that the mesh faded out and returned after reacquiring the subject. A side-facing MediaPipe demo clip stayed in the alignment state as expected. The geometry tests independently cover scaling, smoothing, cropped hips, the rejection of a profile pose, and arm-matte color boundaries. [MediaPipe side-facing clip](https://mediapipe.dev/images/mobile/pose_world_landmarks.mp4)

Use **Show performance** in the fitting room to repeat the FPS, latency, preparation-time, and usable-pose measurements on another device. The browser requirements are a secure origin, access to the pinned MediaPipe WASM bundle and model checkpoint, and support for Web Workers, canvas, and `ImageBitmap`.

Firefox 159.0 also passed a brief physical-camera check without a trackable subject. Its sampled window showed 30.0 compositor FPS, 9.8 camera FPS, and 2.5 pose FPS with 117.4 ms mean inference, then the camera track stopped on exit.

## Ask ThreadIQ

The stylist uses occasion, weather, outdoor exposure, budget approach, style, fit, silhouette, and a confirmed color to rank complete outfits. Each plan includes a palette, footwear, an accessory, and reasons. Wardrobe links resolve through the signed-in account. A top owned by that account can enter the live fitting room directly. Outfit ideas without an owned piece are wardrobe suggestions. Prices and retailer stock are unverified.

Camera assistance samples the apparent color of the current top on the device. Consistent observations appear for confirmation, and the user can correct the shade in the manual color field. The camera image and pose landmarks stay local. **Save preferences** stores only chosen style, fit, color, budget approach, and silhouette in the current browser for that account. The recommendation request uses the selected inputs and wardrobe metadata. The rules engine requires neither a paid API nor dedicated inference infrastructure.

Validation includes formal rainy outfits, footwear and layer selection, reuse of an owned jacket, palette preferences, warm and cool weather, and alternatives for supported silhouettes. The mobile-viewport browser run verified the public entry points, return to the stylist after sign-in, color confirmation from replay, release of the camera, saved preferences surviving a reload, and the handoff of an owned top. A human styling review across different preferences and wardrobes remains open.

## Known limits and next evaluations

- Background removal works with clean backgrounds and visible garment boundaries. Evaluate garment-specific segmentation and collar or sleeve anchors on more difficult photos.
- The live canvas previews projected garment placement. Full clothing replacement, physical fit, large turns, and fabric simulation require additional rendering or generation work.
- Test varied lighting, body proportions, skin tones, occlusion, sustained memory, and device performance with real participants. Measure anchor jitter and recovery separately from canvas throughput.
- Complete product importer hardening and verify retailer access rules before broader public deployment. Add lower-body meshes and optional licensed photo generation after their own quality and latency trials.
