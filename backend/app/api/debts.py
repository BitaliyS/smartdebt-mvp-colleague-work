"""Debts API: list, detail, payments, CHOE. (Sync: see sync.py — POST /sync/debts.)"""
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user, require_roles
from app.core.database import get_db
from app.core.roles import ACCOUNTANT, ADMIN, LAWYER
from app.core.config import settings
from app.models import Debt, FinCalculation, LegalWorkflow, Payment, User, Contragent
from app.models.audit_log import AuditLog
from app.schemas.debt import (
    ChoeCalculateRequest,
    ChoeResponse,
    DebtDetailResponse,
    DebtHistoryItem,
    DebtListResponse,
    PaymentCreate,
    PaymentResponse,
)
from app.services.audit import log_action
from app.services.choe import calculate_choe

router = APIRouter(prefix="/debts", tags=["debts"])


@router.get("", response_model=list[DebtListResponse])
async def list_debts(
    stage: str | None = Query(None, description="Filter by workflow stage"),
    is_active: bool | None = Query(None),
    manager_id: int | None = Query(None, description="Filter by manager"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List debts with contragent name and current workflow stage."""
    q = select(Debt).options(
        selectinload(Debt.contragent),
        selectinload(Debt.legal_workflows),
        selectinload(Debt.manager),
    )
    if is_active is not None:
        q = q.where(Debt.is_active == is_active)
    if manager_id is not None:
        q = q.where(Debt.manager_id == manager_id)
    r = await db.execute(q.order_by(Debt.id.desc()))
    debts = r.scalars().unique().all()
    out = []
    for d in debts:
        wf = max(d.legal_workflows, key=lambda x: x.id) if d.legal_workflows else None
        if stage is not None and (not wf or wf.stage_name != stage):
            continue
        out.append(
            DebtListResponse(
                id=d.id,
                contract_number=d.contract_number,
                balance=d.balance,
                due_date=d.due_date,
                is_active=d.is_active,
                contragent_name=d.contragent.name,
                contragent_inn=d.contragent.inn,
                stage_name=wf.stage_name if wf else None,
                lawyer_id=wf.lawyer_id if wf else None,
                manager_id=d.manager_id,
                manager_name=d.manager.full_name if d.manager else None,
            )
        )
    return out


@router.get("/{debt_id}", response_model=DebtDetailResponse)
async def get_debt(
    debt_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get single debt with contragent and current workflow."""
    r = await db.execute(
        select(Debt).where(Debt.id == debt_id).options(selectinload(Debt.contragent), selectinload(Debt.legal_workflows))
    )
    debt = r.scalar_one_or_none()
    if not debt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Debt not found")
    wf = max(debt.legal_workflows, key=lambda x: x.id) if debt.legal_workflows else None
    return DebtDetailResponse(
        id=debt.id,
        contract_number=debt.contract_number,
        contract_date=debt.contract_date,
        amount_base=debt.amount_base,
        amount_penalty=debt.amount_penalty,
        balance=debt.balance,
        due_date=debt.due_date,
        is_active=debt.is_active,
        contragent_name=debt.contragent.name,
        contragent_inn=debt.contragent.inn,
        contragent_kpp=debt.contragent.kpp,
        contragent_address=debt.contragent.legal_address,
        contragent_status_egrul=debt.contragent.status_egrul,
        stage_name=wf.stage_name if wf else None,
        workflow_status=wf.status if wf else None,
        lawyer_id=wf.lawyer_id if wf else None,
    )


@router.post("/{debt_id}/payments", response_model=PaymentResponse)
async def add_payment(
    debt_id: int,
    body: PaymentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN, ACCOUNTANT)),
):
    """Add payment and recalculate debt balance."""
    r = await db.execute(select(Debt).where(Debt.id == debt_id))
    debt = r.scalar_one_or_none()
    if not debt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Debt not found")
    if not debt.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Debt is not active")
    debt.balance = debt.balance - body.amount
    if debt.balance < 0:
        debt.balance = Decimal("0")
    payment = Payment(
        debt_id=debt_id,
        amount=body.amount,
        payment_date=body.payment_date,
        author_id=current_user.id,
    )
    db.add(payment)
    await db.flush()
    await log_action(
        db,
        user_id=current_user.id,
        action="payment_added",
        entity_type="payment",
        entity_id=payment.id,
        details_json={"debt_id": debt_id, "amount": str(body.amount)},
    )
    return PaymentResponse(
        id=payment.id,
        debt_id=payment.debt_id,
        amount=payment.amount,
        payment_date=payment.payment_date,
        author_id=payment.author_id,
    )


@router.post("/{debt_id}/choe", response_model=ChoeResponse)
async def calculate_debt_choe(
  debt_id: int,
  body: ChoeCalculateRequest,
  db: AsyncSession = Depends(get_db),
  current_user: User = Depends(require_roles(LAWYER)),
):
    """Calculate CHOE and persist to fin_calculations."""
    r = await db.execute(select(Debt).where(Debt.id == debt_id))
    debt = r.scalar_one_or_none()
    if not debt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Debt not found")
    lawyer_rate = body.lawyer_rate if body.lawyer_rate is not None else Decimal(str(settings.lawyer_rate_per_hour))
    choe_value, recommended_action = calculate_choe(
        debt.balance,
        body.p_coefficient,
        body.duty_cost,
        body.lawyer_hours,
        lawyer_rate,
    )
    rec = FinCalculation(
        debt_id=debt_id,
        p_coefficient=body.p_coefficient,
        duty_cost=body.duty_cost,
        lawyer_hours=body.lawyer_hours,
        choe_value=choe_value,
        recommended_action=recommended_action,
    )
    db.add(rec)
    await db.flush()
    await log_action(
        db,
        user_id=current_user.id,
        action="choe_calculated",
        entity_type="fin_calculation",
        entity_id=rec.id,
        details_json={"debt_id": debt_id, "choe_value": str(choe_value), "action": recommended_action},
    )
    return ChoeResponse(choe_value=choe_value, recommended_action=recommended_action, fin_calculation_id=rec.id)


@router.get("/{debt_id}/history", response_model=list[DebtHistoryItem])
async def get_debt_history(
    debt_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return chronological audit log entries related to this debt."""
    r = await db.execute(select(Debt).where(Debt.id == debt_id))
    if not r.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Debt not found")

    q = (
        select(AuditLog)
        .options(selectinload(AuditLog.user))
        .where(AuditLog.details_json["debt_id"].astext == str(debt_id))
        .order_by(AuditLog.timestamp.desc())
        .limit(200)
    )
    result = await db.execute(q)
    logs = result.scalars().all()

    return [
        DebtHistoryItem(
            id=log.id,
            action=log.action,
            author_name=log.user.full_name if log.user else None,
            timestamp=log.timestamp,
            details_json=log.details_json,
        )
        for log in logs
    ]
