"""Demo data seed — runs automatically on app startup via lifespan.

All operations are idempotent: running multiple times is safe.
Users are looked up by email, debtors by INN/contract number.
"""
from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.models import Contragent, Debt, LegalWorkflow, User

# ---------------------------------------------------------------------------
# Demo users (key → used to assign lawyer/manager to debts below)
# Default password for all demo users: "smartdebt"
# ---------------------------------------------------------------------------
DEMO_USERS: list[dict] = [
    {
        "key": "ivanov",
        "email": "ivanov@smartdebt.example",
        "full_name": "Иванов Дмитрий Сергеевич",
        "role": "lawyer",
    },
    {
        "key": "smirnova",
        "email": "smirnova@smartdebt.example",
        "full_name": "Смирнова Елена Александровна",
        "role": "lawyer",
    },
    {
        "key": "khvatov",
        "email": "khvatov@smartdebt.example",
        "full_name": "Хватов И.С.",
        "role": "manager",
    },
    {
        "key": "frolova",
        "email": "frolova@smartdebt.example",
        "full_name": "Фролова И.В.",
        "role": "manager",
    },
    {
        "key": "buch",
        "email": "ivanova.buch@smartdebt.example",
        "full_name": "Иванова М.К.",
        "role": "accountant",
    },
]

# ---------------------------------------------------------------------------
# Demo debtors — 5 companies from the HTML prototype
# Each entry: (contragent_kw, debt_kw, stage_name, lawyer_key | None, manager_key)
# ---------------------------------------------------------------------------
DEMO_DEBTORS: list[tuple] = [
    (
        dict(
            inn="7701234567",
            kpp="770101001",
            name="ООО «Альфа-Строй»",
            legal_address="125315, г. Москва, ул. Долгоруковская, д. 40",
            status_egrul="Действующее",
        ),
        dict(
            contract_number="№124-А",
            contract_date=date(2024, 2, 15),
            amount_base=Decimal("3000000"),
            amount_penalty=Decimal("222600"),
            balance=Decimal("2840000"),
            due_date=date(2026, 4, 15),   # СИД — жёлтый тег ~25 дней
            is_active=True,
        ),
        "new",
        None,
        "khvatov",
    ),
    (
        dict(
            inn="770600000001",
            kpp=None,
            name="ИП Сидоров П.Г.",
            legal_address="г. Москва, ул. Пушкина, д. 1",
            status_egrul="Действующее",
        ),
        dict(
            contract_number="№87",
            contract_date=date(2023, 11, 1),
            amount_base=Decimal("500000"),
            amount_penalty=Decimal("6090"),
            balance=Decimal("450000"),
            due_date=date(2026, 11, 1),
            is_active=True,
        ),
        "overdue",
        "smirnova",
        "frolova",
    ),
    (
        dict(
            inn="7702345678",
            kpp="770201001",
            name="ООО «ПромСнаб»",
            legal_address="109316, г. Москва, Волгоградский пр-т, д. 45",
            status_egrul="Действующее",
        ),
        dict(
            contract_number="№55-Б",
            contract_date=date(2023, 9, 20),
            amount_base=Decimal("5500000"),
            amount_penalty=Decimal("780000"),
            balance=Decimal("5100000"),
            due_date=date(2026, 9, 20),
            is_active=True,
        ),
        "claim",
        "smirnova",
        "khvatov",
    ),
    (
        dict(
            inn="7703456789",
            kpp="770301001",
            name="ООО «ТехИнвест»",
            legal_address="121069, г. Москва, Большой Кисловский пер., д. 9",
            status_egrul="Действующее",
        ),
        dict(
            contract_number="Дог. №91-В",
            contract_date=date(2023, 6, 10),
            amount_base=Decimal("9000000"),
            amount_penalty=Decimal("1512000"),
            balance=Decimal("8700000"),
            due_date=date(2027, 3, 1),
            is_active=True,
        ),
        "court",
        "ivanov",
        "khvatov",
    ),
    (
        dict(
            inn="7704567890",
            kpp="770401001",
            name="АО «НовоТехника»",
            legal_address="127994, г. Москва, Дмитровское ш., д. 100",
            status_egrul="Действующее",
        ),
        dict(
            contract_number="№77-Г",
            contract_date=date(2023, 3, 1),
            amount_base=Decimal("2400000"),
            amount_penalty=Decimal("230400"),
            balance=Decimal("2200000"),
            due_date=date(2026, 3, 1),
            is_active=True,
        ),
        "execution",
        "smirnova",
        "frolova",
    ),
]

_DEMO_PASSWORD_HASH: str | None = None


def _get_demo_hash() -> str:
    """Lazy-compute password hash once (Argon2 is slow)."""
    global _DEMO_PASSWORD_HASH
    if _DEMO_PASSWORD_HASH is None:
        _DEMO_PASSWORD_HASH = hash_password("smartdebt")
    return _DEMO_PASSWORD_HASH


async def seed_demo_data(db: AsyncSession) -> None:
    """Seed demo users and debtors. Safe to call repeatedly."""

    # ── 1. Seed demo users ──────────────────────────────────────────────
    user_ids: dict[str, int] = {}
    pw = _get_demo_hash()

    for u in DEMO_USERS:
        r = await db.execute(select(User).where(User.email == u["email"]).limit(1))
        existing = r.scalar_one_or_none()
        if existing:
            user_ids[u["key"]] = existing.id
        else:
            new_user = User(
                email=u["email"],
                password_hash=pw,
                full_name=u["full_name"],
                role=u["role"],
                is_active=True,
            )
            db.add(new_user)
            await db.flush()
            user_ids[u["key"]] = new_user.id

    # ── 2. Seed demo debtors ─────────────────────────────────────────────
    for contragent_kw, debt_kw, stage_name, lawyer_key, manager_key in DEMO_DEBTORS:
        # Contragent — idempotent by INN
        r = await db.execute(
            select(Contragent).where(Contragent.inn == contragent_kw["inn"]).limit(1)
        )
        c = r.scalar_one_or_none()
        if not c:
            c = Contragent(**contragent_kw)
            db.add(c)
            await db.flush()

        # Debt — idempotent by contract_number
        r2 = await db.execute(
            select(Debt).where(Debt.contract_number == debt_kw["contract_number"]).limit(1)
        )
        if not r2.scalar_one_or_none():
            d = Debt(
                contragent_id=c.id,
                manager_id=user_ids.get(manager_key),
                **debt_kw,
            )
            db.add(d)
            await db.flush()

            db.add(LegalWorkflow(
                debt_id=d.id,
                stage_name=stage_name,
                lawyer_id=user_ids.get(lawyer_key) if lawyer_key else None,
                status="active",
            ))

    # Демо: всегда приводим «Альфа-Строй» к сценарию руководителя — колонка «Новый», юрист не назначен
    r_alfa = await db.execute(
        select(Debt).where(Debt.contract_number == "№124-А").limit(1)
    )
    debt_alfa = r_alfa.scalar_one_or_none()
    if debt_alfa:
        r_wf = await db.execute(
            select(LegalWorkflow)
            .where(LegalWorkflow.debt_id == debt_alfa.id)
            .order_by(LegalWorkflow.id.desc())
            .limit(1)
        )
        wf_alfa = r_wf.scalar_one_or_none()
        if wf_alfa:
            wf_alfa.stage_name = "new"
            wf_alfa.lawyer_id = None

    await db.commit()
