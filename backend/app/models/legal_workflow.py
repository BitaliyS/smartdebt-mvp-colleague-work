"""Legal workflow (Kanban) model: stage per debt, lawyer, status."""
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base


class LegalWorkflow(Base):
    __tablename__ = "legal_workflow"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    debt_id: Mapped[int] = mapped_column(ForeignKey("debts.id", ondelete="CASCADE"), nullable=False)
    stage_name: Mapped[str] = mapped_column(String(64), nullable=False)  # Просрочка, Претензия, Суд, Исполнение
    lawyer_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="active")  # active, suspended, closed

    debt: Mapped["Debt"] = relationship("Debt", back_populates="legal_workflows")
    lawyer: Mapped["User | None"] = relationship("User", back_populates="legal_workflows")
    deadlines: Mapped[list["Deadline"]] = relationship(
        "Deadline", back_populates="workflow", cascade="all, delete-orphan"
    )
