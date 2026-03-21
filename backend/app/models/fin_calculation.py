"""Financial calculation (CHOE) model: P, duty, lawyer hours, CHOE result."""
from decimal import Decimal

from sqlalchemy import ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base


class FinCalculation(Base):
    __tablename__ = "fin_calculations"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    debt_id: Mapped[int] = mapped_column(ForeignKey("debts.id", ondelete="CASCADE"), nullable=False)
    p_coefficient: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)  # 0.8, 0.5, 0.2
    duty_cost: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    lawyer_hours: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    choe_value: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    recommended_action: Mapped[str | None] = mapped_column(String(128), nullable=True)

    debt: Mapped["Debt"] = relationship("Debt", back_populates="fin_calculations")
