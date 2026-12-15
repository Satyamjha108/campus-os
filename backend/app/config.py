from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for CampusOS backend."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "CampusOS API"
    database_url: str = "sqlite+aiosqlite:///./campus_os.db"
    redis_url: str = "redis://localhost:6379/0"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2:3b-instruct-q4_K_M"
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000"]


settings = Settings()
