"""Authenticated AI brief analysis endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.schemas.analysis import AnalyzeBriefRequest, BriefAnalysisRecord
from app.services.ai_analyzer import analyze_brief_with_llm
from app.services.supabase_rest import SupabaseRestClient

router = APIRouter()


async def _ensure_project(db: SupabaseRestClient, project_id: UUID) -> dict:
    rows = await db.select("projects", {"id": f"eq.{project_id}", "select": "*", "limit": "1"})
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return rows[0]


@router.post(
    "/projects/{project_id}/analyze",
    response_model=BriefAnalysisRecord,
    summary="Run real AI expectation analysis on a project brief",
)
async def analyze_project_brief(
    project_id: UUID,
    payload: AnalyzeBriefRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> BriefAnalysisRecord:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)

    provider, model, result = await analyze_brief_with_llm(payload.original_brief, settings)

    # Attempt to persist to public.brief_analyses (requires migration 0002_brief_analyses.sql)
    persisted = True
    persistence_note: str | None = None
    record_id: UUID | None = None
    created_at = None

    try:
        saved = await db.insert(
            "brief_analyses",
            {
                "project_id": str(project_id),
                "owner_id": user.id,
                "original_brief": payload.original_brief.strip(),
                "provider": provider,
                "model": model,
                "summary": result.summary,
                "findings": [f.model_dump() for f in result.findings],
                "ambiguities": [a.model_dump() for a in result.ambiguities],
                "questions": [q.model_dump() for q in result.questions],
                "generated_brief": [s.model_dump() for s in result.generated_brief],
            },
        )
        record_id = UUID(saved["id"]) if saved.get("id") else None
        created_at = saved.get("created_at")

        await db.insert(
            "project_history",
            {
                "project_id": str(project_id),
                "owner_id": user.id,
                "event_type": "decision",
                "title": f"Brief analysed ({provider}/{model})",
                "summary": result.summary,
                "metadata": {
                    "analysis_id": str(record_id) if record_id else None,
                    "finding_count": len(result.findings),
                    "question_count": len(result.questions),
                },
            },
        )
    except HTTPException as exc:
        persisted = False
        persistence_note = (
            f"Analysis completed but could not be stored in brief_analyses ({exc.detail}). "
            "Apply supabase/migrations/0002_brief_analyses.sql to enable persistence."
        )

    return BriefAnalysisRecord(
        id=record_id,
        project_id=project_id,
        original_brief=payload.original_brief.strip(),
        provider=provider,
        model=model,
        summary=result.summary,
        findings=result.findings,
        ambiguities=result.ambiguities,
        questions=result.questions,
        generated_brief=result.generated_brief,
        created_at=created_at,
        persisted=persisted,
        persistence_note=persistence_note,
    )


@router.get(
    "/projects/{project_id}/analyses",
    response_model=list[BriefAnalysisRecord],
    summary="List previous AI brief analyses for a project",
)
async def list_project_analyses(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[BriefAnalysisRecord]:
    db = SupabaseRestClient(settings, user)
    await _ensure_project(db, project_id)

    try:
        rows = await db.select(
            "brief_analyses",
            {"project_id": f"eq.{project_id}", "select": "*", "order": "created_at.desc"},
        )
    except HTTPException:
        return []

    return [BriefAnalysisRecord(**row, persisted=True) for row in rows]
