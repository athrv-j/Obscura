"""Silent Assumption Detector AI service — reuses configured backend LLM provider.

Includes:
- Verbatim source_phrase grounding safeguard.
- Duplicate/overlapping assumption deduplication via token Jaccard similarity.
- Never auto-approves assumptions.
"""

import json
import re

from fastapi import HTTPException, status
import httpx
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.assumptions import DetectedAssumptionItem, SilentAssumptionPayload
from app.services.ai_analyzer import _extract_json_object, _require_ai_config

ASSUMPTION_SYSTEM_PROMPT = """You are OBSCURA's Silent Assumption Detector.
Analyze a client's project brief and uncover hidden, unconfirmed expectations across these categories:
- Features and functionality
- Design and user experience
- Technology and integrations
- Performance and scalability
- Security and privacy
- Content and assets
- Maintenance and support
- Delivery and responsibilities
- Testing and acceptance
- Deployment and hosting

Strict rules:
1. Do NOT invent client commitments, budgets, or deadlines.
2. source_phrase MUST be a verbatim substring copied from the original brief, or null if the assumption arises from an omission.
3. basis MUST be "explicit" (directly stated) or "inferred" (unconfirmed implication requiring human approval).
4. priority MUST be one of: "Critical", "High", "Medium", "Low".
5. Return 6 to 10 DISTINCT, non-overlapping assumptions covering the most consequential gaps.
6. Every assumption must include a specific, actionable clarification_question.
7. Return ONLY valid JSON matching this shape:
{
  "assumptions": [
    {
      "title": "string",
      "category": "string",
      "explanation": "string",
      "source_phrase": "verbatim substring or null",
      "why_assumed": "string",
      "basis": "explicit|inferred",
      "consequences_if_wrong": "string",
      "priority": "Critical|High|Medium|Low",
      "clarification_question": "string"
    }
  ]
}"""


def _tokens(text: str) -> set[str]:
    return {t for t in re.findall(r"[a-z0-9]+", text.lower()) if len(t) > 2}


def _jaccard(a: set[str], b: set[str]) -> float:
    if not a and not b:
        return 1.0
    union = a | b
    return len(a & b) / len(union) if union else 0.0


def deduplicate_assumptions(
    items: list[DetectedAssumptionItem],
    threshold: float = 0.72,
) -> tuple[list[DetectedAssumptionItem], int]:
    """Filter out overlapping or duplicate assumptions, preserving first occurrence."""
    unique: list[DetectedAssumptionItem] = []
    fingerprints: list[set[str]] = []
    removed = 0

    for item in items:
        fp = _tokens(f"{item.title} {item.explanation}")
        if any(_jaccard(fp, existing) >= threshold for existing in fingerprints):
            removed += 1
            continue
        unique.append(item)
        fingerprints.append(fp)

    return unique, removed


async def detect_silent_assumptions(
    brief_text: str,
    settings: Settings,
) -> tuple[str, str, list[DetectedAssumptionItem], int]:
    provider, model, api_key = _require_ai_config(settings)

    try:
        if provider in ("openai", "openai_compatible"):
            base_url = (
                settings.ai_base_url or "https://api.openai.com/v1"
                if provider == "openai"
                else settings.ai_base_url
            )
            if not base_url:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="AI_BASE_URL is required when AI_PROVIDER=openai_compatible.",
                )
            async with httpx.AsyncClient(timeout=50.0) as client:
                req_body = {
                    "model": model,
                    "temperature": 0.2,
                    "max_tokens": 4096,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": ASSUMPTION_SYSTEM_PROMPT},
                        {"role": "user", "content": f"Original client brief:\n\n{brief_text}"},
                    ],
                }
                response = await client.post(
                    f"{base_url.rstrip('/')}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json=req_body,
                )
                # Retry once without strict json_object mode if provider throws intermittent 400
                if response.status_code == 400:
                    req_body.pop("response_format", None)
                    response = await client.post(
                        f"{base_url.rstrip('/')}/chat/completions",
                        headers={
                            "Authorization": f"Bearer {api_key}",
                            "Content-Type": "application/json",
                        },
                        json=req_body,
                    )
            response.raise_for_status()
            raw = str(response.json()["choices"][0]["message"]["content"])
        elif provider == "gemini":
            async with httpx.AsyncClient(timeout=50.0) as client:
                response = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                    params={"key": api_key},
                    headers={"Content-Type": "application/json"},
                    json={
                        "system_instruction": {"parts": [{"text": ASSUMPTION_SYSTEM_PROMPT}]},
                        "contents": [
                            {"role": "user", "parts": [{"text": f"Original client brief:\n\n{brief_text}"}]}
                        ],
                        "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
                    },
                )
            response.raise_for_status()
            raw = str(response.json()["candidates"][0]["content"]["parts"][0]["text"])
        elif provider == "anthropic":
            async with httpx.AsyncClient(timeout=50.0) as client:
                response = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": api_key,
                        "anthropic-version": "2023-06-01",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "max_tokens": 4096,
                        "temperature": 0.2,
                        "system": ASSUMPTION_SYSTEM_PROMPT,
                        "messages": [{"role": "user", "content": f"Original client brief:\n\n{brief_text}"}],
                    },
                )
            response.raise_for_status()
            raw = str(response.json()["content"][0]["text"])
        else:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Unsupported AI_PROVIDER '{provider}'.",
            )
    except HTTPException:
        raise
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=f"AI provider '{provider}' timed out detecting assumptions.",
        ) from exc
    except httpx.HTTPStatusError as exc:
        code = exc.response.status_code
        if code == 429:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"AI provider '{provider}' rate limit exceeded. Please retry shortly.",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider '{provider}' returned HTTP {code}.",
        ) from exc
    except Exception as exc:
        safe_msg = str(exc).replace(api_key, "[REDACTED]") if api_key else str(exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Assumption detection failed: {safe_msg}",
        ) from exc

    try:
        parsed = _extract_json_object(raw)
        validated = SilentAssumptionPayload.model_validate(parsed)
    except (ValueError, KeyError, json.JSONDecodeError, ValidationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider returned malformed assumption output: {exc}",
        ) from exc

    # Grounding safeguard: drop non-verbatim source phrases
    lower_brief = brief_text.lower()
    for item in validated.assumptions:
        if item.source_phrase and item.source_phrase.strip().lower() not in lower_brief:
            item.source_phrase = None

    unique_items, duplicates_removed = deduplicate_assumptions(validated.assumptions)
    return provider, model, unique_items, duplicates_removed
