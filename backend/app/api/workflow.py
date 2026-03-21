"""Workflow (Kanban) API: move stage (with mandatory comment), suspend."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.core.database import get_db
from app.core.roles import ADMIN, LAWYER, LAWYER_HEAD, MANAGER
from app.core.workflow_stages import ALLOWED_STAGES
from app.models import Debt, LegalWorkflow, User
from app.schemas.workflow import WorkflowStageMoveRequest, WorkflowSuspendRequest
from app.services.audit import log_action

router = APIRouter(prefix="/workflow", tags=["workflow"])


async def _get_or_create_workflow(db: AsyncSession, debt_id: int, lawyer_id: int) -> LegalWorkflow:
    r = await db.execute(
        select(LegalWorkflow).where(LegalWorkflow.debt_id == debt_id).order_by(LegalWorkflow.id.desc()).limit(1)
    )
    wf = r.scalar_one_or_none()
    if wf:
        return wf
    wf = LegalWorkflow(
        debt_id=debt_id,
        stage_name="new",
        lawyer_id=lawyer_id,
        status="active",
    )
    db.add(wf)
    await db.flush()
    return wf


@router.patch("/{debt_id}/stage")
async def move_stage(
    debt_id: int,
    body: WorkflowStageMoveRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN, LAWYER, LAWYER_HEAD, MANAGER)),
):
    """Move debt to next Kanban stage. Comment mandatory."""
    if body.new_stage_name not in ALLOWED_STAGES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid stage. Allowed: {sorted(ALLOWED_STAGES)}",
        )
    r = await db.execute(select(Debt).where(Debt.id == debt_id))
    debt = r.scalar_one_or_none()
    if not debt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Debt not found")

    wf = await _get_or_create_workflow(db, debt_id, current_user.id)
    previous = wf.stage_name
    wf.stage_name = body.new_stage_name

    # None означает "не назначен", передаём явно включая null
    wf.lawyer_id = body.lawyer_id

    await log_action(
        db,
        user_id=current_user.id,
        action="workflow_stage_moved",
        entity_type="legal_workflow",
        entity_id=wf.id,
        details_json={
            "debt_id": debt_id,
            "from_stage": previous,
            "to_stage": body.new_stage_name,
            "comment": body.comment,
            "assigned_lawyer_id": wf.lawyer_id,
        },
    )
    return {
        "debt_id": debt_id,
        "stage": body.new_stage_name,
        "previous": previous,
        "lawyer_id": wf.lawyer_id,
    }


@router.patch("/{debt_id}/suspend")
async def suspend_workflow(
    debt_id: int,
    body: WorkflowSuspendRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN, LAWYER, LAWYER_HEAD)),
):
    """Stop debt processing (status=suspended)."""
    r = await db.execute(
        select(LegalWorkflow).where(LegalWorkflow.debt_id == debt_id).order_by(LegalWorkflow.id.desc()).limit(1)
    )
    wf = r.scalar_one_or_none()
    if not wf:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found for this debt")
    wf.status = "suspended"
    await log_action(
        db,
        user_id=current_user.id,
        action="workflow_suspended",
        entity_type="legal_workflow",
        entity_id=wf.id,
        details_json={"debt_id": debt_id, "comment": body.comment},
    )
    return {"debt_id": debt_id, "status": "suspended"}
