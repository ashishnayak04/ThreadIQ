"""Virtual try-on request/response schemas (wire contract with Node backend)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

TryOnCategory = Literal["TOP", "BOTTOM", "ONE_PIECE", "UNKNOWN"]
TryOnProviderStatus = Literal["QUEUED", "RUNNING", "SUCCEEDED", "FAILED"]
TryOnFailureReason = Literal["PROVIDER_ERROR", "PROVIDER_TIMEOUT", "INTERNAL_ERROR"]


class TryOnGenerateRequest(BaseModel):
    jobId: str = Field(min_length=1, max_length=128)
    personUrl: str = Field(min_length=1, max_length=2048)
    garmentUrl: str = Field(min_length=1, max_length=2048)
    category: TryOnCategory = "UNKNOWN"

    @field_validator("personUrl", "garmentUrl")
    @classmethod
    def _require_http(cls, value: str) -> str:
        if not value.startswith(("http://", "https://")):
            raise ValueError("URL must be http(s)")
        return value


class TryOnDataOut(BaseModel):
    jobId: str
    status: TryOnProviderStatus
    provider: str | None = None
    durationMs: int | None = None
    failureReason: TryOnFailureReason | None = None
    failureMessage: str | None = None
    resultBase64: str | None = None
    resultMimeType: str | None = None


class TryOnApiSuccess(BaseModel):
    success: Literal[True] = True
    data: TryOnDataOut


class TryOnErrorDetail(BaseModel):
    code: str
    message: str
    requestId: str = "-"


class TryOnApiErrorBody(BaseModel):
    success: Literal[False] = False
    error: TryOnErrorDetail
