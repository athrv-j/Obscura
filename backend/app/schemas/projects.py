"""Pydantic schemas for authenticated project, brief, decision, and history APIs."""

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field

ProjectStatus = Literal["draft", "in_review", "aligned", "archived"]
DecisionType = Literal["decision", "approval", "scope_change"]
DecisionStatus = Literal["open", "approved", "rejected"]
HistoryEventType = Literal[
    "project_created", "brief_saved", "decision", "approval", "scope_change"
]


class ProfileResponse(BaseModel):
    id: UUID
    email: str
    full_name: str = ""
    role: Literal["freelancer", "client"] = "freelancer"
    created_at: datetime | None = None
    updated_at: datetime | None = None


class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=180)
    original_request: str = Field(default="", max_length=50000)
    source_file_name: str | None = Field(default=None, max_length=255)


class ProjectUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=180)
    original_request: str | None = Field(default=None, max_length=50000)
    status: ProjectStatus | None = None


class ProjectResponse(BaseModel):
    id: UUID
    owner_id: UUID
    name: str
    original_request: str
    source_file_name: str | None = None
    status: ProjectStatus
    created_at: datetime
    updated_at: datetime


class BriefSaveRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=180)
    sections: list[dict[str, Any]] = Field(default_factory=list)
    change_note: str = Field(default="", max_length=500)


class BriefResponse(BaseModel):
    id: UUID
    project_id: UUID
    owner_id: UUID
    title: str
    sections: list[dict[str, Any]]
    current_version: int
    created_at: datetime
    updated_at: datetime


class BriefVersionResponse(BaseModel):
    id: UUID
    brief_id: UUID
    project_id: UUID
    version_number: int
    title: str
    sections: list[dict[str, Any]]
    change_note: str
    created_at: datetime


class DecisionCreateRequest(BaseModel):
    decision_type: DecisionType
    title: str = Field(..., min_length=2, max_length=200)
    summary: str = Field(default="", max_length=4000)
    status: DecisionStatus = "open"


class DecisionResponse(BaseModel):
    id: UUID
    project_id: UUID
    decision_type: DecisionType
    title: str
    summary: str
    status: DecisionStatus
    created_at: datetime
    updated_at: datetime


class HistoryEventResponse(BaseModel):
    id: UUID
    project_id: UUID
    event_type: HistoryEventType
    title: str
    summary: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
