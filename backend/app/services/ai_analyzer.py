"""Configurable backend-only LLM brief analysis service.

Supports:
- openai
- gemini
- anthropic
- openai_compatible (via AI_BASE_URL)

Never fabricates a response or falls back to mock data when unconfigured.
"""

import json
import re
from typing import Any

from fastapi import HTTPException, status
import httpx
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.analysis import StructuredAnalysisPayload

REQUIRED_BRIEF_SECTIONS: list[tuple[str, str, str]] = [
    ("overview", "Project Overview", "Concise summary of the requested engagement."),
    ("objectives", "Objectives", "Intended business or user outcomes."),
    ("deliverables", "Deliverables", "Concrete outputs or artifacts to hand over."),
    ("functional", "Functional Requirements", "Requested features and user workflows."),
    ("non_functional", "Non-Functional Requirements", "Performance, responsiveness, security, and quality targets."),
    ("timeline", "Timeline", "Target dates, milestones, and review cadences."),
    ("budget", "Budget", "Target investment range and commercial constraints."),
    ("responsibilities", "Responsibilities", "Client vs. freelancer ownership for content and approvals."),
    ("dependencies", "Dependencies", "External assets, tools, or decisions blocking delivery."),
    ("acceptance_criteria", "Acceptance Criteria", "Observable checks that define completion."),
]

SYSTEM_PROMPT = """You are OBSCURA's Expectation Intelligence Engine.
Analyze the client's raw project brief and return ONLY valid JSON matching the exact schema below.

Strict rules:
1. Never invent missing values, budgets, deadlines, or source quotes.
2. source_quote MUST be a verbatim substring copied from the original brief, or null if absent.
3. Classify every finding as exactly one of:
   - "CONFIRMED" (explicitly stated in the brief)
   - "UNCLEAR" (mentioned but ambiguous or subjective)
   - "MISSING" (important project information absent from the brief)
   - "INFERRED" (a possible interpretation requiring human confirmation — never confirmed)
   Include at least 1 INFERRED finding if any reasonable implication exists (e.g., mobile responsiveness implying responsive breakpoints, or contact form implying spam protection/email routing).
4. confidence_estimate is a float between 0.0 and 1.0 representing an AI estimate only.
5. Extract vague expressions (e.g., modern, simple, user-friendly, ASAP, fast, professional, complete, high quality) into ambiguities with a clear explanation of why each needs clarification.
6. MUST include at least 5 specific prioritised clarification questions across "critical", "important", and "optional" — never return an empty questions array.
7. MUST populate generated_brief with ALL 10 sections in exact order (never omit any section):
   1. overview ("Project Overview")
   2. objectives ("Objectives")
   3. deliverables ("Deliverables")
   4. functional ("Functional Requirements")
   5. non_functional ("Non-Functional Requirements")
   6. timeline ("Timeline")
   7. budget ("Budget")
   8. responsibilities ("Responsibilities")
   9. dependencies ("Dependencies")
   10. acceptance_criteria ("Acceptance Criteria")
   For any unknown/missing field, include an item with text "To be confirmed" and status "To be confirmed".

Required JSON shape:
{
  "summary": "string",
  "findings": [
    {
      "title": "string",
      "category": "Objectives|Deliverables|Features|Technical|Timeline|Budget|Responsibilities|Dependencies|Acceptance Criteria",
      "explanation": "string",
      "source_quote": "verbatim substring or null",
      "classification": "CONFIRMED|UNCLEAR|MISSING|INFERRED",
      "clarification_question": "string",
      "confidence_estimate": 0.0
    }
  ],
  "ambiguities": [
    {
      "phrase": "string",
      "reason": "string",
      "suggested_clarification": "string"
    }
  ],
  "questions": [
    {
      "priority": "critical|important|optional",
      "category": "string",
      "question": "string",
      "rationale": "string"
    }
  ],
  "generated_brief": [
    {
      "id": "overview",
      "title": "Project Overview",
      "description": "string",
      "items": [{"id": "overview-1", "text": "string", "status": "To be confirmed|Confirmed|Unclear"}]
    }
  ]
}"""


def _extract_json_object(raw_text: str) -> dict[str, Any]:
    text = raw_text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("Model output did not contain a JSON object.")
    return json.loads(text[start : end + 1])


def _require_ai_config(settings: Settings) -> tuple[str, str, str]:
    provider = (settings.ai_provider or "").strip().lower()
    model = (settings.ai_model or "").strip()
    api_key = (settings.ai_api_key or "").strip()

    if not api_key or not provider or not model:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "AI analysis provider is not configured on the backend. "
                "Set AI_PROVIDER (openai | gemini | anthropic | openai_compatible), "
                "AI_MODEL, and AI_API_KEY in backend/.env."
            ),
        )
    return provider, model, api_key


async def _call_openai_compatible(
    *,
    base_url: str,
    api_key: str,
    model: str,
    brief_text: str,
) -> str:
    url = f"{base_url.rstrip('/')}/chat/completions"
    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await client.post(
            url,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "temperature": 0.1,
                "max_tokens": 4096,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": f"Original client brief:\n\n{brief_text}"},
                ],
            },
        )
    response.raise_for_status()
    data = response.json()
    return str(data["choices"][0]["message"]["content"])


async def _call_gemini(*, api_key: str, model: str, brief_text: str) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await client.post(
            url,
            params={"key": api_key},
            headers={"Content-Type": "application/json"},
            json={
                "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
                "contents": [
                    {"role": "user", "parts": [{"text": f"Original client brief:\n\n{brief_text}"}]}
                ],
                "generationConfig": {
                    "temperature": 0.1,
                    "responseMimeType": "application/json",
                },
            },
        )
    response.raise_for_status()
    data = response.json()
    return str(data["candidates"][0]["content"]["parts"][0]["text"])


async def _call_anthropic(*, api_key: str, model: str, brief_text: str) -> str:
    async with httpx.AsyncClient(timeout=45.0) as client:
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
                "temperature": 0.1,
                "system": SYSTEM_PROMPT,
                "messages": [
                    {"role": "user", "content": f"Original client brief:\n\n{brief_text}"}
                ],
            },
        )
    response.raise_for_status()
    data = response.json()
    return str(data["content"][0]["text"])


async def analyze_brief_with_llm(
    brief_text: str,
    settings: Settings,
) -> tuple[str, str, StructuredAnalysisPayload]:
    """Run real LLM analysis and validate structured Pydantic output."""
    provider, model, api_key = _require_ai_config(settings)

    try:
        if provider == "openai":
            raw = await _call_openai_compatible(
                base_url=settings.ai_base_url or "https://api.openai.com/v1",
                api_key=api_key,
                model=model,
                brief_text=brief_text,
            )
        elif provider == "openai_compatible":
            if not settings.ai_base_url:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="AI_BASE_URL is required when AI_PROVIDER=openai_compatible.",
                )
            raw = await _call_openai_compatible(
                base_url=settings.ai_base_url,
                api_key=api_key,
                model=model,
                brief_text=brief_text,
            )
        elif provider == "gemini":
            raw = await _call_gemini(api_key=api_key, model=model, brief_text=brief_text)
        elif provider == "anthropic":
            raw = await _call_anthropic(api_key=api_key, model=model, brief_text=brief_text)
        else:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    f"Unsupported AI_PROVIDER '{provider}'. "
                    "Use one of: openai, gemini, anthropic, openai_compatible."
                ),
            )
    except HTTPException:
        raise
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=f"AI provider '{provider}' timed out while analysing the brief.",
        ) from exc
    except httpx.HTTPStatusError as exc:
        code = exc.response.status_code
        if code == 429:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"AI provider '{provider}' rate limit exceeded. Please retry shortly.",
            ) from exc
        if code in (401, 403):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"AI provider '{provider}' rejected the configured API credentials (HTTP {code}).",
            ) from exc
        if code == 404:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Configured model '{model}' was not found on AI provider '{provider}' (HTTP 404).",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider '{provider}' returned HTTP {code}.",
        ) from exc
    except Exception as exc:
        safe_msg = str(exc).replace(api_key, "[REDACTED]") if api_key else str(exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider request failed: {safe_msg}",
        ) from exc

    try:
        parsed = _extract_json_object(raw)
        validated = StructuredAnalysisPayload.model_validate(parsed)
    except (ValueError, KeyError, json.JSONDecodeError, ValidationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider returned malformed structured output: {exc}",
        ) from exc

    # Grounding safeguard: drop fabricated source_quote values that are not in the original brief
    lower_source = brief_text.lower()
    for finding in validated.findings:
        if finding.source_quote and finding.source_quote.strip().lower() not in lower_source:
            finding.source_quote = None

    # Ensure all 10 required brief sections exist without inventing missing facts
    from app.schemas.analysis import GeneratedBriefItem, GeneratedBriefSection

    existing_by_id = {sec.id: sec for sec in validated.generated_brief}
    normalized_sections: list[GeneratedBriefSection] = []
    for sec_id, sec_title, sec_desc in REQUIRED_BRIEF_SECTIONS:
        if sec_id in existing_by_id and existing_by_id[sec_id].items:
            normalized_sections.append(existing_by_id[sec_id])
        else:
            normalized_sections.append(
                GeneratedBriefSection(
                    id=sec_id,
                    title=sec_title,
                    description=sec_desc,
                    items=[
                        GeneratedBriefItem(
                            id=f"{sec_id}-tbc",
                            text="To be confirmed",
                            status="To be confirmed",
                        )
                    ],
                )
            )
    validated.generated_brief = normalized_sections

    return provider, model, validated
