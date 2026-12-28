"""Supabase JWT verification dependency for FastAPI routes.

Verifies the caller's Bearer token directly with Supabase Auth (`/auth/v1/user`)
using ONLY the public anon key, and never trusts frontend-supplied user IDs.
"""

from dataclasses import dataclass

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import httpx

from app.core.config import Settings, get_settings

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    id: str
    email: str
    access_token: str


def require_supabase_config(settings: Settings) -> tuple[str, str]:
    url = (settings.supabase_url or "").strip().rstrip("/")
    anon_key = (settings.supabase_anon_key or "").strip()
    if not url or not anon_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase is not configured on the backend. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
        )
    return url, anon_key


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    """Validate the Bearer JWT with Supabase Auth and return the authenticated user."""
    supabase_url, anon_key = require_supabase_config(settings)

    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Provide a valid Bearer access token.",
        )

    token = credentials.credentials

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(
                f"{supabase_url}/auth/v1/user",
                headers={
                    "apikey": anon_key,
                    "Authorization": f"Bearer {token}",
                },
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to reach Supabase Auth service: {exc}",
        ) from exc

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication session.",
        )

    payload = response.json()
    user_id = payload.get("id")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Supabase Auth response did not include a user identifier.",
        )

    return AuthenticatedUser(
        id=str(user_id),
        email=str(payload.get("email") or ""),
        access_token=token,
    )
