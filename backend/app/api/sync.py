"""Sync API: mock 1C import — POST /api/v1/sync/debts."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.core.database import get_db
from app.core.roles import ADMIN, ACCOUNTANT
from app.models import User
from app.schemas.debt import SyncDebtsRequest
from app.services.audit import log_action
from app.services.seed_demo import seed_demo_data

router = APIRouter(prefix="/sync", tags=["sync"])


@router.post("/debts")
async def sync_debts(
    body: SyncDebtsRequest | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN, ACCOUNTANT)),
):
    """Mock 1C import: ensures all demo debtors are present in the database."""
    if body and body.items:
        created = len(body.items)
        await log_action(
            db,
            user_id=current_user.id,
            action="sync_debts",
            entity_type="sync",
            details_json={"created": created, "source": "request"},
        )
        return {"imported": created}

    await seed_demo_data(db)

    await log_action(
        db,
        user_id=current_user.id,
        action="sync_debts",
        entity_type="sync",
        details_json={"source": "mock_1c"},
    )
    return {"imported": 5, "message": "Демо-данные синхронизированы (5 должников)"}
