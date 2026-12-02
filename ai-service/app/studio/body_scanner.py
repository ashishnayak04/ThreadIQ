"""Body & appearance scanner combining MediaPipe Pose landmarks + color vision.

When the browser provides real MediaPipe PoseLandmarker keypoints (and optional
user height in cm), computes anthropometric shoulder/chest estimates and
high-confidence body framing. Falls back to Pillow/NumPy edge-energy heuristics
when landmarks are absent.
"""

from __future__ import annotations

import base64
import io
from dataclasses import dataclass

import numpy as np
from PIL import Image, ImageFilter

from app.studio.schemas import (
    BodyBuild,
    BodySpecs,
    ClothingSize,
    FramingType,
    HairColor,
    HairStyle,
    HeightProfile,
    PoseLandmarksInput,
    ShoulderLabel,
    SkinTone,
)


@dataclass(frozen=True)
class ScanResult:
    specs: BodySpecs
    analyzer: str


def _decode_image(image_base64: str) -> Image.Image:
    raw = image_base64.split(",", 1)[1] if "," in image_base64 else image_base64
    data = base64.b64decode(raw, validate=False)
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB")
    except Exception as exc:
        raise ValueError("Could not decode camera image") from exc
    if img.width < 16 or img.height < 16:
        raise ValueError("Camera image is too small")
    return img


def _classify_skin_tone(rgb_roi: np.ndarray) -> SkinTone:
    if rgb_roi.size == 0:
        return "medium"
    luma = 0.299 * rgb_roi[:, :, 0] + 0.587 * rgb_roi[:, :, 1] + 0.114 * rgb_roi[:, :, 2]
    mean_l = float(np.mean(luma))
    if mean_l >= 200:
        return "fair"
    if mean_l >= 165:
        return "light-medium"
    if mean_l >= 130:
        return "medium"
    if mean_l >= 95:
        return "tan"
    return "deep"


def _classify_hair(rgb_arr: np.ndarray) -> tuple[HairColor, HairStyle]:
    h, w = rgb_arr.shape[:2]
    hair_roi = rgb_arr[int(h * 0.04) : max(8, int(h * 0.18)), int(w * 0.35) : int(w * 0.65)]
    side_roi = rgb_arr[int(h * 0.14) : int(h * 0.38), int(w * 0.24) : int(w * 0.34)]

    if hair_roi.size == 0:
        return "dark-brown", "short"

    r = float(np.mean(hair_roi[:, :, 0]))
    g = float(np.mean(hair_roi[:, :, 1]))
    b = float(np.mean(hair_roi[:, :, 2]))
    luma = 0.299 * r + 0.587 * g + 0.114 * b
    chroma = max(r, g, b) - min(r, g, b)

    if chroma < 18 and luma > 155:
        color: HairColor = "gray"
    elif luma < 55:
        color = "black"
    elif luma < 100:
        color = "dark-brown"
    elif luma >= 155 and r > b + 20 and g > b + 15:
        color = "blonde"
    elif r > g + 25 and r > b + 30:
        color = "auburn"
    else:
        color = "brown"

    style: HairStyle = "short"
    if side_roi.size > 0:
        side_luma = (
            0.299 * side_roi[:, :, 0] + 0.587 * side_roi[:, :, 1] + 0.114 * side_roi[:, :, 2]
        )
        dark_ratio = float(np.mean(side_luma < 95))
        if dark_ratio > 0.45:
            style = "long"
        elif dark_ratio > 0.22:
            style = "medium"

    return color, style


def analyze_body_frame(
    image_base64: str,
    *,
    height_cm: int | None = None,
    pose_landmarks: PoseLandmarksInput | None = None,
) -> ScanResult:
    """Analyze a camera frame and return predicted BodySpecs."""
    img = _decode_image(image_base64)
    img_small = img.resize((240, int(240 * img.height / max(1, img.width))))
    rgb = np.asarray(img_small, dtype=np.float32)
    h, w = rgb.shape[:2]

    face_roi = rgb[int(h * 0.14) : int(h * 0.30), int(w * 0.40) : int(w * 0.60)]
    skin_tone = _classify_skin_tone(face_roi)
    hair_color, hair_style = _classify_hair(rgb)
    notes: list[str] = []

    if pose_landmarks is not None:
        analyzer = "mediapipe-pose+vision"
        sh_w = pose_landmarks.shoulder_width_norm
        hip_w = max(0.05, pose_landmarks.hip_width_norm)
        shoulder_ratio = round(min(2.2, max(0.75, sh_w / hip_w)), 2)
        framing: FramingType = "full-body" if pose_landmarks.has_full_body else "upper-body"
        confidence = 0.92 if pose_landmarks.has_full_body else 0.85

        if height_cm is not None:
            height_profile: HeightProfile = (
                "tall" if height_cm >= 178 else ("petite" if height_cm <= 162 else "average")
            )
        elif pose_landmarks.leg_height_norm > 0 and pose_landmarks.torso_height_norm > 0:
            leg_torso = pose_landmarks.leg_height_norm / pose_landmarks.torso_height_norm
            height_profile = (
                "tall" if leg_torso > 1.55 else ("petite" if leg_torso < 1.2 else "average")
            )
        else:
            height_profile = "average"
            notes.append("Add your height (cm) for metric shoulder & chest calibration.")
    else:
        analyzer = "python-vision"
        edges_img = img_small.convert("L").filter(ImageFilter.FIND_EDGES)
        edges = np.asarray(edges_img, dtype=np.float32)
        torso_band = edges[int(h * 0.32) : int(h * 0.68), int(w * 0.12) : int(w * 0.88)]
        col_energy = np.mean(torso_band > 28, axis=0) if torso_band.size > 0 else np.zeros(10)
        active_cols = np.where(col_energy > 0.05)[0]

        span_ratio = (
            float(active_cols[-1] - active_cols[0]) / max(1, torso_band.shape[1])
            if len(active_cols) >= 2
            else 0.44
        )
        sh_w = min(0.75, max(0.22, span_ratio * 0.72))
        shoulder_ratio = round(1.02 + (sh_w - 0.32) * 0.9, 2)
        framing = "upper-body"
        height_profile = (
            "tall"
            if (height_cm is not None and height_cm >= 178)
            else ("petite" if (height_cm is not None and height_cm <= 162) else "average")
        )
        confidence = 0.76
        notes.append(
            "Estimated from camera framing; adjust any chip below before generating outfits."
        )

    shoulder_width_label: ShoulderLabel = (
        "broad" if shoulder_ratio >= 1.22 else ("narrow" if shoulder_ratio <= 0.98 else "balanced")
    )

    if sh_w < 0.28:
        body_build: BodyBuild = "slim"
        estimated_size: ClothingSize = "S"
    elif sh_w < 0.38:
        body_build = "athletic" if shoulder_ratio >= 1.18 else "regular"
        estimated_size = "M"
    elif sh_w < 0.48:
        body_build = "athletic" if shoulder_ratio >= 1.2 else "regular"
        estimated_size = "L"
    else:
        body_build = "broad"
        estimated_size = "XL"

    # Metric calibration when user height is provided
    estimated_shoulder_cm: float | None = None
    estimated_chest_cm: float | None = None
    if height_cm is not None:
        base_shoulder = height_cm * (
            0.258
            if shoulder_width_label == "broad"
            else (0.228 if shoulder_width_label == "narrow" else 0.242)
        )
        estimated_shoulder_cm = round(min(65.0, max(34.0, base_shoulder)), 1)
        estimated_chest_cm = round(min(140.0, max(72.0, estimated_shoulder_cm * 2.22)), 1)
        if estimated_chest_cm < 90:
            estimated_size = "S"
        elif estimated_chest_cm < 98:
            estimated_size = "M"
        elif estimated_chest_cm < 107:
            estimated_size = "L"
        else:
            estimated_size = "XL"

    return ScanResult(
        specs=BodySpecs(
            body_build=body_build,
            estimated_size=estimated_size,
            shoulder_ratio=shoulder_ratio,
            shoulder_width_label=shoulder_width_label,
            height_profile=height_profile,
            height_cm=height_cm,
            estimated_shoulder_cm=estimated_shoulder_cm,
            estimated_chest_cm=estimated_chest_cm,
            skin_tone=skin_tone,
            hair_color=hair_color,
            hair_style=hair_style,
            confidence=confidence,
            framing=framing,
            notes=notes,
        ),
        analyzer=analyzer,
    )
