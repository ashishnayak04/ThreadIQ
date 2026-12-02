"""Weather-synced 7-day outfit planner using free Open-Meteo forecast (no API key)."""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

import httpx

from app.studio.outfit_engine import suggest_outfits
from app.studio.schemas import BodySpecs

_DAYS = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
_DEFAULT_OCCASIONS = (
    "Office",
    "Office",
    "Smart Casual",
    "Date Night",
    "Casual",
    "Weekend",
    "Casual",
)


def _weather_label(code: int, temp_max: float) -> tuple[str, str]:
    temp = round(temp_max)
    if code >= 61:
        return f"Rainy ({temp}°C)", "cold"
    if temp_max <= 16:
        return f"Cool ({temp}°C)", "cold"
    if temp_max >= 28:
        return f"Warm ({temp}°C)", "warm"
    return f"Mild ({temp}°C)", "mild"


async def build_weekly_plan(
    specs: BodySpecs,
    *,
    latitude: float = 28.6139,
    longitude: float = 77.2090,
) -> list[dict[str, Any]]:
    """Generate a 7-day weather-aware outfit lineup."""
    daily_temps: list[tuple[str, str]] = []

    try:
        url = (
            "https://api.open-meteo.com/v1/forecast"
            f"?latitude={latitude}&longitude={longitude}"
            "&daily=weather_code,temperature_2m_max&timezone=auto&forecast_days=7"
        )
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                daily = resp.json().get("daily", {})
                codes = daily.get("weather_code", [])
                temps = daily.get("temperature_2m_max", [])
                for code, tmax in zip(codes[:7], temps[:7], strict=False):
                    daily_temps.append(_weather_label(int(code), float(tmax)))
    except Exception:
        daily_temps = []

    while len(daily_temps) < 7:
        daily_temps.append(("Mild (22°C)", "mild"))

    today = date.today()
    plan: list[dict[str, Any]] = []
    for idx in range(7):
        day_date = today + timedelta(days=idx)
        day_name = _DAYS[day_date.weekday()]
        occasion = _DEFAULT_OCCASIONS[day_date.weekday()]
        weather_text, weather_hint = daily_temps[idx]
        suggestions = suggest_outfits(specs, occasion=occasion, weather=weather_hint)
        top_pick = suggestions[0]
        plan.append(
            {
                "day": f"{day_name} ({day_date.strftime('%b %d')})",
                "occasion": occasion,
                "weather": weather_text,
                "outfit": top_pick.model_dump(),
            }
        )
    return plan
