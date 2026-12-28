"""Authenticated Silent Assumption Detector API endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.schemas.assumptions import (
    AssumptionDecisionHistoryRecord,
    AssumptionDecisionUpdateRequest,
    AssumptionRecord,
    DetectAssumptionsRequest,
    DetectAssumptionsResponse,
)
from app.services.assumption_detector import detect_silent_assumptions
from app.services.supabase_rest import SupabaseRestClient

router = APIRouter()


async def _ensure_project(db: SupabaseRestClient, project_id: UUID) -> None:
    rows = await db.select("projects", {"id": f"eq.{project_id}", "select": "id", "limit": "1"})
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")


@router.post(
    "/projects/{project_id}/assumptions/detect",
    response_model=DetectAssumptionsResponse,
    summary="Detect hidden assumptions in a project brief via configured LLM",
)
async def run_assumption_detection(
    project_id: UUID,
    payload: DetectAssumptionsRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> DetectAssumptionsResponse:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)

    provider, model, items, duplicates_removed = await detect_silent_assumptions(
        payload.original_brief, settings
    )

    records: list[AssumptionRecord] = []
    persisted = True
    persistence_note: str | None = None

    try:
        for item in items:
            saved = await db.insert(
                "silent_assumptions",
                {
                    "project_id": str(project_id),
                    "owner_id": user.id,
                    "title": item.title,
                    "category": item.category,
                    "explanation": item.explanation,
                    "source_phrase": item.source_phrase,
                    "why_assumed": item.why_assumed,
                    "basis": item.basis,
                    "consequences_if_wrong": item.consequences_if_wrong,
                    "priority": item.priority,
                    "clarification_question": item.clarification_question,
                    "status": "unresolved",
                    "comment": "",
                    "provider": provider,
                    "model": model,
                },
            )
            records.append(AssumptionRecord(**saved))

        await db.insert(
            "project_history",
            {
                "project_id": str(project_id),
                "owner_id": user.id,
                "event_type": "decision",
                "title": f"Silent assumptions detected ({len(records)})",
                "summary": f"Provider {provider}/{model} uncovered {len(records)} unique assumptions ({duplicates_removed} duplicates removed).",
                "metadata": {"count": len(records), "duplicates_removed": duplicates_removed},
            },
        )
    except HTTPException as exc:
        persisted = False
        persistence_note = (
            f"Assumptions detected but could not be stored ({exc.detail}). "
            "Apply supabase/migrations/0004_silent_assumptions.sql to enable persistence."
        )
        records = [
            AssumptionRecord(
                project_id=project_id,
                provider=provider,
                model=model,
                **item.model_dump(),
            )
            for item in items
        ]

    return DetectAssumptionsResponse(
        provider=provider,
        model=model,
        duplicates_removed=duplicates_removed,
        persisted=persisted,
        persistence_note=persistence_note,
        assumptions=records,
    )


@router.get(
    "/projects/{project_id}/assumptions",
    response_model=list[AssumptionRecord],
    summary="List silent assumptions for a project",
)
async def list_assumptions(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[AssumptionRecord]:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)
    try:
        rows = await db.select(
            "silent_assumptions",
            {"project_id": f"eq.{project_id}", "select": "*", "order": "created_at.desc"},
        )
    except HTTPException:
        return []
    return [AssumptionRecord(**row) for row in rows]


@router.patch(
    "/projects/{project_id}/assumptions/{assumption_id}",
    response_model=AssumptionRecord,
    summary="Record explicit human decision on an assumption",
)
async def update_assumption_decision(
    project_id: UUID,
    assumption_id: UUID,
    payload: AssumptionDecisionUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> AssumptionRecord:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)

    existing = await db.select(
        "silent_assumptions",
        {"id": f"eq.{assumption_id}", "project_id": f"eq.{project_id}", "select": "*", "limit": "1"},
    )
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assumption not found.")

    previous_status = existing[0]["status"]
    updated_rows = await db.update(
        "silent_assumptions",
        {"id": f"eq.{assumption_id}"},
        {"status": payload.status, "comment": payload.comment.strip()},
    )
    updated = updated_rows[0]

    await db.insert(
        "assumption_decision_history",
        {
            "assumption_id": str(assumption_id),
            "project_id": str(project_id),
            "owner_id": user.id,
            "previous_status": previous_status,
            "new_status": payload.status,
            "comment": payload.comment.strip(),
        },
    )

    await db.insert(
        "project_history",
        {
            "project_id": str(project_id),
            "owner_id": user.id,
            "event_type": "approval" if payload.status == "accepted" else "decision",
            "title": f"Assumption marked {payload.status.replace('_', ' ')}",
            "summary": payload.comment.strip() or updated["title"],
            "metadata": {
                "assumption_id": str(assumption_id),
                "previous_status": previous_status,
                "new_status": payload.status,
            },
        },
    )

    return AssumptionRecord(**updated)


@router.get(
    "/projects/{project_id}/assumptions/{assumption_id}/history",
    response_model=list[AssumptionDecisionHistoryRecord],
    summary="Get immutable decision history for a single assumption",
)
async def get_assumption_history(
    project_id: UUID,
    assumption_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[AssumptionDecisionHistoryRecord]:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)
    rows = await db.select(
        "assumption_decision_history",
        {"assumption_id": f"eq.{assumption_id}", "project_id": f"eq.{project_id}", "select": "*", "order": "created_at.desc"},
    )
    return [AssumptionDecisionHistoryRecord(**r) for r in rows]
