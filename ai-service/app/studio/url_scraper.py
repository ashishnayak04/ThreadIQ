"""Extract garment image & title from any shopping product URL or direct image URL."""

from __future__ import annotations

import html
import re
from urllib.parse import urljoin, urlparse

import httpx

_OG_IMAGE_RE = re.compile(
    r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\'][^>]+content=["\']([^"\']+)["\']',
    re.IGNORECASE,
)
_OG_TITLE_RE = re.compile(
    r'<meta[^>]+(?:property|name)=["\'](?:og:title|twitter:title)["\'][^>]+content=["\']([^"\']+)["\']',
    re.IGNORECASE,
)
_TITLE_TAG_RE = re.compile(r"<title[^>]*>([^<]+)</title>", re.IGNORECASE)


async def extract_garment_from_url(url: str) -> dict[str, str]:
    """Fetch a shopping URL and extract its primary product image URL and title."""
    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError("Enter a valid http(s) product or image URL")

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,image/*;q=0.9,*/*;q=0.8",
    }

    async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
        resp = await client.get(url.strip(), headers=headers)
        if resp.status_code >= 400:
            raise ValueError(f"Could not load URL (status {resp.status_code})")

        content_type = resp.headers.get("content-type", "").lower()
        if content_type.startswith("image/"):
            return {"title": "Imported Garment", "imageUrl": str(resp.url)}

        body = resp.text[:350_000]

    img_match = _OG_IMAGE_RE.search(body)
    if not img_match:
        raise ValueError(
            "Could not find a product image on that page — try pasting the image URL directly"
        )

    raw_img = html.unescape(img_match.group(1).strip())
    image_url = urljoin(str(resp.url), raw_img)

    title_match = _OG_TITLE_RE.search(body) or _TITLE_TAG_RE.search(body)
    title = html.unescape(title_match.group(1).strip()) if title_match else "Imported Garment"
    title = title[:100]

    return {"title": title, "imageUrl": image_url}
