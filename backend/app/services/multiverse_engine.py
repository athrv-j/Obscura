"""Expectation Multiverse AI engine — reuses configured backend LLM provider.

Includes:
- Verbatim source_phrase grounding safeguard.
- Duplicate / near-identical interpretation detection via token Jaccard similarity.
- Honest HTTP errors (no fabricated fallback interpretations).
"""

import json
import re

from fastapi import HTTPException, status
import httpx
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.multiverse import MultiverseInterpretation, MultiversePayload
from app.services.ai_analyzer import _extract_json_object, _require_ai_config

MULTIVERSE_SYSTEM_PROMPT = """You are OBSCURA's Expectation Multiverse Engine.
Given a client's raw project brief, generate 3 materially different plausible HYPOTHETICAL interpretations (minimum 2, maximum 4) of the ambiguous requirements.

Strict rules:
1. All interpretations are HYPOTHETICAL possibilities — never confirmed facts.
2. NEVER invent client commitments, dollar prices, budgets, or calendar deadlines.
3. source_phrases MUST be verbatim substrings copied from the original brief.
4. Make each interpretation genuinely distinct in scope, deliverables, included vs excluded features, dependencies, and complexity (e.g., lean/basic vs standard/integrated vs advanced/custom).
5. Highlight the differences that matter most in key_differences.
6. Return ONLY valid JSON matching this exact shape:
{
  "comparison_summary": "string",
  "key_differences": ["string", "string"],
  "interpretations": [
    {
      "id": "interp-a",
      "label": "A",
      "title": "string",
      "explanation": "string",
      "source_phrases": ["verbatim substring from brief"],
      "assumptions": ["explicit assumption this interpretation relies on"],
      "deliverables": ["concrete deliverable"],
      "features_included": ["included feature"],
      "features_excluded": ["excluded feature"],
      "dependencies": ["dependency"],
      "responsibilities": "Client vs freelancer ownership note (or To be confirmed)",
      "complexity": "Low|Medium|High",
      "unresolved_questions": ["question needed to validate or reject this path"],
      "risk_if_wrong": "consequence if the wrong interpretation is chosen"
    }
  ]
}"""


def _tokenize(text: str) -> set[str]:
    return {t for t in re.findall(r"[a-z0-9]+", text.lower()) if len(t) > 2}


def _jaccard(a: set[str], b: set[str]) -> float:
    if not a and not b:
        return 1.0
    union = a | b
    return len(a & b) / len(union) if union else 0.0


def find_duplicate_pair(
    interpretations: list[MultiverseInterpretation],
    threshold: float = 0.78,
) -> tuple[str, str, float] | None:
    """Return the first pair of interpretations that are too similar, if any."""
    fingerprints = [
        _tokenize(
            " ".join(
                [
                    interp.title,
                    *interp.deliverables,
                    *interp.features_included,
                ]
            )
        )
        for interp in interpretations
    ]
    for i in range(len(interpretations)):
        for j in range(i + 1, len(interpretations)):
            sim = _jaccard(fingerprints[i], fingerprints[j])
            if sim >= threshold:
                return (interpretations[i].label, interpretations[j].label, round(sim, 2))
    return None


async def generate_multiverse_interpretations(
    brief_text: str,
    settings: Settings,
) -> tuple[str, str, MultiversePayload]:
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
            async with httpx.AsyncClient(timeout=55.0) as client:
                response = await client.post(
                    f"{base_url.rstrip('/')}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "temperature": 0.35,
                        "max_tokens": 4096,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": MULTIVERSE_SYSTEM_PROMPT},
                            {"role": "user", "content": f"Original client brief:\n\n{brief_text}"},
                        ],
                    },
                )
            response.raise_for_status()
            raw = str(response.json()["choices"][0]["message"]["content"])
        elif provider == "gemini":
            async with httpx.AsyncClient(timeout=55.0) as client:
                response = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                    params={"key": api_key},
                    headers={"Content-Type": "application/json"},
                    json={
                        "system_instruction": {"parts": [{"text": MULTIVERSE_SYSTEM_PROMPT}]},
                        "contents": [
                            {"role": "user", "parts": [{"text": f"Original client brief:\n\n{brief_text}"}]}
                        ],
                        "generationConfig": {"temperature": 0.35, "responseMimeType": "application/json"},
                    },
                )
            response.raise_for_status()
            raw = str(response.json()["candidates"][0]["content"]["parts"][0]["text"])
        elif provider == "anthropic":
            async with httpx.AsyncClient(timeout=55.0) as client:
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
                        "temperature": 0.35,
                        "system": MULTIVERSE_SYSTEM_PROMPT,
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
            detail=f"AI provider '{provider}' timed out generating interpretations.",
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
            detail=f"Multiverse generation failed: {safe_msg}",
        ) from exc

    try:
        parsed = _extract_json_object(raw)
        validated = MultiversePayload.model_validate(parsed)
    except (ValueError, KeyError, json.JSONDecodeError, ValidationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider returned malformed multiverse output: {exc}",
        ) from exc

    # Grounding safeguard: keep only verbatim substrings from the original brief
    lower_brief = brief_text.lower()
    for interp in validated.interpretations:
        interp.source_phrases = [
            phrase for phrase in interp.source_phrases if phrase.strip().lower() in lower_brief
        ]

    # Reject duplicate / nearly identical interpretations
    dup = find_duplicate_pair(validated.interpretations)
    if dup is not None:
        label_a, label_b, score = dup
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                f"Generated interpretations {label_a} and {label_b} were too similar "
                f"(similarity={score}). Please retry to obtain distinct interpretations."
            ),
        )

    return provider, model, validated
