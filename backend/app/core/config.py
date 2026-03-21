"""Application settings from environment."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),  # backend/.env and project root .env when run from backend/
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    project_name: str = "SmartDebt API"
    debug: bool = False
    # CORS: comma-separated origins, e.g. "http://localhost:5173,https://app.example.com"
    cors_origins: str = "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174"

    # Database (async); set DATABASE_URL in env (e.g. in docker-compose)
    database_url: str = "postgresql+asyncpg://smartdebt:smartdebt_secret@localhost:5432/smartdebt_db"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # JWT
    secret_key: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_access_expire_hours: int = 12

    # CHOE default (can override in request)
    lawyer_rate_per_hour: float = 3000.0

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
