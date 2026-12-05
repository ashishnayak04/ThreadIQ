"""Rank complete outfit combinations using explicit context and wardrobe inputs."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel, Field

Occasion = Literal["everyday", "office", "evening", "formal", "outdoor"]
Weather = Literal["hot", "mild", "cold", "rain"]
Style = Literal["minimal", "classic", "relaxed", "expressive"]
Fit = Literal["relaxed", "regular", "tailored"]
Color = Literal["black", "white", "gray", "navy", "blue", "earth", "green", "red", "warm", "purple"]
Category = Literal["upper_body", "lower_body", "dresses"]


class WardrobePiece(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=120)
    category: Category


class StyleRequest(BaseModel):
    occasion: Occasion
    weather: Weather = "mild"
    outside: bool = False
    style: Style | None = None
    fit: Fit | None = None
    color: Color | None = None
    budget: Literal["reuse", "value", "flexible"] = "value"
    silhouette: Literal["either", "separates", "dress"] = "either"
    wardrobe: list[WardrobePiece] = Field(default_factory=list, max_length=24)


class StylePiece(BaseModel):
    role: str
    name: str
    closet_id: str | None = None


class StylePlan(BaseModel):
    id: str
    title: str
    pieces: list[StylePiece]
    palette: list[str]
    reasons: list[str]


@dataclass(frozen=True)
class _Formula:
    id: str
    title: str
    occasions: tuple[Occasion, ...]
    styles: tuple[Style, ...]
    fit: Fit
    warm: bool
    dress: bool
    top: str
    top_terms: tuple[str, ...]
    bottom: str | None
    bottom_terms: tuple[str, ...]
    shoes: str
    accessory: str


_FORMULAS: tuple[_Formula, ...] = (
    _Formula(
        "linen",
        "Airy linen separates",
        ("everyday", "evening", "outdoor"),
        ("relaxed", "minimal"),
        "relaxed",
        False,
        False,
        "Open-collar linen shirt",
        ("linen shirt", "linen top"),
        "Straight cotton trousers",
        ("chino", "cotton trouser"),
        "Canvas sneakers or woven loafers",
        "Canvas tote",
    ),
    _Formula(
        "denim",
        "Denim and an easy layer",
        ("everyday", "outdoor"),
        ("relaxed", "classic"),
        "relaxed",
        True,
        False,
        "Cotton crew tee with an overshirt",
        ("tee", "t-shirt", "overshirt"),
        "Straight-leg jeans",
        ("jean", "denim"),
        "Low-profile sneakers",
        "Crossbody bag",
    ),
    _Formula(
        "knit",
        "Fine knit and tailored trousers",
        ("office", "evening", "everyday"),
        ("classic", "minimal"),
        "regular",
        True,
        False,
        "Fine-gauge knit polo or crewneck",
        ("polo", "knit", "sweater"),
        "Pleated trousers",
        ("pleated", "trouser", "chino"),
        "Loafers",
        "Simple watch",
    ),
    _Formula(
        "work",
        "Polished workday separates",
        ("office", "formal"),
        ("classic", "minimal"),
        "tailored",
        True,
        False,
        "Poplin shirt with a tailored blazer",
        ("oxford", "poplin", "blazer", "dress shirt"),
        "Tailored wool-blend trousers",
        ("tailored trouser", "suit trouser", "slack"),
        "Derby shoes or closed-toe flats",
        "Slim belt",
    ),
    _Formula(
        "suiting",
        "Evening suiting",
        ("formal", "evening"),
        ("classic", "expressive"),
        "tailored",
        False,
        False,
        "Lightweight suit jacket with a dress shirt",
        ("suit jacket", "dress shirt", "blazer"),
        "Matching suit trousers",
        ("suit trouser", "dress pant"),
        "Polished dress shoes",
        "Pocket square or small dress watch",
    ),
    _Formula(
        "tailoring",
        "Soft evening tailoring",
        ("formal", "office", "evening"),
        ("minimal", "classic"),
        "regular",
        False,
        False,
        "Unstructured blazer and a crisp shirt",
        ("blazer", "oxford", "dress shirt"),
        "Wide-leg tailored trousers",
        ("pleated", "dress pant", "slack"),
        "Leather loafers or pointed flats",
        "Small structured bag",
    ),
    _Formula(
        "daydress",
        "Easy day dress",
        ("everyday", "outdoor", "office"),
        ("minimal", "relaxed"),
        "relaxed",
        False,
        True,
        "Cotton shirt dress or sleeved midi",
        ("shirt dress", "cotton dress", "midi"),
        None,
        (),
        "Flat sandals or clean sneakers",
        "Tote bag",
    ),
    _Formula(
        "jerseydress",
        "Layered jersey dress",
        ("outdoor", "everyday"),
        ("relaxed", "expressive"),
        "regular",
        True,
        True,
        "Stretch jersey dress with a light overshirt",
        ("jersey dress", "t-shirt dress"),
        None,
        (),
        "Supportive low-top sneakers",
        "Crossbody bag",
    ),
    _Formula(
        "wrap",
        "Wrap dress and simple accents",
        ("evening", "office", "everyday"),
        ("classic", "expressive"),
        "regular",
        True,
        True,
        "Wrap midi dress",
        ("wrap dress", "wrap midi"),
        None,
        (),
        "Low block heels or pointed flats",
        "Small pendant and shoulder bag",
    ),
    _Formula(
        "columndress",
        "Evening column dress",
        ("formal", "evening"),
        ("minimal", "expressive"),
        "regular",
        False,
        True,
        "Solid-color ankle-length column dress",
        ("column dress", "evening dress", "maxi", "gown"),
        None,
        (),
        "Closed-toe dress flats or low heels",
        "Structured clutch",
    ),
    _Formula(
        "eveningdress",
        "Structured evening dress",
        ("formal", "evening"),
        ("classic", "expressive"),
        "tailored",
        True,
        True,
        "Long-sleeve tailored midi dress",
        ("tailored dress", "sleeve dress", "formal dress"),
        None,
        (),
        "Pointed flats or block heels",
        "Small earrings and evening bag",
    ),
)

_PALETTES: dict[Color, tuple[str, str, str]] = {
    "black": ("#202126", "#B4B1A9", "#F4F0E7"),
    "white": ("#F5F0E6", "#233248", "#9D7859"),
    "gray": ("#737781", "#252A35", "#EFEAE2"),
    "navy": ("#223650", "#EFE5D4", "#9C735B"),
    "blue": ("#466F9E", "#E4D9C7", "#283043"),
    "earth": ("#81634B", "#D9C9B1", "#515839"),
    "green": ("#42624E", "#D1BEA7", "#263331"),
    "red": ("#894251", "#EDE2D2", "#35333D"),
    "warm": ("#B8663F", "#EAD8BA", "#33414F"),
    "purple": ("#6C5480", "#E4D8E1", "#3B414E"),
}
_OCCASION_LABELS: dict[Occasion, str] = {
    "everyday": "everyday plans",
    "office": "work or an interview",
    "evening": "dinner or an evening out",
    "formal": "a formal event",
    "outdoor": "time outdoors",
}


def _owned(
    wardrobe: list[WardrobePiece], category: Category, terms: tuple[str, ...], excluded: str | None
) -> WardrobePiece | None:
    return next(
        (
            piece
            for piece in wardrobe
            if piece.category == category
            and piece.id != excluded
            and any(term in piece.title.lower() for term in terms)
        ),
        None,
    )


def _piece(role: str, description: str, owned: WardrobePiece | None) -> StylePiece:
    return StylePiece(
        role=role, name=owned.title if owned else description, closet_id=owned.id if owned else None
    )


def rank_style_plans(request: StyleRequest) -> list[StylePlan]:
    scored: list[tuple[int, _Formula, WardrobePiece | None, WardrobePiece | None]] = []
    exposed = request.outside or request.occasion == "outdoor"
    for formula in _FORMULAS:
        if request.occasion not in formula.occasions:
            continue
        if (request.silhouette == "dress" and not formula.dress) or (
            request.silhouette == "separates" and formula.dress
        ):
            continue
        top_category: Category = "dresses" if formula.dress else "upper_body"
        top = _owned(request.wardrobe, top_category, formula.top_terms, None)
        bottom = _owned(
            request.wardrobe, "lower_body", formula.bottom_terms, top.id if top else None
        )
        wardrobe_weight = {"reuse": 7, "value": 4, "flexible": 2}[request.budget]
        score = 5 * (request.style in formula.styles) + 4 * (request.fit == formula.fit)
        score += wardrobe_weight * (int(top is not None) + int(bottom is not None))
        score += 5 * (request.weather == "hot" and not formula.warm)
        score += 5 * (request.weather == "cold" and formula.warm)
        score += 2 * (request.occasion == formula.occasions[0])
        scored.append((score, formula, top, bottom))

    plans: list[StylePlan] = []
    default_colors: tuple[Color, ...] = (
        ("navy", "earth", "black")
        if request.occasion in {"office", "formal"}
        else ("earth", "blue", "green")
    )
    for index, (_, formula, top, bottom) in enumerate(
        sorted(scored, key=lambda item: -item[0])[:3]
    ):
        palette_color = request.color or default_colors[index]
        pieces = [_piece("Dress" if formula.dress else "Top", formula.top, top)]
        if formula.bottom:
            pieces.append(_piece("Bottom", formula.bottom, bottom))
        shoes = formula.shoes
        accessory = formula.accessory
        reasons = [
            f"The pieces suit {_OCCASION_LABELS[request.occasion]} and offer a {formula.fit} fit as a starting point."
        ]
        if request.style in formula.styles:
            reasons.append(f"The main pieces reflect your {request.style} style preference.")
        if request.weather == "hot":
            reasons.append(
                "Choose breathable versions of these pieces and keep any outer layer light."
            )
        if request.weather == "cold":
            pieces.append(
                StylePiece(
                    role="Layer", name="Insulated coat" if exposed else "Warm removable knit layer"
                )
            )
            reasons.append(
                "A removable warm layer makes it easier to adjust as the temperature changes."
            )
        if request.weather == "rain" and exposed:
            pieces.append(StylePiece(role="Layer", name="Water-resistant coat or shell"))
            shoes = (
                "Water-resistant shoes with tread"
                if request.occasion in {"everyday", "outdoor"}
                else "Water-resistant closed-toe shoes with tread"
            )
            accessory = "Compact umbrella"
            reasons.append(
                "Water-resistant layers and shoes account for time outdoors in the rain."
            )
        pieces.extend(
            (StylePiece(role="Footwear", name=shoes), StylePiece(role="Accessory", name=accessory))
        )
        if top or bottom:
            reasons.append(
                "Marked wardrobe pieces are selected from your own uploads. Check their color and fit against the rest of the outfit."
            )
        if request.budget == "reuse":
            reasons.append(
                "Try the closest pieces you already own and borrow or thrift any missing items."
            )
        elif request.budget == "value":
            reasons.append(
                "Use basic fabrics or secondhand pieces to keep costs down. Store prices and stock can vary."
            )
        if request.color:
            reasons.append(f"The palette pairs {request.color} with two coordinating shades.")
        plans.append(
            StylePlan(
                id=formula.id,
                title=formula.title,
                pieces=pieces,
                palette=list(_PALETTES[palette_color]),
                reasons=reasons,
            )
        )
    return plans
