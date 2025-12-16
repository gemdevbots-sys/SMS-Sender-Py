import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    SECRET_KEY: str = os.getenv("SECRET_KEY", "supersecretkeyforasualertsystem_dev_only")
    API_KEY: str = os.getenv("API_KEY", "txXgmflINsI4NYyNoS06937db087947a020f2bc42183f338a20002e9bc017ad0")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./app.db")
    MOCK_MODE: bool = os.getenv("MOCK_MODE", "True").lower() == "true"

    class Config:
        env_file = ".env"

settings = Settings()
