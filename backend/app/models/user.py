"""User model: auth and RBAC (Admin, Lawyer, Accountant, Manager)."""
from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.base import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)  # admin, lawyer, accountant, manager
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    payments: Mapped[list["Payment"]] = relationship("Payment", back_populates="author")
    documents: Mapped[list["Document"]] = relationship("Document", back_populates="author")
    legal_workflows: Mapped[list["LegalWorkflow"]] = relationship("LegalWorkflow", back_populates="lawyer")
    audit_logs: Mapped[list["AuditLog"]] = relationship("AuditLog", back_populates="user")
