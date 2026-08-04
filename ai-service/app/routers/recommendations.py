"""AI recommendation routes.

This layer is intentionally thin: it validates the payload via Pydantic and
delegates to the ``RecommendationService``. No business logic lives here.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app.dependencies.auth import require_service_key
from app.dependencies.container import get_recommendation_service
from app.schemas import RecommendationRequest
from app.schemas.responses import ApiSuccess
from app.services.recommendation_service import RecommendationService

router = APIRouter(
    prefix="/ai",
    tags=["ai"],
    dependencies=[Depends(require_service_key)],
)


@router.post("/recommendations/generate", response_model=ApiSuccess)
async def generate_recommendation(
    payload: RecommendationRequest,
    request: Request,
    service: RecommendationService = Depends(get_recommendation_service),
) -> ApiSuccess:
    request_id = getattr(request.state, "request_id", "-")
    return await service.generate(payload, request_id=request_id)
