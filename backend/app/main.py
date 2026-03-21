"""SmartDebt FastAPI application — Phase 1."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import async_session_maker
from app.api import api_router
from app.services.seed_demo import seed_demo_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: seed demo data, then serve. Shutdown: cleanup if needed."""
    async with async_session_maker() as session:
        await seed_demo_data(session)
    yield


app = FastAPI(
    title=settings.project_name,
    debug=settings.debug,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
async def health():
    """Health check for Docker/load balancer."""
    return {"status": "ok", "service": "smartdebt-api"}
