"""Demo API: reset demo data — DELETE /api/v1/demo/reset."""
from fastapi import APIRouter, Depends
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_roles
from app.core.database import get_db
from app.core.roles import ADMIN
from app.models import Contragent, Debt, User
from app.services.audit import log_action

router = APIRouter(prefix="/demo", tags=["demo"])

# ИНН всех демо-должников (прототип + legacy)
DEMO_INNS = [
    "7701234567",   # ООО «Альфа-Строй»
    "770600000001", # ИП Сидоров П.Г.
    "7702345678",   # ООО «ПромСнаб»
    "7703456789",   # ООО «ТехИнвест»
    "7704567890",   # АО «НовоТехника»
    "7701234568",   # ООО «СтройГрупп» (legacy)
    "7700000000",   # ООО Тест (1С) (legacy)
]


@router.delete("/reset")
async def demo_reset(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN)),
):
    """Удаляет всех демо-контрагентов (прототип + legacy) и все связанные данные."""
    # Шаг 1: находим ID контрагентов по ИНН
    r = await db.execute(
        select(Contragent.id).where(Contragent.inn.in_(DEMO_INNS))
    )
    contragent_ids = [row[0] for row in r.fetchall()]

    if contragent_ids:
        # Шаг 2: удаляем долги этих контрагентов
        await db.execute(
            delete(Debt).where(Debt.contragent_id.in_(contragent_ids))
        )
        # Шаг 3: теперь удаляем самих контрагентов
        await db.execute(
            delete(Contragent).where(Contragent.id.in_(contragent_ids))
        )

    await log_action(
        db,
        user_id=current_user.id,
        action="demo_reset",
        entity_type="demo",
        details_json={"deleted_inns": DEMO_INNS},
    )
    await db.commit()

    return {"message": "Демо-данные удалены"}