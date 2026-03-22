"""Auth API: login (JWT), me (protected)."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.core.database import get_db
from app.core.roles import ADMIN, LAWYER_HEAD
from app.core.security import create_access_token, verify_password
from app.models import User
from app.schemas.auth import LoginRequest, TokenResponse, UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
async def login(
    body: LoginRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    result = await db.execute(select(User).where(User.email == body.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User inactive")
    access_token = create_access_token(sub=user.id)
    return TokenResponse(access_token=access_token)


@router.get("/me", response_model=UserResponse)
async def me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role,
        is_active=current_user.is_active,
    )


@router.get("/lawyers", response_model=list[UserResponse])
async def list_lawyers(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN, LAWYER_HEAD)),
) -> list[UserResponse]:
    """Return all active users with role='lawyer' — for the assign-lawyer dropdown."""
    result = await db.execute(
        select(User).where(User.role == "lawyer", User.is_active == True).order_by(User.full_name)
    )
    return [
        UserResponse(id=u.id, email=u.email, full_name=u.full_name, role=u.role, is_active=u.is_active)
        for u in result.scalars().all()
    ]
