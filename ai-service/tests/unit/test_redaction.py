from __future__ import annotations

from app.utils.redaction import redact


def test_redacts_email() -> None:
    result = redact("Contact person@example.com right away.")
    assert "[REDACTED_EMAIL]" in result
    assert "person@example.com" not in result


def test_redacts_long_tokens() -> None:
    token = "a" * 40
    assert redact(f"key={token}") == "key=[REDACTED_TOKEN]"


def test_leaves_normal_text_alone() -> None:
    assert redact("a simple sentence") == "a simple sentence"
