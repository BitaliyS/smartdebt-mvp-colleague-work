"""Deadlines & notifications: list upcoming SID/workflow deadlines. Mock SMTP (log only)."""
from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Deadline, Debt, User

router = APIRouter(prefix="/deadlines", tags=["deadlines"])


@router.get("/upcoming")
async def list_upcoming_deadlines(
    days_ahead: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List deadlines (SID, hearings, etc.) within the next days_ahead days."""
    threshold = date.today() + timedelta(days=days_ahead)
    r = await db.execute(
        select(Deadline, Debt)
        .join(Debt, Deadline.debt_id == Debt.id)
        .where(Deadline.due_date <= threshold, Deadline.due_date >= date.today(), Deadline.status == "pending")
        .order_by(Deadline.due_date)
        .limit(50)
    )
    rows = r.all()
    return [
        {
            "id": d.id,
            "debt_id": d.debt_id,
            "deadline_type": d.deadline_type,
            "due_date": str(d.due_date),
            "status": d.status,
            "contract_number": debt.contract_number,
        }
        for d, debt in rows
    ]


@router.post("/mock-notify")
async def mock_send_notification(
    db: AsyncSession = Depends(get_db),
  current_user: User = Depends(get_current_user),
):
    """Mock: 'send' notification (log only, no real SMTP)."""
    # In production would send email; here we just acknowledge
    return {"sent": False, "message": "Mock: notification logged (SMTP disabled)"}
