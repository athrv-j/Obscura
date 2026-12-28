"""Authenticated, RLS-enforced endpoints for OBSCURA projects, briefs, decisions, and history."""

from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.schemas.projects import (
    BriefResponse,
    BriefSaveRequest,
    BriefVersionResponse,
    DecisionCreateRequest,
    DecisionResponse,
    HistoryEventResponse,
    ProfileResponse,
    ProjectCreateRequest,
    ProjectResponse,
    ProjectUpdateRequest,
)
from app.services.supabase_rest import SupabaseRestClient

router = APIRouter()


def _client(settings: Settings, user: AuthenticatedUser) -> SupabaseRestClient:
    return SupabaseRestClient(settings, user)


async def _ensure_project_exists(db: SupabaseRestClient, project_id: UUID) -> dict[str, Any]:
    rows = await db.select(
        "projects",
        {"id": f"eq.{project_id}", "select": "*", "limit": "1"},
    )
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    return rows[0]


@router.get("/me", response_model=ProfileResponse, summary="Get authenticated user profile")
async def get_me(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProfileResponse:
    db = _client(settings, user)
    rows = await db.select("profiles", {"id": f"eq.{user.id}", "select": "*", "limit": "1"})
    if rows:
        return ProfileResponse(**rows[0])
    # Return minimal identity from verified JWT if profile trigger row is pending
    return ProfileResponse(id=UUID(user.id), email=user.email)


@router.get("/projects", response_model=list[ProjectResponse], summary="List caller's projects")
async def list_projects(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[ProjectResponse]:
    db = _client(settings, user)
    rows = await db.select(
        "projects",
        {"select": "*", "order": "updated_at.desc"},
    )
    return [ProjectResponse(**row) for row in rows]


@router.post(
    "/projects",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new project for the authenticated user",
)
async def create_project(
    payload: ProjectCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProjectResponse:
    db = _client(settings, user)
    # owner_id comes strictly from the verified JWT — never from client payload
    project = await db.insert(
        "projects",
        {
            "owner_id": user.id,
            "name": payload.name.strip(),
            "original_request": payload.original_request.strip(),
            "source_file_name": payload.source_file_name,
            "status": "draft",
        },
    )

    # Seed initial empty structured brief & audit event
    await db.insert(
        "project_briefs",
        {
            "project_id": project["id"],
            "owner_id": user.id,
            "title": payload.name.strip(),
            "sections": [],
            "current_version": 1,
        },
    )
    await db.insert(
        "project_history",
        {
            "project_id": project["id"],
            "owner_id": user.id,
            "event_type": "project_created",
            "title": f"Project created: {payload.name.strip()}",
            "summary": "Initial intake recorded in OBSCURA.",
            "metadata": {"source_file_name": payload.source_file_name},
        },
    )

    return ProjectResponse(**project)


@router.get("/projects/{project_id}", response_model=ProjectResponse, summary="Get a project by ID")
async def get_project(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProjectResponse:
    db = _client(settings, user)
    row = await _ensure_project_exists(db, project_id)
    return ProjectResponse(**row)


@router.patch("/projects/{project_id}", response_model=ProjectResponse, summary="Update a project")
async def update_project(
    project_id: UUID,
    payload: ProjectUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProjectResponse:
    db = _client(settings, user)
    patch = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    if not patch:
        row = await _ensure_project_exists(db, project_id)
        return ProjectResponse(**row)

    updated = await db.update("projects", {"id": f"eq.{project_id}"}, patch)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return ProjectResponse(**updated[0])


@router.delete(
    "/projects/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a project",
)
async def delete_project(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> None:
    db = _client(settings, user)
    await _ensure_project_exists(db, project_id)
    await db.delete("projects", {"id": f"eq.{project_id}"})


@router.get(
    "/projects/{project_id}/brief",
    response_model=BriefResponse | None,
    summary="Get the structured brief for a project",
)
async def get_project_brief(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> BriefResponse | None:
    db = _client(settings, user)
    await _ensure_project_exists(db, project_id)
    rows = await db.select(
        "project_briefs",
        {"project_id": f"eq.{project_id}", "select": "*", "limit": "1"},
    )
    return BriefResponse(**rows[0]) if rows else None


@router.put(
    "/projects/{project_id}/brief",
    response_model=BriefResponse,
    summary="Save brief and record an immutable version snapshot",
)
async def save_project_brief(
    project_id: UUID,
    payload: BriefSaveRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> BriefResponse:
    db = _client(settings, user)
    await _ensure_project_exists(db, project_id)

    existing = await db.select(
        "project_briefs",
        {"project_id": f"eq.{project_id}", "select": "*", "limit": "1"},
    )

    if existing:
        current = existing[0]
        next_version = int(current["current_version"]) + 1
        updated_rows = await db.update(
            "project_briefs",
            {"id": f"eq.{current['id']}"},
            {
                "title": payload.title.strip(),
                "sections": payload.sections,
                "current_version": next_version,
            },
        )
        brief = updated_rows[0]
    else:
        next_version = 1
        brief = await db.insert(
            "project_briefs",
            {
                "project_id": str(project_id),
                "owner_id": user.id,
                "title": payload.title.strip(),
                "sections": payload.sections,
                "current_version": next_version,
            },
        )

    await db.insert(
        "brief_versions",
        {
            "brief_id": brief["id"],
            "project_id": str(project_id),
            "owner_id": user.id,
            "version_number": next_version,
            "title": payload.title.strip(),
            "sections": payload.sections,
            "change_note": payload.change_note.strip(),
        },
    )

    await db.insert(
        "project_history",
        {
            "project_id": str(project_id),
            "owner_id": user.id,
            "event_type": "brief_saved",
            "title": f"Brief saved (v{next_version})",
            "summary": payload.change_note.strip() or f"Saved brief '{payload.title.strip()}'.",
            "metadata": {"version_number": next_version},
        },
    )

    return BriefResponse(**brief)


@router.get(
    "/projects/{project_id}/brief/versions",
    response_model=list[BriefVersionResponse],
    summary="List immutable brief versions for a project",
)
async def list_brief_versions(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[BriefVersionResponse]:
    db = _client(settings, user)
    await _ensure_project_exists(db, project_id)
    rows = await db.select(
        "brief_versions",
        {"project_id": f"eq.{project_id}", "select": "*", "order": "version_number.desc"},
    )
    return [BriefVersionResponse(**row) for row in rows]


@router.get(
    "/projects/{project_id}/decisions",
    response_model=list[DecisionResponse],
    summary="List decisions for a project",
)
async def list_decisions(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[DecisionResponse]:
    db = _client(settings, user)
    await _ensure_project_exists(db, project_id)
    rows = await db.select(
        "decisions",
        {"project_id": f"eq.{project_id}", "select": "*", "order": "created_at.desc"},
    )
    return [DecisionResponse(**row) for row in rows]


@router.post(
    "/projects/{project_id}/decisions",
    response_model=DecisionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record a decision, approval, or scope change",
)
async def create_decision(
    project_id: UUID,
    payload: DecisionCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> DecisionResponse:
    db = _client(settings, user)
    await _ensure_project_exists(db, project_id)

    decision = await db.insert(
        "decisions",
        {
            "project_id": str(project_id),
            "owner_id": user.id,
            "decision_type": payload.decision_type,
            "title": payload.title.strip(),
            "summary": payload.summary.strip(),
            "status": payload.status,
        },
    )

    await db.insert(
        "project_history",
        {
            "project_id": str(project_id),
            "owner_id": user.id,
            "event_type": payload.decision_type,
            "title": payload.title.strip(),
            "summary": payload.summary.strip(),
            "metadata": {"decision_id": decision["id"], "status": payload.status},
        },
    )

    return DecisionResponse(**decision)


@router.get(
    "/projects/{project_id}/history",
    response_model=list[HistoryEventResponse],
    summary="List chronological history events for a project",
)
async def list_project_history(
    project_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[HistoryEventResponse]:
    db = _client(settings, user)
    await _ensure_project_exists(db, project_id)
    rows = await db.select(
        "project_history",
        {"project_id": f"eq.{project_id}", "select": "*", "order": "created_at.desc"},
    )
    return [HistoryEventResponse(**row) for row in rows]
