from __future__ import annotations

import os

import pytest
from app.context.schemas import BuiltContext, StyleProfileContext
from app.exceptions.errors import PromptValidationError
from app.prompts.builder import PromptBuilder
from app.prompts.templates import PromptRepository

PROMPT_DIR = os.environ["PROMPT_DIR"]


@pytest.fixture
def prompt_builder() -> PromptBuilder:
    return PromptBuilder(PromptRepository(PROMPT_DIR))


def test_renders_user_prompt(prompt_builder: PromptBuilder) -> None:
    context = BuiltContext(
        sessionId="s1",
        sessionTitle="t",
        userMessage="What do I wear?",
        profile=StyleProfileContext(gender="female", budget="$100-200"),
        recentRecommendations=["Look A"],
    )
    rendered = prompt_builder.build_user_prompt(context)
    assert "What do I wear?" in rendered
    assert "- Gender: female" in rendered
    assert "- Budget: $100-200" in rendered
    assert "- Look A" in rendered
    assert "{{" not in rendered


def test_system_prompt_combines_templates(prompt_builder: PromptBuilder) -> None:
    system = prompt_builder.build_system_prompt()
    assert "ThreadIQ" in system
    assert "Color theory" in system
    assert "{{" not in system


def test_missing_variable_raises() -> None:
    with pytest.raises(PromptValidationError, match="missing"):
        PromptBuilder._render("hello {{missing}}", {})


def test_unused_variable_raises() -> None:
    with pytest.raises(PromptValidationError, match="unused"):
        PromptBuilder._render("hello {{a}}", {"a": "x", "b": "y"})


def test_repair_prompt_renders(prompt_builder: PromptBuilder) -> None:
    repair = prompt_builder.build_repair_prompt(
        previous_output="not json", errors=["no JSON object found"]
    )
    assert "not json" in repair
    assert "no JSON object found" in repair
