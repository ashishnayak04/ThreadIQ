from __future__ import annotations

from app.memory.conversation_memory import ConversationMemory
from app.schemas import ContextMessageIn


def test_keeps_most_recent_messages() -> None:
    messages = [ContextMessageIn(role="user", content=f"m{i}") for i in range(5)]
    result = ConversationMemory(max_messages=3, max_chars=10000).build(messages)
    assert [turn.content for turn in result.turns] == ["m2", "m3", "m4"]
    assert result.dropped == 2
    assert result.truncated is True


def test_trims_to_character_budget() -> None:
    messages = [
        ContextMessageIn(role="user", content="x" * 40),
        ContextMessageIn(role="assistant", content="y" * 40),
        ContextMessageIn(role="user", content="z" * 40),
    ]
    result = ConversationMemory(max_messages=10, max_chars=60).build(messages)
    total = sum(len(turn.content) for turn in result.turns)
    assert total <= 60
    assert result.turns[-1].content == "z" * 40


def test_newest_user_kept_even_over_budget() -> None:
    result = ConversationMemory(max_messages=10, max_chars=5).build(
        [ContextMessageIn(role="user", content="hello world")]
    )
    assert result.turns[0].content == "hello"


def test_empty_history() -> None:
    result = ConversationMemory(max_messages=5, max_chars=1000).build([])
    assert result.turns == []
    assert result.truncated is False
