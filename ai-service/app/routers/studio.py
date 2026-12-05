"""Studio routes for camera body scanning, garment cutout, and outfit suggestions."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.dependencies.auth import require_service_key
from app.studio.body_scanner import analyze_body_frame
from app.studio.garment_cutout import create_garment_cutout_data_uri
from app.studio.outfit_engine import suggest_outfits_with_advice
from app.studio.schemas import (
    BodyScanRequest,
    BodySpecs,
    GarmentCutoutRequest,
    OutfitSuggestRequest,
    StudioApiSuccess,
)
from app.studio.size_predictor import predict_brand_sizes
from app.studio.style_ranker import StyleRequest, rank_style_plans
from app.studio.url_scraper import extract_garment_from_url
from app.studio.weekly_planner import build_weekly_plan


class ExtractGarmentRequest(BaseModel):
    url: str = Field(min_length=8, max_length=2048)


class WeeklyPlanRequest(BaseModel):
    specs: BodySpecs
    latitude: float = 28.6139
    longitude: float = 77.2090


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
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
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
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc

    return StudioApiSuccess(data={"cutoutDataUri": cutout_data_uri})


@router.post("/style-plans", response_model=StudioApiSuccess)
async def style_plans(payload: StyleRequest) -> StudioApiSuccess:
    return StudioApiSuccess(
        data={"plans": [plan.model_dump() for plan in rank_style_plans(payload)]}
    )


@router.post("/extract-garment", response_model=StudioApiSuccess)
async def extract_garment(payload: ExtractGarmentRequest) -> StudioApiSuccess:
    try:
        data = await extract_garment_from_url(payload.url)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    return StudioApiSuccess(data=data)


@router.post("/weekly-plan", response_model=StudioApiSuccess)
async def weekly_plan(payload: WeeklyPlanRequest) -> StudioApiSuccess:
    days = await build_weekly_plan(
        payload.specs,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    return StudioApiSuccess(data={"days": days})
