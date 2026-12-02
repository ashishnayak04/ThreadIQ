"""Anthropometric brand size predictor mapping BodySpecs to retail brand sizing."""

from __future__ import annotations

from dataclasses import dataclass

from app.studio.schemas import BodySpecs, ClothingSize


@dataclass(frozen=True)
class _BrandChart:
    brand: str
    # Upper-chest cm thresholds for XS, S, M, L, XL
    chest_thresholds: tuple[float, float, float, float]
    fit_profile: str


_BRAND_CHARTS: tuple[_BrandChart, ...] = (
    _BrandChart("Zara", (86.0, 92.0, 98.0, 105.0), "Tailored European cut"),
    _BrandChart("Uniqlo", (88.0, 96.0, 104.0, 112.0), "Relaxed Asian-global block"),
    _BrandChart("H&M", (88.0, 95.0, 103.0, 111.0), "True-to-size regular fit"),
    _BrandChart("Nike", (88.0, 96.0, 104.0, 112.0), "Athletic tapered cut"),
    _BrandChart("Ralph Lauren", (90.0, 98.0, 106.0, 114.0), "Classic roomier drape"),
)

_SIZES: tuple[ClothingSize, ...] = ("XS", "S", "M", "L", "XL")
_FALLBACK_CHEST: dict[ClothingSize, float] = {
    "XS": 84.0,
    "S": 90.0,
    "M": 97.0,
    "L": 105.0,
    "XL": 113.0,
}


def _size_from_chest(
    chest_cm: float, thresholds: tuple[float, float, float, float]
) -> ClothingSize:
    for idx, limit in enumerate(thresholds):
        if chest_cm < limit:
            return _SIZES[idx]
    return "XL"


def predict_brand_sizes(specs: BodySpecs) -> list[dict[str, str]]:
    """Return recommended sizes across popular retail brands for the user's BodySpecs."""
    chest_cm = specs.estimated_chest_cm or _FALLBACK_CHEST.get(specs.estimated_size, 97.0)
    # Broad shoulders bump effective chest slightly for structured tops
    effective_chest = chest_cm + (2.0 if specs.shoulder_width_label == "broad" else 0.0)

    predictions: list[dict[str, str]] = []
    for chart in _BRAND_CHARTS:
        size = _size_from_chest(effective_chest, chart.chest_thresholds)
        note = chart.fit_profile
        if specs.body_build == "broad" and chart.brand == "Zara":
            note = "Slim European cut — size up if between sizes"
        predictions.append(
            {
                "brand": chart.brand,
                "size": size,
                "note": note,
            }
        )
    return predictions
