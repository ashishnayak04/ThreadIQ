"""Virtual try-on routes.

Thin layer: validate the payload, delegate to ``TryOnService``. Authenticated
with the shared service key (same pattern as recommendations).
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.dependencies.auth import require_service_key
from app.routers.try_on_deps import get_try_on_service
from app.tryon.schemas import TryOnApiSuccess, TryOnGenerateRequest
from app.tryon.service import TryOnService

router = APIRouter(
    prefix="/ai/try-on",
    tags=["try-on"],
    dependencies=[Depends(require_service_key)],
)


@router.post("/generate", response_model=TryOnApiSuccess, status_code=status.HTTP_202_ACCEPTED)
async def generate_try_on(
    payload: TryOnGenerateRequest,
    request: Request,
    service: TryOnService = Depends(get_try_on_service),
) -> TryOnApiSuccess:
    request_id = getattr(request.state, "request_id", "-")
    data = await service.generate(payload, request_id=request_id)
    return TryOnApiSuccess(data=data)


@router.get("/status/{job_id}", response_model=TryOnApiSuccess)
async def try_on_status(
    job_id: str,
    service: TryOnService = Depends(get_try_on_service),
) -> TryOnApiSuccess:
    data = await service.status(job_id)
    if data is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unknown try-on job (it may have expired after a service restart)",
        )
    return TryOnApiSuccess(data=data)
