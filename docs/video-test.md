# Recorded-video camera test

The device studio was exercised with a **local virtual webcam**, using real human footage instead of a personal camera. Input: [Conditioning Drill 1 – Power Jump](https://commons.wikimedia.org/wiki/File:Conditioning_Drill_1-_Power_Jump.webm), Army Combat Fitness Test, 17 Oct 2018, U.S. Army employee work, marked public domain in the United States on Commons. Audio discarded; the test uses a 14-second center crop with the same upright and bent poses. The green top is a synthetic silhouette. No source video, model weights, or test images are committed.

The prior compositor placed a floating shirt over a deeply bent torso. A new safety gate accepts a visible waist only when the projected shoulder-to-hip distance is at least 0.8× shoulder span; it still permits the existing cropped-waist fallback. This is a 2D front-facing top overlay, **not generative replacement**, and does not handle all garments or poses. The gate intentionally clears the preview rather than pretending to fit an unsupported posture.

## Same-origin asset option

By default the pose worker downloads the configured public model and runtime assets. Local or isolated deployments can provision them with no remote request from the browser:

```bash
cd frontend
npm ci
mkdir -p public/vision/wasm
cp node_modules/@mediapipe/tasks-vision/wasm/* public/vision/wasm/
curl -fL https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task -o public/vision/pose_landmarker_lite.task
NEXT_PUBLIC_THREADIQ_POSE_WASM_ROOT=/vision/wasm NEXT_PUBLIC_THREADIQ_POSE_MODEL_URL=/vision/pose_landmarker_lite.task npm run build
npm run start -- -p 14110
```

Model/runtime assets are generated locally and excluded from source control. Deploy with their applicable licenses.

## Repeat the actual browser test

Install Python Playwright, Pillow, FFmpeg and a supported Chromium executable. Prepare the public-domain input and synthetic garment in a separate temp folder, never in the repository:

```bash
export THREADIQ_TEST_DIR=/tmp/threadiq-video-test
mkdir -p "$THREADIQ_TEST_DIR"
curl -fL https://upload.wikimedia.org/wikipedia/commons/1/17/Conditioning_Drill_1-_Power_Jump.webm -o "$THREADIQ_TEST_DIR/source.webm"
ffmpeg -ss 1 -i "$THREADIQ_TEST_DIR/source.webm" -t 14 -an -vf 'crop=1200:900:360:90,scale=640:480,fps=30' -pix_fmt yuv420p "$THREADIQ_TEST_DIR/sample.y4m"
python - <<'PY'
from PIL import Image, ImageDraw
import os
im=Image.new('RGB',(480,480),'#ffffff')
ImageDraw.Draw(im).polygon([(105,95),(175,60),(210,100),(270,100),(305,60),(375,95),(450,185),(370,245),(340,195),(340,425),(140,425),(140,195),(110,245),(30,185)],fill='#00a36c')
im.save(os.environ['THREADIQ_TEST_DIR']+'/green-top.png')
PY
# From repository root; optionally set THREADIQ_CHROMIUM to executable path.
python scripts/threadiq-camera-video-test.py
```

The harness blocks external browser requests, samples the actual video/canvas, and validates upright overlay, absence of detached overlay in the bent segment, and camera-track release. In the Dec 2026 local run: before fix, 24/24 upright samples and 43/43 bent samples contained the synthetic green overlay. After fix, 21/21 upright samples and 0/38 bent samples contained it. Compositor measured approximately 30 FPS; camera input 27.5–30 FPS; pose worker approximately 12–13 FPS after warming up. These are local test observations, not a device performance guarantee. Real-phone HTTPS tests remain necessary.
