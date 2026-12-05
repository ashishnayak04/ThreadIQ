from typing import get_args

from app.studio.style_ranker import Occasion, StyleRequest, WardrobePiece, rank_style_plans


def test_every_occasion_and_silhouette_has_complete_alternatives():
    for occasion in get_args(Occasion):
        for silhouette in ("either", "separates", "dress"):
            plans = rank_style_plans(StyleRequest(occasion=occasion, silhouette=silhouette))
            assert 2 <= len(plans) <= 3
            assert len({plan.id for plan in plans}) == len(plans)
            for plan in plans:
                roles = {piece.role for piece in plan.pieces}
                assert {"Footwear", "Accessory"} <= roles
                if "Dress" in roles:
                    assert "Top" not in roles and "Bottom" not in roles
                else:
                    assert {"Top", "Bottom"} <= roles


def test_formal_rain_reuses_compatible_owned_top_and_applies_palette():
    request = StyleRequest(
        occasion="formal",
        weather="rain",
        outside=True,
        budget="reuse",
        silhouette="separates",
        color="navy",
        wardrobe=[
            WardrobePiece(id="tee", title="Gym tee", category="upper_body"),
            WardrobePiece(id="jacket", title="Navy suit jacket", category="upper_body"),
        ],
    )
    best = rank_style_plans(request)[0]
    assert best.palette[0] == "#223650"
    assert best.pieces[0].closet_id == "jacket"
    assert any("tread" in piece.name for piece in best.pieces if piece.role == "Footwear")
    assert any(piece.role == "Layer" for piece in best.pieces)


def test_temperature_changes_ranking_and_cold_adds_a_layer():
    hot = rank_style_plans(StyleRequest(occasion="everyday", weather="hot", silhouette="separates"))
    cold = rank_style_plans(
        StyleRequest(occasion="everyday", weather="cold", silhouette="separates")
    )
    assert hot[0].id == "linen"
    assert cold[0].id != hot[0].id
    assert any(piece.role == "Layer" for piece in cold[0].pieces)
