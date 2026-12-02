"""Occasion-aware outfit recommendation engine with optional free LLM styling."""

from __future__ import annotations

import json
from dataclasses import dataclass

from app.config.settings import get_settings
from app.studio.schemas import BodySpecs, OutfitSuggestion


@dataclass(frozen=True)
class _CatalogGarment:
    id: str
    title: str
    occasions: tuple[str, ...]
    category: str
    garment_image_url: str
    color_palette: tuple[str, ...]
    best_for_builds: tuple[str, ...]
    best_for_tones: tuple[str, ...]
    price_tier: str
    fit_note: str


_CATALOG: tuple[_CatalogGarment, ...] = (
    _CatalogGarment(
        id="linen-overshirt-sand",
        title="Tailored Sand Linen Overshirt",
        occasions=("casual", "date-night", "vacation", "weekend"),
        category="upper_body",
        garment_image_url="https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=768&q=80",
        color_palette=("#D8CBB8", "#141312", "#FAF8F5"),
        best_for_builds=("slim", "athletic", "regular"),
        best_for_tones=("medium", "tan", "deep", "light-medium"),
        price_tier="Mid-range",
        fit_note="Structured shoulder seam sharpens your silhouette without adding bulk.",
    ),
    _CatalogGarment(
        id="charcoal-knit-polo",
        title="Charcoal Merino Knit Polo",
        occasions=("date-night", "office", "smart-casual", "dinner"),
        category="upper_body",
        garment_image_url="https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=768&q=80",
        color_palette=("#2B2A29", "#E5E0D8", "#8C867D"),
        best_for_builds=("athletic", "regular", "broad"),
        best_for_tones=("fair", "light-medium", "medium", "tan"),
        price_tier="Mid-range",
        fit_note="Fine-gauge knit drapes cleanly across the chest and shoulders.",
    ),
    _CatalogGarment(
        id="navy-structured-blazer",
        title="Midnight Navy Unstructured Blazer",
        occasions=("office", "wedding", "formal", "interview", "date-night"),
        category="upper_body",
        garment_image_url="https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=768&q=80",
        color_palette=("#1B263B", "#FAF8F5", "#6B665F"),
        best_for_builds=("slim", "athletic", "regular", "broad"),
        best_for_tones=("fair", "light-medium", "medium", "tan", "deep"),
        price_tier="Elevated",
        fit_note="Natural-shoulder tailoring balances upper-body width for formal settings.",
    ),
    _CatalogGarment(
        id="crisp-ivory-oxford",
        title="Crisp Ivory Oxford Shirt",
        occasions=("office", "wedding", "interview", "smart-casual", "date-night"),
        category="upper_body",
        garment_image_url="https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=768&q=80",
        color_palette=("#FAF8F5", "#141312", "#C2B8A3"),
        best_for_builds=("slim", "athletic", "regular", "broad"),
        best_for_tones=("medium", "tan", "deep", "light-medium", "fair"),
        price_tier="Accessible",
        fit_note="Clean vertical placket elongates the torso and pairs with any trouser.",
    ),
    _CatalogGarment(
        id="olive-utility-jacket",
        title="Olive Cotton Utility Jacket",
        occasions=("casual", "travel", "weekend", "concert"),
        category="upper_body",
        garment_image_url="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=768&q=80",
        color_palette=("#4A553B", "#141312", "#D8CBB8"),
        best_for_builds=("slim", "regular", "athletic"),
        best_for_tones=("fair", "light-medium", "medium", "tan"),
        price_tier="Mid-range",
        fit_note="Boxy cropped cut adds balanced structure to the shoulder line.",
    ),
    _CatalogGarment(
        id="black-minimal-tee",
        title="Heavyweight Onyx Crew Tee",
        occasions=("casual", "gym", "travel", "weekend"),
        category="upper_body",
        garment_image_url="https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=768&q=80",
        color_palette=("#141312", "#6B665F", "#FAF8F5"),
        best_for_builds=("athletic", "regular", "broad", "slim"),
        best_for_tones=("fair", "light-medium", "medium", "tan", "deep"),
        price_tier="Accessible",
        fit_note="280gsm cotton holds a crisp drape around the arms and chest.",
    ),
    _CatalogGarment(
        id="tailored-stone-chinos",
        title="Tailored Stone Pleated Trousers",
        occasions=("office", "smart-casual", "wedding", "date-night", "casual"),
        category="lower_body",
        garment_image_url="https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=768&q=80",
        color_palette=("#D8CBB8", "#141312", "#6B665F"),
        best_for_builds=("slim", "athletic", "regular", "broad"),
        best_for_tones=("fair", "light-medium", "medium", "tan", "deep"),
        price_tier="Mid-range",
        fit_note="Tapered leg line complements your height profile and balances shoulder width.",
    ),
    _CatalogGarment(
        id="selvedge-indigo-denim",
        title="Straight-Cut Indigo Denim",
        occasions=("casual", "weekend", "travel", "date-night", "concert"),
        category="lower_body",
        garment_image_url="https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=768&q=80",
        color_palette=("#1F2A44", "#FAF8F5", "#8C867D"),
        best_for_builds=("slim", "athletic", "regular", "broad"),
        best_for_tones=("fair", "light-medium", "medium", "tan", "deep"),
        price_tier="Accessible",
        fit_note="Clean straight leg proportions anchor structured tops and overshirts.",
    ),
    _CatalogGarment(
        id="silk-midi-wrap-dress",
        title="Espresso Satin Wrap Dress",
        occasions=("wedding", "date-night", "dinner", "formal", "party"),
        category="dresses",
        garment_image_url="https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=768&q=80",
        color_palette=("#3D2B1F", "#D8CBB8", "#141312"),
        best_for_builds=("slim", "athletic", "regular"),
        best_for_tones=("fair", "light-medium", "medium", "tan", "deep"),
        price_tier="Elevated",
        fit_note="Adjustable wrap waist and V-neckline elongate the upper frame.",
    ),
)


def suggest_outfits(
    specs: BodySpecs,
    occasion: str,
    weather: str | None = None,
    style_preference: str | None = None,
) -> list[OutfitSuggestion]:
    """Rank and tailor outfit suggestions including upper, lower, and dress options."""
    occ_norm = occasion.strip().lower()
    scored: list[tuple[int, _CatalogGarment]] = []

    for item in _CATALOG:
        score = 0
        if any(tag in occ_norm or occ_norm in tag for tag in item.occasions):
            score += 5
        if specs.body_build in item.best_for_builds:
            score += 2
        if specs.skin_tone in item.best_for_tones:
            score += 2
        if (
            weather
            and "cold" in weather.lower()
            and ("jacket" in item.title.lower() or "blazer" in item.title.lower())
        ):
            score += 2
        if style_preference and style_preference.lower() in item.title.lower():
            score += 2
        scored.append((score, item))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    # Ensure at least 1 lower_body item is surfaced so users can pair Top + Bottom
    top_items = [item for _, item in scored[:4]]
    if not any(i.category == "lower_body" for i in top_items):
        lower = next((item for _, item in scored if item.category == "lower_body"), None)
        if lower is not None:
            top_items[-1] = lower

    chest_note = f" (~{int(specs.estimated_chest_cm)} cm chest)" if specs.estimated_chest_cm else ""

    return [
        OutfitSuggestion(
            id=item.id,
            title=item.title,
            category=item.category,
            garment_image_url=item.garment_image_url,
            color_palette=list(item.color_palette),
            fit_reason=(
                f"Recommended in size {specs.estimated_size}{chest_note} for your {specs.body_build} build "
                f"and {specs.shoulder_width_label} shoulders. {item.fit_note}"
            ),
            occasion_match=f"Curated for {occasion.strip()} ({specs.skin_tone} skin tone, {specs.hair_color} hair)",
            estimated_price_tier=item.price_tier,
        )
        for item in top_items
    ]


def _default_advice(specs: BodySpecs, occasion: str) -> dict[str, str]:
    occ = occasion.strip().lower()
    footwear = (
        "Minimalist white leather sneakers or suede loafers"
        if any(k in occ for k in ("casual", "weekend", "travel"))
        else "Polished leather loafers or derby shoes"
    )
    if "gym" in occ:
        footwear = "Clean monochrome running trainers"

    color_harmony = (
        f"Warm earth tones (sand, olive, espresso) and crisp ivory contrast nicely with your "
        f"{specs.skin_tone} skin tone and {specs.hair_color} hair."
    )
    accessory = (
        "Brushed steel watch and subtle leather belt matching your footwear."
        if specs.shoulder_width_label != "narrow"
        else "Structured collar or layered overshirt to add crisp shoulder definition."
    )
    return {
        "headline": f"Balanced {specs.body_build} silhouette for {occasion.strip()}",
        "color_harmony": color_harmony,
        "footwear_pairing": footwear,
        "accessory_pairing": accessory,
        "source": "rule-engine",
    }


async def suggest_outfits_with_advice(
    specs: BodySpecs,
    occasion: str,
    weather: str | None = None,
    style_preference: str | None = None,
) -> tuple[list[OutfitSuggestion], dict[str, str]]:
    outfits = suggest_outfits(specs, occasion, weather, style_preference)
    advice = _default_advice(specs, occasion)

    settings = get_settings()
    if not settings.ai_api_key or settings.ai_api_key.startswith("test"):
        return outfits, advice

    try:
        from openai import AsyncOpenAI

        client = AsyncOpenAI(
            api_key=settings.ai_api_key,
            base_url=settings.ai_base_url or None,
            timeout=4.0,
        )
        model = settings.ai_model or "gpt-4o-mini"
        prompt = (
            f"Give concise JSON styling advice for a {specs.body_build} build (size {specs.estimated_size}, "
            f"{specs.shoulder_width_label} shoulders, {specs.skin_tone} skin tone, {specs.hair_color} hair) "
            f"attending {occasion!r} (weather: {weather or 'mild'}). "
            f"Return JSON with keys: headline, color_harmony, footwear_pairing, accessory_pairing."
        )
        resp = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            max_tokens=220,
            temperature=0.6,
        )
        content = resp.choices[0].message.content or "{}"
        parsed = json.loads(content)
        if isinstance(parsed, dict) and parsed.get("headline"):
            advice = {
                "headline": str(parsed.get("headline", advice["headline"])),
                "color_harmony": str(parsed.get("color_harmony", advice["color_harmony"])),
                "footwear_pairing": str(parsed.get("footwear_pairing", advice["footwear_pairing"])),
                "accessory_pairing": str(
                    parsed.get("accessory_pairing", advice["accessory_pairing"])
                ),
                "source": "llm",
            }
    except Exception:
        pass

    return outfits, advice
