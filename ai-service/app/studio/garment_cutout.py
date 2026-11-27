"""Fast garment background removal for clean 30fps live AR overlay."""

from __future__ import annotations

import base64
import io

import httpx
import numpy as np
from PIL import Image, ImageFilter


async def create_garment_cutout_data_uri(image_url: str) -> str:
    """Download a garment image and strip uniform studio background into a transparent PNG."""
    async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
        resp = await client.get(image_url)
        if resp.status_code != 200 or not resp.content:
            raise ValueError(f"Could not fetch garment image ({resp.status_code})")

    img = Image.open(io.BytesIO(resp.content)).convert("RGBA")
    img.thumbnail((640, 800))
    arr = np.asarray(img, dtype=np.float32)

    # Sample border pixels to estimate studio background color
    border = np.concatenate(
        [
            arr[0, :, :3],
            arr[-1, :, :3],
            arr[:, 0, :3],
            arr[:, -1, :3],
        ],
        axis=0,
    )
    bg_rgb = np.median(border, axis=0)
    dist = np.linalg.norm(arr[:, :, :3] - bg_rgb, axis=2)

    # Soft alpha matte: pixels close to border background become transparent
    alpha = np.clip((dist - 22.0) / 26.0, 0.0, 1.0) * 255.0
    alpha_img = Image.fromarray(alpha.astype(np.uint8), mode="L").filter(
        ImageFilter.GaussianBlur(radius=1.0)
    )
    img.putalpha(alpha_img)

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"
