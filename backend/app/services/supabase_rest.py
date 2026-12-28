"""Thin Supabase PostgREST client that ALWAYS forwards the caller's JWT.

Using the public anon key + user Bearer token guarantees PostgreSQL Row Level
Security (RLS) enforces ownership on every single read and write.
"""

from typing import Any

from fastapi import HTTPException, status
import httpx

from app.core.auth import AuthenticatedUser, require_supabase_config
from app.core.config import Settings


class SupabaseRestClient:
    def __init__(self, settings: Settings, user: AuthenticatedUser) -> None:
        base_url, anon_key = require_supabase_config(settings)
        self._rest_url = f"{base_url}/rest/v1"
        self._headers = {
            "apikey": anon_key,
            "Authorization": f"Bearer {user.access_token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    async def _request(
        self,
        method: str,
        table: str,
        *,
        params: dict[str, str] | None = None,
        json_body: Any = None,
        prefer: str | None = None,
    ) -> Any:
        headers = dict(self._headers)
        if prefer:
            headers["Prefer"] = prefer

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.request(
                    method,
                    f"{self._rest_url}/{table}",
                    headers=headers,
                    params=params,
                    json=json_body,
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Unable to reach Supabase database API: {exc}",
            ) from exc

        if response.status_code >= 400:
            detail: Any = "Database request failed."
            try:
                err_json = response.json()
                detail = err_json.get("message") or err_json.get("hint") or detail
            except Exception:
                pass
            raise HTTPException(
                status_code=response.status_code if response.status_code < 500 else status.HTTP_502_BAD_GATEWAY,
                detail=detail,
            )

        if not response.content:
            return None
        return response.json()

    async def select(self, table: str, params: dict[str, str]) -> list[dict[str, Any]]:
        data = await self._request("GET", table, params=params)
        return data if isinstance(data, list) else []

    async def insert(self, table: str, row: dict[str, Any]) -> dict[str, Any]:
        data = await self._request(
            "POST",
            table,
            json_body=row,
            prefer="return=representation",
        )
        if isinstance(data, list) and data:
            return data[0]
        return data or {}

    async def update(
        self,
        table: str,
        match_params: dict[str, str],
        patch: dict[str, Any],
    ) -> list[dict[str, Any]]:
        data = await self._request(
            "PATCH",
            table,
            params=match_params,
            json_body=patch,
            prefer="return=representation",
        )
        return data if isinstance(data, list) else []

    async def delete(self, table: str, match_params: dict[str, str]) -> None:
        await self._request("DELETE", table, params=match_params)
