"""The Prompt Builder renders prompt templates with structured context.

Templates use ``{{variable}}`` placeholders. Rendering is strict: a missing
variable or an unknown/unused placeholder raises ``PromptValidationError`` so
a prompt can never be sent half-rendered to an LLM.
"""

from __future__ import annotations

import re
from typing import Final

from app.context.schemas import BuiltContext
from app.exceptions.errors import PromptValidationError
from app.prompts.templates import PromptRepository

_PLACEHOLDER_RE: Final = re.compile(r"\{\{(\w+)\}\}")


class PromptBuilder:
    """Builds the system prompt, the user prompt, and repair prompts."""

    def __init__(self, repository: PromptRepository) -> None:
        self._repo = repository

    def build_system_prompt(self) -> str:
        return "\n\n".join(
            (self._repo.get("system_prompt.md"), self._repo.get("fashion_prompt.md"))
        )

    def build_user_prompt(self, context: BuiltContext) -> str:
        template = self._repo.get("recommendation_prompt.md")
        return self._render(
            template,
            {
                "conversation_history": self._render_conversation(context),
                "style_profile": context.profile.as_text(),
                "recent_recommendations": self._render_recent_recommendations(context),
                "user_message": context.userMessage,
            },
        )

    def build_repair_prompt(self, *, previous_output: str, errors: list[str]) -> str:
        template = self._repo.get("repair_prompt.md")
        return self._render(
            template,
            {
                "previous_output": previous_output,
                "errors": "\n".join(f"- {error}" for error in errors),
            },
        )

    @staticmethod
    def _render_conversation(context: BuiltContext) -> str:
        if not context.conversationTurns:
            return "No prior conversation in this session."
        return "\n".join(f"{turn.role}: {turn.content}" for turn in context.conversationTurns)

    @staticmethod
    def _render_recent_recommendations(context: BuiltContext) -> str:
        if not context.recentRecommendations:
            return "None yet."
        return "\n".join(f"- {title}" for title in context.recentRecommendations)

    @staticmethod
    def _render(template: str, variables: dict[str, str]) -> str:
        found = set(_PLACEHOLDER_RE.findall(template))
        provided = set(variables)

        missing = found - provided
        if missing:
            raise PromptValidationError(f"missing prompt variables: {', '.join(sorted(missing))}")
        unused = provided - found
        if unused:
            raise PromptValidationError(f"unused prompt variables: {', '.join(sorted(unused))}")

        return _PLACEHOLDER_RE.sub(lambda match: variables[match.group(1)], template)
