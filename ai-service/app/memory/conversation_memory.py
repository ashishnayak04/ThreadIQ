"""Conversation memory: bounds history into a token-safe window.

Exists so the prompt builder never receives unbounded history. The LLM gets
the most recent and most relevant turns, oldest-first, within hard limits.
"""

from __future__ import annotations

from dataclasses import dataclass

from app.context.schemas import ConversationTurn
from app.schemas import ContextMessageIn


@dataclass(frozen=True)
class MemoryResult:
    turns: list[ConversationTurn]
    truncated: bool
    dropped: int


class ConversationMemory:
    """Keeps at most ``max_messages`` turns and ``max_chars`` of content.

    Newest turns are prioritized: the window is filled newest-first so a
    hard cap never drops the user's latest question.
    """

    def __init__(self, *, max_messages: int, max_chars: int) -> None:
        self._max_messages = max_messages
        self._max_chars = max_chars

    def build(self, messages: list[ContextMessageIn]) -> MemoryResult:
        recent = messages[-self._max_messages :]
        window_dropped = len(messages) - len(recent)

        kept: list[ConversationTurn] = []
        budget = self._max_chars
        for turn in reversed(recent):
            cost = len(turn.content)
            if cost <= budget:
                kept.append(ConversationTurn(role=turn.role, content=turn.content))
                budget -= cost
                continue
            if not kept and turn.role == "user":
                kept.append(ConversationTurn(role=turn.role, content=turn.content[:budget]))
            break

        kept.reverse()
        budget_dropped = len(recent) - len(kept)
        return MemoryResult(
            turns=kept,
            truncated=(window_dropped > 0 or budget_dropped > 0),
            dropped=window_dropped + budget_dropped,
        )
