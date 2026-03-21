"""Debt model: links to contragent, amounts, due date."""
from datetime import date
from decimal import Decimal

from sqlalchemy import Boolean, Date, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base


class Debt(Base):
    __tablename__ = "debts"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    contragent_id: Mapped[int] = mapped_column(ForeignKey("contragents.id", ondelete="RESTRICT"), nullable=False)
    contract_number: Mapped[str] = mapped_column(String(64), nullable=False)
    contract_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    amount_base: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False, default=0)
    amount_penalty: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False, default=0)
    balance: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False, default=0)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    manager_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    contragent: Mapped["Contragent"] = relationship("Contragent", back_populates="debts")
    manager: Mapped["User"] = relationship("User", foreign_keys=[manager_id])
    payments: Mapped[list["Payment"]] = relationship("Payment", back_populates="debt", cascade="all, delete-orphan")
    legal_workflows: Mapped[list["LegalWorkflow"]] = relationship(
        "LegalWorkflow", back_populates="debt", cascade="all, delete-orphan"
    )
    fin_calculations: Mapped[list["FinCalculation"]] = relationship(
        "FinCalculation", back_populates="debt", cascade="all, delete-orphan"
    )
    documents: Mapped[list["Document"]] = relationship("Document", back_populates="debt", cascade="all, delete-orphan")
    deadlines: Mapped[list["Deadline"]] = relationship("Deadline", back_populates="debt", cascade="all, delete-orphan")
