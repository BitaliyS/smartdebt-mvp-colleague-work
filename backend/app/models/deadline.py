"""Deadline model: SID, workflow steps, due date, status."""
from datetime import date

from sqlalchemy import Date, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base


class Deadline(Base):
    __tablename__ = "deadlines"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    debt_id: Mapped[int] = mapped_column(ForeignKey("debts.id", ondelete="CASCADE"), nullable=False)
    workflow_id: Mapped[int | None] = mapped_column(ForeignKey("legal_workflow.id", ondelete="CASCADE"), nullable=True)
    deadline_type: Mapped[str] = mapped_column(String(64), nullable=False)  # sid, pretension_response, hearing, etc.
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")  # pending, overdue, done

    debt: Mapped["Debt"] = relationship("Debt", back_populates="deadlines")
    workflow: Mapped["LegalWorkflow | None"] = relationship(
        "LegalWorkflow", back_populates="deadlines", foreign_keys=[workflow_id]
    )
