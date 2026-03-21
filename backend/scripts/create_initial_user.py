"""Create initial admin user. Run once after migrations. Usage:
  DATABASE_URL=postgresql+asyncpg://... python -m scripts.create_initial_user
  Or: python -m scripts.create_initial_user  # uses .env
"""
import asyncio
import os
import sys

# Add app to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

from app.core.config import settings
from app.core.security import hash_password
from app.models import User


ADMIN_EMAIL = "admin@smartdebt.example"
ADMIN_PASSWORD = "admin"


async def main() -> None:
    engine = create_async_engine(settings.database_url, echo=False)
    async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as session:
        # Migrate old .local admin to .example (valid for email validators)
        old = await session.execute(select(User).where(User.email == "admin@smartdebt.local"))
        old_user = old.scalar_one_or_none()
        if old_user:
            old_user.email = ADMIN_EMAIL
            await session.commit()
            print(f"Updated admin email to {ADMIN_EMAIL}. Login: {ADMIN_EMAIL} / {ADMIN_PASSWORD}")
            return
        result = await session.execute(select(User).where(User.email == ADMIN_EMAIL))
        if result.scalar_one_or_none():
            print("Admin user already exists.")
            return
        user = User(
            email=ADMIN_EMAIL,
            password_hash=hash_password(ADMIN_PASSWORD),
            full_name="Administrator",
            role="admin",
            is_active=True,
        )
        session.add(user)
        await session.commit()
        print(f"Created admin user: {ADMIN_EMAIL} / {ADMIN_PASSWORD}")


if __name__ == "__main__":
    asyncio.run(main())
