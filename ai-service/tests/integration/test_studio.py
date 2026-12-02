"""Integration tests for camera body-scan and occasion outfit endpoints."""

from __future__ import annotations

import base64
import io

import pytest
from app.main import create_app
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw


def _make_person_frame_b64() -> str:
    img = Image.new("RGB", (320, 480), color=(240, 238, 235))
    draw = ImageDraw.Draw(img)
    # Draw simple head + torso silhouette for deterministic CV testing
    draw.ellipse((125, 40, 195, 120), fill=(195, 150, 125))
    draw.rectangle((130, 30, 190, 58), fill=(35, 30, 28))
    draw.rectangle((95, 130, 225, 320), fill=(55, 70, 95))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


@pytest.fixture()
def client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    monkeypatch.setenv("AI_API_KEY", "test-key")
    monkeypatch.setenv("AI_SERVICE_API_KEY", "studio-secret")
    from app.config.settings import get_settings

    get_settings.cache_clear()
    app = create_app()
    return TestClient(app)


def test_body_scan_returns_specs(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/ai/studio/body-scan",
        headers={"Authorization": "Bearer studio-secret"},
        json={"image_base64": _make_person_frame_b64()},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    specs = body["data"]["specs"]
    assert specs["estimated_size"] in {"XS", "S", "M", "L", "XL"}
    assert specs["skin_tone"] in {"fair", "light-medium", "medium", "tan", "deep"}
    assert specs["hair_color"] in {"black", "dark-brown", "brown", "blonde", "auburn", "gray"}


def test_garment_cutout_accepts_uploaded_image(client: TestClient) -> None:
    response = client.post(
        "/api/v1/ai/studio/garment-cutout",
        headers={"Authorization": "Bearer studio-secret"},
        json={"image_url": _make_person_frame_b64()},
    )
    assert response.status_code == 200
    uri = response.json()["data"]["cutoutDataUri"]
    image = Image.open(io.BytesIO(base64.b64decode(uri.split(",")[1])))
    assert image.mode == "RGBA"
    assert image.getchannel("A").getextrema()[0] == 0


def test_garment_cutout_rejects_bad_upload(client: TestClient) -> None:
    response = client.post(
        "/api/v1/ai/studio/garment-cutout",
        headers={"Authorization": "Bearer studio-secret"},
        json={"image_url": "data:image/png;base64,invalid!"},
    )
    assert response.status_code == 422


def test_suggest_outfits_returns_tailored_items(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/ai/studio/suggest-outfits",
        headers={"Authorization": "Bearer studio-secret"},
        json={
            "occasion": "office",
            "specs": {
                "body_build": "athletic",
                "estimated_size": "M",
                "shoulder_ratio": 1.24,
                "shoulder_width_label": "broad",
                "height_profile": "average",
                "skin_tone": "medium",
                "hair_color": "black",
                "hair_style": "short",
                "confidence": 0.85,
                "framing": "upper-body",
                "notes": [],
            },
        },
    )
    assert resp.status_code == 200
    outfits = resp.json()["data"]["outfits"]
    assert len(outfits) >= 3
    assert all(item["garment_image_url"].startswith("https://") for item in outfits)
    assert "size M" in outfits[0]["fit_reason"]
