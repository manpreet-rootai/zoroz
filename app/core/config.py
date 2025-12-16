from datetime import timedelta
from pydantic import Field, AliasChoices
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Zoroz API"
    database_url: str = "postgresql+psycopg2://postgres:admin@localhost:5432/zoroz"

    jwt_secret_key: str = "CHANGE_ME_SECRET"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    # Accept both smtp_host and smtp_server from .env
    smtp_host: str | None = Field(default=None, validation_alias=AliasChoices("smtp_host", "smtp_server", "SMTP_HOST", "SMTP_SERVER"))
    smtp_port: int = Field(default=587, validation_alias=AliasChoices("smtp_port", "SMTP_PORT"))
    smtp_username: str | None = Field(default=None, validation_alias=AliasChoices("smtp_username", "SMTP_USERNAME"))
    smtp_password: str | None = Field(default=None, validation_alias=AliasChoices("smtp_password", "SMTP_PASSWORD"))
    # Accept both smtp_from_email and email_from from .env
    smtp_from_email: str | None = Field(default=None, validation_alias=AliasChoices("smtp_from_email", "email_from", "SMTP_FROM_EMAIL", "EMAIL_FROM"))
    smtp_use_tls: bool = Field(default=True, validation_alias=AliasChoices("smtp_use_tls", "SMTP_USE_TLS"))
    smtp_use_ssl: bool = Field(default=False, validation_alias=AliasChoices("smtp_use_ssl", "SMTP_USE_SSL"))

    # Radar
    radar_secret_key: str | None = Field(default=None, validation_alias=AliasChoices("radar_secret_key", "RADAR_SECRET_KEY"))
    radar_publishable_key: str | None = Field(default=None, validation_alias=AliasChoices("radar_publishable_key", "RADAR_PUBLISHABLE_KEY"))

    # Super admin seed
    superadmin_email: str | None = Field(default=None, validation_alias=AliasChoices("superadmin_email", "SUPERADMIN_EMAIL"))
    superadmin_password: str | None = Field(default=None, validation_alias=AliasChoices("superadmin_password", "SUPERADMIN_PASSWORD"))

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()


def get_access_expiry() -> timedelta:
    return timedelta(minutes=settings.access_token_expire_minutes)


def get_refresh_expiry() -> timedelta:
    return timedelta(days=settings.refresh_token_expire_days)

