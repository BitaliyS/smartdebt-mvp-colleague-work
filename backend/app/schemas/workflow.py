"""Workflow (Kanban) schemas."""
from pydantic import BaseModel, Field


class WorkflowStageMoveRequest(BaseModel):
    new_stage_name: str = Field(..., description="new | overdue | claim | court | execution | completed")
    comment: str = Field(..., min_length=1, description="Обязателен при смене этапа")
    lawyer_id: int | None = Field(None, description="ID назначаемого юриста (опционально)")


class WorkflowSuspendRequest(BaseModel):
    comment: str = Field("", description="Причина остановки")


class AssignLawyerRequest(BaseModel):
    lawyer_id: int | None = Field(None, description="ID юриста или null для снятия")