"""Authenticated Expectation Multiverse API endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.schemas.multiverse import (
    AssumptionDecisionRecord,
    AssumptionDecisionRequest,
    MultiverseGenerateRequest,
    MultiverseRunRecord,
    MultiverseSelectRequest,
)
from app.services.multiverse_engine import generate_multiverse_interpretations
from app.services.supabase_rest import SupabaseRestClient

router = APIRouter()


async def _ensure_project(db: SupabaseRestClient, project_id: UUID) -> None:
    rows = await db.select("projects", {"id": f"eq.{project_id}", "select": "id", "limit": "1"})
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")


@router.post(
    "/projects/{project_id}/multiverse",
    response_model=MultiverseRunRecord,
    summary="Generate 2–4 distinct hypothetical interpretations of a project brief",
)
async def generate_multiverse(
    project_id: UUID,
    payload: MultiverseGenerateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> MultiverseRunRecord:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)

    provider, model, result = await generate_multiverse_interpretations(
        payload.original_brief, settings
    )

    persisted = True
    persistence_note: str | None = None
    run_id: UUID | None = None
    created_at = None

    try:
        saved = await db.insert(
            "multiverse_runs",
            {
                "project_id": str(project_id),
                "owner_id": user.id,
                "source_brief": payload.original_brief.strip(),
                "provider": provider,
                "model": model,
                "comparison_summary": result.comparison_summary,
                "key_differences": result.key_differences,
                "interpretations": [i.model_dump() for i in result.interpretations],
            },
        )
        run_id = UUID(saved["id"]) if saved.get("id") else None
        created_at = saved.get("created_at")

        await db.insert(
            "project_history",
            {
                "project_id": str(project_id),
                "owner_id": user.id,
                "event_type": "decision",
                "title": f"Expectation Multiverse generated ({len(result.interpretations)} paths)",
                "summary": result.comparison_summary,
                "metadata": {"run_id": str(run_id) if run_id else None, "provider": provider, "model": model},
            },
        )
    except HTTPException as exc:
        persisted = False
        persistence_note = (
            f"Interpretations generated but not persisted ({exc.detail}). "
            "Apply supabase/migrations/0003_expectation_multiverse.sql to enable persistence."
        )

    return MultiverseRunRecord(
        id=run_id,
        project_id=project_id,
        source_brief=payload.original_brief.strip(),
        provider=provider,
        model=model,
        comparison_summary=result.comparison_summary,
        key_differences=result.key_differences,
        interpretations=result.interpretations,
        selected_interpretation_id=None,
        assumption_decisions=[],
        created_at=created_at,
        persisted=persisted,
        persistence_note=persistence_note,
    )


@router.get(
    "/projects/{project_id}/multiverse",
    response_model=list[MultiverseRunRecord],
    summary="List saved Expectation Multiverse runs for a project",
)
async def list_multiverse_runs(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[MultiverseRunRecord]:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)

    try:
        runs = await db.select(
            "multiverse_runs",
            {"project_id": f"eq.{project_id}", "select": "*", "order": "created_at.desc"},
        )
    except HTTPException:
        return []

    records: list[MultiverseRunRecord] = []
    for run in runs:
        try:
            decisions_raw = await db.select(
                "multiverse_assumption_decisions",
                {"run_id": f"eq.{run['id']}", "select": "*"},
            )
            decisions = [AssumptionDecisionRecord(**d) for d in decisions_raw]
        except HTTPException:
            decisions = []
        records.append(MultiverseRunRecord(**run, assumption_decisions=decisions, persisted=True))
    return records


@router.patch(
    "/projects/{project_id}/multiverse/{run_id}/select",
    response_model=MultiverseRunRecord,
    summary="Record user's preferred interpretation (does NOT auto-approve assumptions)",
)
async def select_interpretation(
    project_id: UUID,
    run_id: UUID,
    payload: MultiverseSelectRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> MultiverseRunRecord:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)

    updated = await db.update(
        "multiverse_runs",
        {"id": f"eq.{run_id}", "project_id": f"eq.{project_id}"},
        {"selected_interpretation_id": payload.interpretation_id},
    )
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Multiverse run not found.")

    await db.insert(
        "project_history",
        {
            "project_id": str(project_id),
            "owner_id": user.id,
            "event_type": "decision",
            "title": f"Preferred interpretation selected: {payload.interpretation_id}",
            "summary": payload.note.strip() or "Individual assumptions still require explicit human review.",
            "metadata": {"run_id": str(run_id), "interpretation_id": payload.interpretation_id},
        },
    )

    decisions_raw = await db.select(
        "multiverse_assumption_decisions",
        {"run_id": f"eq.{run_id}", "select": "*"},
    )
    return MultiverseRunRecord(
        **updated[0],
        assumption_decisions=[AssumptionDecisionRecord(**d) for d in decisions_raw],
        persisted=True,
    )


@router.put(
    "/projects/{project_id}/multiverse/{run_id}/assumptions",
    response_model=AssumptionDecisionRecord,
    summary="Record human decision on a single assumption",
)
async def decide_assumption(
    project_id: UUID,
    run_id: UUID,
    payload: AssumptionDecisionRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> AssumptionDecisionRecord:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)

    existing = await db.select(
        "multiverse_assumption_decisions",
        {
            "run_id": f"eq.{run_id}",
            "interpretation_id": f"eq.{payload.interpretation_id}",
            "assumption_text": f"eq.{payload.assumption_text}",
            "select": "*",
            "limit": "1",
        },
    )

    if existing:
        rows = await db.update(
            "multiverse_assumption_decisions",
            {"id": f"eq.{existing[0]['id']}"},
            {"status": payload.status, "comment": payload.comment.strip()},
        )
        saved = rows[0]
    else:
        saved = await db.insert(
            "multiverse_assumption_decisions",
            {
                "run_id": str(run_id),
                "project_id": str(project_id),
                "owner_id": user.id,
                "interpretation_id": payload.interpretation_id,
                "assumption_text": payload.assumption_text,
                "status": payload.status,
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
            "summary": payload.comment.strip() or payload.assumption_text,
            "metadata": {"run_id": str(run_id), "interpretation_id": payload.interpretation_id, "status": payload.status},
        },
    )

    return AssumptionDecisionRecord(**saved)
