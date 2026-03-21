# Import all model classes so Alembic env.py (from app import models) discovers them.
from app.models.user import User
from app.models.contragent import Contragent
from app.models.debt import Debt
from app.models.payment import Payment
from app.models.legal_workflow import LegalWorkflow
from app.models.fin_calculation import FinCalculation
from app.models.document import Document
from app.models.deadline import Deadline
from app.models.audit_log import AuditLog

__all__ = [
    "User",
    "Contragent",
    "Debt",
    "Payment",
    "LegalWorkflow",
    "FinCalculation",
    "Document",
    "Deadline",
    "AuditLog",
]
