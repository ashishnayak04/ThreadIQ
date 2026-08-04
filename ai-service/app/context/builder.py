"""The Context Builder normalizes raw backend payloads into an LLM-safe context."""

from __future__ import annotations

from app.context.schemas import BuiltContext, StyleProfileContext
from app.memory.conversation_memory import ConversationMemory
from app.schemas import RecommendationRequest, StyleProfileIn


class ContextBuilder:
    """Converts a ``RecommendationRequest`` into a ``BuiltContext``.

    Responsibilities:
    - map the wire style profile into a normalized profile (tolerating absence);
    - bound conversation history through ``ConversationMemory``;
    - bound recent-recommendation history;
    - surface derived facts (missing profile, truncation) so the prompt layer
      can tell the LLM what it does *not* know.

    No backend entity or raw database object ever crosses this boundary.
    """

    def __init__(
        self,
        memory: ConversationMemory,
        *,
        max_recommendation_history: int = 3,
    ) -> None:
        self._memory = memory
        self._max_recommendation_history = max_recommendation_history

    def build(self, request: RecommendationRequest) -> BuiltContext:
        profile = self._map_profile(request.context.styleProfile)
        memory = self._memory.build(request.context.recentMessages)

        facts: list[str] = []
        if profile.is_empty:
            facts.append(
                "The user has no style profile yet; recommend from the conversation "
                "and make one clear assumption."
            )
        if memory.truncated:
            facts.append("Older conversation history was omitted to stay within context limits.")

        return BuiltContext(
            sessionId=request.context.sessionId,
            sessionTitle=request.context.sessionTitle,
            userMessage=request.message,
            profile=profile,
            conversationTurns=memory.turns,
            conversationTruncated=memory.truncated,
            recentRecommendations=request.context.recentRecommendations[
                -self._max_recommendation_history :
            ],
            facts=facts,
        )

    @staticmethod
    def _map_profile(profile: StyleProfileIn | None) -> StyleProfileContext:
        if profile is None:
            return StyleProfileContext()
        return StyleProfileContext(
            gender=profile.gender or None,
            ageGroup=profile.ageGroup or None,
            bodyType=profile.bodyType or None,
            preferredStyles=list(profile.preferredStyles),
            favoriteColors=list(profile.favoriteColors),
            budget=profile.budget or None,
            occasionPreferences=list(profile.occasionPreferences),
        )
