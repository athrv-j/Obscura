"""Pydantic schemas for Phase 5 Silent Assumption Detector."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

AssumptionPriority = Literal["Critical", "High", "Medium", "Low"]
AssumptionBasis = Literal["explicit", "inferred"]
AssumptionStatus = Literal["unresolved", "accepted", "rejected", "needs_clarification"]


class DetectedAssumptionItem(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=100)
    explanation: str = Field(..., min_length=4, max_length=2000)
    source_phrase: str | None = Field(default=None, max_length=1000)
    why_assumed: str = Field(..., min_length=4, max_length=1500)
    basis: AssumptionBasis
    consequences_if_wrong: str = Field(..., min_length=4, max_length=1500)
    priority: AssumptionPriority
    clarification_question: str = Field(..., min_length=4, max_length=1000)


class SilentAssumptionPayload(BaseModel):
    assumptions: list[DetectedAssumptionItem] = Field(..., min_length=1)


class DetectAssumptionsRequest(BaseModel):
    original_brief: str = Field(..., min_length=15, max_length=50000)


class AssumptionDecisionUpdateRequest(BaseModel):
    status: AssumptionStatus
    comment: str = Field(default="", max_length=1000)


class AssumptionDecisionHistoryRecord(BaseModel):
    id: UUID | None = None
    assumption_id: UUID
    previous_status: str
    new_status: AssumptionStatus
    comment: str = ""
    created_at: datetime | None = None


class AssumptionRecord(BaseModel):
    id: UUID | None = None
    project_id: UUID
    title: str
    category: str
    explanation: str
    source_phrase: str | None = None
    why_assumed: str
    basis: AssumptionBasis
    consequences_if_wrong: str
    priority: AssumptionPriority
    clarification_question: str
    status: AssumptionStatus = "unresolved"
    comment: str = ""
    provider: str
    model: str
    created_at: datetime | None = None
    updated_at: datetime | None = None


class DetectAssumptionsResponse(BaseModel):
    provider: str
    model: str
    duplicates_removed: int = 0
    persisted: bool = True
    persistence_note: str | None = None
    assumptions: list[AssumptionRecord]
