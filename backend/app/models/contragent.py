"""Contragent (counterparty) model."""
from sqlalchemy import Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base


class Contragent(Base):
    __tablename__ = "contragents"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    inn: Mapped[str] = mapped_column(String(12), unique=True, index=True, nullable=False)
    kpp: Mapped[str | None] = mapped_column(String(9), nullable=True)
    ogrn: Mapped[str | None] = mapped_column(String(15), nullable=True)
    name: Mapped[str] = mapped_column(String(512), nullable=False)
    legal_address: Mapped[str | None] = mapped_column(String(512), nullable=True)
    status_egrul: Mapped[str | None] = mapped_column(String(64), nullable=True)  # e.g. "Действующее"
    risk_score: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)

    debts: Mapped[list["Debt"]] = relationship("Debt", back_populates="contragent")
