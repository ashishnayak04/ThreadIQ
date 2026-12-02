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
from typing import Any

import httpx

from app.tryon.providers.base import TryOnProviderBusyError, TryOnResult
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
                max(0.1, timeout_s - (time.monotonic() - start)),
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
        timeout_s: float = 90.0,
    ) -> tuple[bytes, str, str]:
        from gradio_client import Client, handle_file  # type: ignore[import-untyped]
        from PIL import Image

        deadline = time.monotonic() + timeout_s

        def predict(client: Any, **kwargs: Any) -> Any:
            job = client.submit(**kwargs)
            try:
                return job.result(timeout=max(0.1, deadline - time.monotonic()))
            except TimeoutError:
                job.cancel()
                raise

        with tempfile.TemporaryDirectory(prefix="threadiq_vton_") as tmpdir:
            person_path = Path(tmpdir) / "person.jpg"
            garment_path = Path(tmpdir) / "garment.jpg"
            person_path.write_bytes(person_bytes)
            garment_path.write_bytes(garment_bytes)
            mask_path = Path(tmpdir) / "mask.png"
            with Image.open(person_path) as person_image:
                Image.new("L", person_image.size, 0).save(mask_path)

            last_error: Exception | None = None
            capacity_limited = False
            for space_id in self._spaces:
                if "IDM-VTON" in space_id and category not in ("TOP", "UNKNOWN"):
                    continue
                if time.monotonic() >= deadline:
                    raise TimeoutError("Try-on provider queue timed out")
                try:
                    client = Client(
                        space_id,
                        token=self._hf_token,
                        verbose=False,
                        analytics_enabled=False,
                        httpx_kwargs={"timeout": max(0.1, deadline - time.monotonic())},
                    )
                    if "IDM-VTON" in space_id:
                        # This demo masks only the upper body; use CatVTON for other categories.
                        res = predict(
                            client,
                            dict={
                                "background": handle_file(str(person_path)),
                                "layers": [],
                                "composite": None,
                            },
                            garm_img=handle_file(str(garment_path)),
                            garment_des="upper body garment",
                            is_checked=True,
                            is_checked_crop=False,
                            denoise_steps=24,
                            seed=42,
                            api_name="/tryon",
                        )
                        out_path = res[0] if isinstance(res, (list, tuple)) else res
                    else:
                        cloth_type = {
                            "TOP": "upper",
                            "BOTTOM": "lower",
                            "ONE_PIECE": "overall",
                            "UNKNOWN": "upper",
                        }[category]
                        res = predict(
                            client,
                            person_image={
                                "background": handle_file(str(person_path)),
                                "layers": [handle_file(str(mask_path))],
                                "composite": None,
                            },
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
                except TimeoutError:
                    raise
                except Exception as exc:
                    capacity_limited = capacity_limited or "quota" in str(exc).lower()
                    last_error = exc
                    continue

            if capacity_limited:
                raise TryOnProviderBusyError(
                    "The try-on provider is at capacity. Please try again later."
                )
            raise RuntimeError(f"All free Hugging Face VTON spaces failed: {last_error}")
