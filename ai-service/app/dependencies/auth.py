"""Service-to-service authentication.

The AI Engine never authenticates end users; it only verifies a shared secret
when the backend is configured to send one. When ``AI_SERVICE_API_KEY`` is
unset the endpoint is open, which is fine for trusted internal networks.
"""

from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config.settings import Settings, get_settings

_bearer_scheme = HTTPBearer(auto_error=False)


def require_service_key(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> None:
    """Reject requests that do not present the configured service key."""
    expected = settings.ai_service_api_key
    if not expected:
        return
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or credentials.credentials != expected
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing service API key",
        )
