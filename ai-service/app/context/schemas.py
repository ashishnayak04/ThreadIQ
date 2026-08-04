"""Normalized internal context models.

These are the LLM-safe shapes produced by the Context Builder. Raw backend
payloads never reach the prompt layer; everything is normalized and bounded
here first.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class StyleProfileContext(BaseModel):
    gender: str | None = None
    ageGroup: str | None = None
    bodyType: str | None = None
    preferredStyles: list[str] = Field(default_factory=list)
    favoriteColors: list[str] = Field(default_factory=list)
    budget: str | None = None
    occasionPreferences: list[str] = Field(default_factory=list)

    @property
    def is_empty(self) -> bool:
        return not any(
            (
                self.gender,
                self.ageGroup,
                self.bodyType,
                self.preferredStyles,
                self.favoriteColors,
                self.budget,
                self.occasionPreferences,
            )
        )

    def as_text(self) -> str:
        return "\n".join(
            (
                f"- Gender: {self.gender or 'not specified'}",
                f"- Age group: {self.ageGroup or 'not specified'}",
                f"- Body type: {self.bodyType or 'not specified'}",
                f"- Preferred styles: {', '.join(self.preferredStyles) or 'not specified'}",
                f"- Favorite colors: {', '.join(self.favoriteColors) or 'not specified'}",
                f"- Budget: {self.budget or 'not specified'}",
                f"- Preferred occasions: {', '.join(self.occasionPreferences) or 'not specified'}",
            )
        )


class ConversationTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class BuiltContext(BaseModel):
    sessionId: str
    sessionTitle: str
    userMessage: str
    profile: StyleProfileContext = Field(default_factory=StyleProfileContext)
    conversationTurns: list[ConversationTurn] = Field(default_factory=list)
    conversationTruncated: bool = False
    recentRecommendations: list[str] = Field(default_factory=list)
    facts: list[str] = Field(default_factory=list)
