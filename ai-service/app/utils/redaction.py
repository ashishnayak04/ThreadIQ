"""Best-effort redaction of sensitive patterns.

The engine never logs raw prompts or user content. This module is a safety net
for any diagnostic string that must be logged: emails, phone numbers, card
numbers, and long opaque tokens are masked before they reach the log sink.
"""

from __future__ import annotations

import re

_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
_PHONE_RE = re.compile(r"(?:\+?\d[\s\-().]?){9,15}\d")
_CARD_RE = re.compile(r"\b(?:\d[ \-]?){13,16}\b")
_LONG_TOKEN_RE = re.compile(r"\b[A-Za-z0-9_\-.]{32,}\b")

_REDACTED_EMAIL = "[REDACTED_EMAIL]"
_REDACTED_PHONE = "[REDACTED_PHONE]"
_REDACTED_CARD = "[REDACTED_CARD]"
_REDACTED_TOKEN = "[REDACTED_TOKEN]"


def redact(text: str) -> str:
    """Return ``text`` with sensitive patterns masked."""
    masked = _EMAIL_RE.sub(_REDACTED_EMAIL, text)
    masked = _CARD_RE.sub(_REDACTED_CARD, masked)
    masked = _PHONE_RE.sub(_REDACTED_PHONE, masked)
    masked = _LONG_TOKEN_RE.sub(_REDACTED_TOKEN, masked)
    return masked


__all__ = ["redact"]
