"""
app/core/config.py
------------------
Configuración centralizada con pydantic-settings.
Lee variables del archivo backend/.env y las expone como atributos tipados.

Regla local→producción: cambiar solo el .env, el código no se toca.
"""

from __future__ import annotations

import json
from functools import lru_cache
from typing import List

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Todas las variables de entorno del proyecto.

    Orden de precedencia (mayor a menor):
      1. Variable de entorno del sistema operativo
      2. Archivo .env
      3. Valor por defecto definido aquí
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",          # ignora variables desconocidas en el .env
    )

    # ------------------------------------------------------------------
    # Entorno de ejecución
    # ------------------------------------------------------------------
    APP_ENV: str = "development"        # "development" | "production"
    FLASK_ENV: str = "development"      # compatibilidad con .env actual
    DEBUG: bool = True
    LOG_LEVEL: str = "INFO"
    LOG_FILE: str = "logs/sistema.log"
    AUDIT_LOG_FILE: str = "logs/auditoria.log"

    @property
    def is_production(self) -> bool:
        """True cuando cualquiera de las dos variables indica producción."""
        return self.APP_ENV == "production" or self.FLASK_ENV == "production"

    # ------------------------------------------------------------------
    # Base de datos — acepta URL directa O partes individuales
    # ------------------------------------------------------------------
    DATABASE_URL: str = ""          # si se provee, tiene precedencia sobre las partes
    DB_TYPE: str = "mysql"
    DB_USER: str = "root"
    DB_PASS: str = ""
    DB_HOST: str = "localhost"
    DB_PORT: int = 3306
    DB_NAME: str = "doctora_db"

    @property
    def database_url(self) -> str:
        """
        URL de conexión para SQLAlchemy.

        - Si DATABASE_URL está en el .env, la usa directamente (ideal para producción).
        - Si no, la construye con las variables DB_* (compatibilidad con el .env actual).

        Cambio de driver async: reemplazar pymysql → aiomysql si se adopta async SQLAlchemy.
        """
        if self.DATABASE_URL:
            return self.DATABASE_URL
        return (
            f"mysql+pymysql://{self.DB_USER}:{self.DB_PASS}"
            f"@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
            f"?charset=utf8mb4"
        )

    # ------------------------------------------------------------------
    # CORS — lista de orígenes permitidos
    # ------------------------------------------------------------------
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | List[str]) -> List[str]:
        """
        Parsea CORS_ORIGINS desde el .env.

        Formatos aceptados en el .env:
          # JSON array (recomendado para producción):
          CORS_ORIGINS=["https://mi-dominio.com","https://www.mi-dominio.com"]

          # Separado por comas (más simple):
          CORS_ORIGINS=https://mi-dominio.com,https://www.mi-dominio.com
        """
        if isinstance(value, list):
            return value
        value = value.strip()
        if value.startswith("["):
            return json.loads(value)
        return [origin.strip() for origin in value.split(",") if origin.strip()]

    # ------------------------------------------------------------------
    # JWT
    # ------------------------------------------------------------------
    JWT_SECRET_KEY: str = "change-me-in-production-use-secrets-token-hex-32"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60       # 1 hora (reducido desde 24h por seguridad)
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ------------------------------------------------------------------
    # Google OAuth + APIs
    # ------------------------------------------------------------------
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_API_KEY: str = ""            # Gemini API key (también llamada GOOGLE_API_KEY)
    GOOGLE_CALENDAR_ID: str = ""        # Calendario por defecto (fallback)
    GOOGLE_CREDENTIALS_FILE: str = "credentials.json"
    GOOGLE_TOKEN_FILE: str = "token.json"

    # ------------------------------------------------------------------
    # Gemini AI
    # ------------------------------------------------------------------
    GEMINI_API_KEY: str = ""

    @model_validator(mode="after")
    def sync_gemini_key(self) -> "Settings":
        """GOOGLE_API_KEY y GEMINI_API_KEY son intercambiables."""
        if not self.GEMINI_API_KEY and self.GOOGLE_API_KEY:
            self.GEMINI_API_KEY = self.GOOGLE_API_KEY
        return self

    # ------------------------------------------------------------------
    # ePayco
    # ------------------------------------------------------------------
    EPAYCO_PUBLIC_KEY: str = ""
    EPAYCO_PRIVATE_KEY: str = ""
    EPAYCO_P_CUST_ID: str = ""
    EPAYCO_P_KEY: str = ""
    EPAYCO_TEST: bool = True            # False en producción
    EPAYCO_VERIFY_URL: str = "https://secure.epayco.co/validation/v1/reference"
    CONSULTA_PRECIO: int = 150_000      # COP

    # ------------------------------------------------------------------
    # hCaptcha
    # ------------------------------------------------------------------
    HCAPTCHA_SECRET: str = "0x0000000000000000000000000000000000000001"
    HCAPTCHA_ENABLED: bool = False      # True en producción
    HCAPTCHA_VERIFY_URL: str = "https://api.hcaptcha.com/siteverify"

    # ------------------------------------------------------------------
    # App / frontend
    # ------------------------------------------------------------------
    FRONTEND_URL: str = "http://localhost:5173"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """
    Instancia singleton de Settings.
    Usar con inyección de dependencias FastAPI:

        from app.core.config import get_settings
        settings = get_settings()

    O en Depends:

        def mi_ruta(settings: Settings = Depends(get_settings)):
            ...
    """
    return Settings()


# Instancia global para importación directa (compatibilidad con módulos que no usan Depends)
settings: Settings = get_settings()
