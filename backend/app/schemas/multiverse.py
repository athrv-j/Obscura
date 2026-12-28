"""Pydantic schemas for Phase 4 Expectation Multiverse."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

ComplexityLevel = Literal["Low", "Medium", "High"]
AssumptionDecisionStatus = Literal["pending", "accepted", "rejected", "needs_clarification"]


class MultiverseInterpretation(BaseModel):
    id: str = Field(..., min_length=1, max_length=64)
    label: str = Field(..., min_length=1, max_length=16)
    title: str = Field(..., min_length=2, max_length=200)
    explanation: str = Field(..., min_length=4, max_length=2000)
    source_phrases: list[str] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)
    deliverables: list[str] = Field(default_factory=list)
    features_included: list[str] = Field(default_factory=list)
    features_excluded: list[str] = Field(default_factory=list)
    dependencies: list[str] = Field(default_factory=list)
    responsibilities: str = Field(default="To be confirmed", max_length=1000)
    complexity: ComplexityLevel = "Medium"
    unresolved_questions: list[str] = Field(default_factory=list)
    risk_if_wrong: str = Field(..., min_length=4, max_length=1500)


class MultiversePayload(BaseModel):
    comparison_summary: str = Field(..., min_length=4, max_length=2000)
    key_differences: list[str] = Field(default_factory=list)
    interpretations: list[MultiverseInterpretation] = Field(..., min_length=2, max_length=4)


class MultiverseGenerateRequest(BaseModel):
    original_brief: str = Field(..., min_length=15, max_length=50000)


class MultiverseSelectRequest(BaseModel):
    interpretation_id: str = Field(..., min_length=1, max_length=64)
    note: str = Field(default="", max_length=500)


class AssumptionDecisionRequest(BaseModel):
    interpretation_id: str = Field(..., min_length=1, max_length=64)
    assumption_text: str = Field(..., min_length=2, max_length=1000)
    status: AssumptionDecisionStatus
    comment: str = Field(default="", max_length=1000)


class AssumptionDecisionRecord(BaseModel):
    id: UUID | None = None
    run_id: UUID | None = None
    interpretation_id: str
    assumption_text: str
    status: AssumptionDecisionStatus
    comment: str = ""
    updated_at: datetime | None = None


class MultiverseRunRecord(BaseModel):
    id: UUID | None = None
    project_id: UUID
    source_brief: str
    provider: str
    model: str
    comparison_summary: str
    key_differences: list[str] = Field(default_factory=list)
    interpretations: list[MultiverseInterpretation]
    selected_interpretation_id: str | None = None
    assumption_decisions: list[AssumptionDecisionRecord] = Field(default_factory=list)
    created_at: datetime | None = None
    persisted: bool = True
    persistence_note: str | None = None
