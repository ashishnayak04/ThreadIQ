"""Free Hugging Face Gradio Spaces VTON provider (no paid API keys required).

Tries public Hugging Face virtual try-on spaces via ``gradio_client`` in a
background thread so FastAPI's event loop stays responsive. Supports an optional
free ``HF_TOKEN`` for higher queue priority.
"""

from __future__ import annotations

import asyncio
import os
import tempfile
import time
from pathlib import Path

import httpx

from app.tryon.providers.base import TryOnResult
from app.tryon.providers.fake import TryOnProviderInputError
from app.tryon.schemas import TryOnCategory

GRADIO_PROVIDER_NAME = "gradio_hf"

DEFAULT_HF_SPACES: tuple[str, ...] = (
    "yisol/IDM-VTON",
    "zhengchong/CatVTON",
)


class GradioVtonProvider:
    name = GRADIO_PROVIDER_NAME

    def __init__(
        self,
        *,
        spaces: tuple[str, ...] = DEFAULT_HF_SPACES,
        hf_token: str | None = None,
    ) -> None:
        self._spaces = spaces
        self._hf_token = hf_token

    async def generate(
        self,
        *,
        person_url: str,
        garment_url: str,
        category: TryOnCategory,
        timeout_s: float,
    ) -> TryOnResult:
        start = time.monotonic()
        async with httpx.AsyncClient(timeout=min(30.0, timeout_s), follow_redirects=True) as client:
            person_bytes = await self._download(client, person_url, "person")
            garment_bytes = await self._download(client, garment_url, "garment")

        result_bytes, mime, used_space = await asyncio.wait_for(
            asyncio.to_thread(
                self._run_gradio_sync,
                person_bytes,
                garment_bytes,
                category,
            ),
            timeout=timeout_s,
        )

        elapsed_ms = int((time.monotonic() - start) * 1000)
        return TryOnResult(
            image_bytes=result_bytes,
            mime_type=mime,
            duration_ms=elapsed_ms,
            provider_ref=used_space,
        )

    @staticmethod
    async def _download(client: httpx.AsyncClient, url: str, label: str) -> bytes:
        resp = await client.get(url)
        if resp.status_code != 200 or not resp.content:
            raise TryOnProviderInputError(f"Failed to download {label} image ({resp.status_code})")
        return resp.content

    def _run_gradio_sync(
        self,
        person_bytes: bytes,
        garment_bytes: bytes,
        category: TryOnCategory,
    ) -> tuple[bytes, str, str]:
        from gradio_client import Client, handle_file  # type: ignore[import-untyped]

        with tempfile.TemporaryDirectory(prefix="threadiq_vton_") as tmpdir:
            person_path = Path(tmpdir) / "person.jpg"
            garment_path = Path(tmpdir) / "garment.jpg"
            person_path.write_bytes(person_bytes)
            garment_path.write_bytes(garment_bytes)

            last_error: Exception | None = None
            for space_id in self._spaces:
                try:
                    client = Client(space_id, token=self._hf_token)
                    if "IDM-VTON" in space_id:
                        res = client.predict(
                            dict={
                                "background": handle_file(str(person_path)),
                                "layers": [],
                                "composite": None,
                            },
                            garm_img=handle_file(str(garment_path)),
                            garment_des=f"stylish {category.replace('_', ' ')} garment",
                            is_checked=True,
                            is_checked_crop=False,
                            denoise_steps=24,
                            seed=42,
                            api_name="/tryon",
                        )
                        out_path = res[0] if isinstance(res, (list, tuple)) else res
                    else:
                        cloth_type = "upper" if category == "upper_body" else (
                            "lower" if category == "lower_body" else "overall"
                        )
                        res = client.predict(
                            person_image=handle_file(str(person_path)),
                            cloth_image=handle_file(str(garment_path)),
                            cloth_type=cloth_type,
                            num_inference_steps=30,
                            guidance_scale=2.5,
                            seed=42,
                            show_type="result only",
                            api_name="/submit_function",
                        )
                        out_path = res[0] if isinstance(res, (list, tuple)) else res

                    if isinstance(out_path, dict) and "path" in out_path:
                        out_path = out_path["path"]
                    if not out_path or not os.path.exists(str(out_path)):
                        raise RuntimeError(f"Space {space_id} returned no image file")

                    raw = Path(str(out_path)).read_bytes()
                    mime = "image/png" if raw[:8] == b"\x89PNG\r\n\x1a\n" else "image/jpeg"
                    return raw, mime, space_id
                except Exception as exc:
                    last_error = exc
                    continue

            raise RuntimeError(f"All free Hugging Face VTON spaces failed: {last_error}")
