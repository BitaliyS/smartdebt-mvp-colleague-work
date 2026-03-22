"""Debt, payment, CHOE schemas."""
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class DebtListResponse(BaseModel):
    id: int
    contract_number: str
    balance: Decimal
    due_date: date | None
    is_active: bool
    contragent_name: str
    contragent_inn: str
    stage_name: str | None
    lawyer_id: int | None
    manager_id: int | None = None
    manager_name: str | None = None

    class Config:
        from_attributes = True


class DebtDetailResponse(BaseModel):
    id: int
    contract_number: str
    contract_date: date | None
    amount_base: Decimal
    amount_penalty: Decimal
    balance: Decimal
    due_date: date | None
    is_active: bool
    contragent_name: str
    contragent_inn: str
    contragent_kpp: str | None
    contragent_address: str | None
    contragent_status_egrul: str | None
    stage_name: str | None
    workflow_status: str | None
    lawyer_id: int | None

    class Config:
        from_attributes = True


class PaymentCreate(BaseModel):
    amount: Decimal = Field(..., gt=0)
    payment_date: date


class PaymentResponse(BaseModel):
    id: int
    debt_id: int
    amount: Decimal
    payment_date: date
    author_id: int | None

    class Config:
        from_attributes = True


class ChoeCalculateRequest(BaseModel):
    p_coefficient: Decimal = Field(..., ge=0, le=1, description="0.8 High, 0.5 Mid, 0.2 Low")
    duty_cost: Decimal = Field(..., ge=0)
    lawyer_hours: Decimal = Field(..., ge=0)
    lawyer_rate: Decimal | None = Field(None, ge=0)  # override config if set


class ChoeResponse(BaseModel):
    choe_value: Decimal
    recommended_action: str
    fin_calculation_id: int


class SyncDebtsRequest(BaseModel):
    """Mock 1C: list of debts to import (optional body; if empty, mock data is created)."""
    items: list[dict] | None = None


class DebtHistoryItem(BaseModel):
    id: int
    action: str
    author_name: str | None
    timestamp: datetime
    details_json: dict | None
