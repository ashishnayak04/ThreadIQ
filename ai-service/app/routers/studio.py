"""Studio routes for camera body scanning, garment cutout, and outfit suggestions."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies.auth import require_service_key
from app.studio.body_scanner import analyze_body_frame
from app.studio.garment_cutout import create_garment_cutout_data_uri
from app.studio.outfit_engine import suggest_outfits_with_advice
from app.studio.schemas import (
    BodyScanRequest,
    GarmentCutoutRequest,
    OutfitSuggestRequest,
    StudioApiSuccess,
)
from app.studio.size_predictor import predict_brand_sizes

router = APIRouter(
    prefix="/ai/studio",
    tags=["studio"],
    dependencies=[Depends(require_service_key)],
)


@router.post("/body-scan", response_model=StudioApiSuccess)
async def scan_body(payload: BodyScanRequest) -> StudioApiSuccess:
    try:
        result = analyze_body_frame(
            payload.image_base64,
            height_cm=payload.height_cm,
            pose_landmarks=payload.pose_landmarks,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return StudioApiSuccess(
        data={
            "specs": result.specs.model_dump(),
            "analyzer": result.analyzer,
        }
    )


@router.post("/suggest-outfits", response_model=StudioApiSuccess)
async def get_outfit_suggestions(payload: OutfitSuggestRequest) -> StudioApiSuccess:
    outfits, styling_advice = await suggest_outfits_with_advice(
        specs=payload.specs,
        occasion=payload.occasion,
        weather=payload.weather,
        style_preference=payload.style_preference,
    )
    return StudioApiSuccess(
        data={
            "occasion": payload.occasion,
            "outfits": [o.model_dump() for o in outfits],
            "styling_advice": styling_advice,
            "brand_sizes": predict_brand_sizes(payload.specs),
        }
    )


@router.post("/garment-cutout", response_model=StudioApiSuccess)
async def garment_cutout(payload: GarmentCutoutRequest) -> StudioApiSuccess:
    try:
        cutout_data_uri = await create_garment_cutout_data_uri(payload.image_url)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return StudioApiSuccess(data={"cutoutDataUri": cutout_data_uri})
