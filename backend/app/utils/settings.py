"""
Note by Ishmum Zaman —
Simple settings loader for the backend. Reads env vars for allowed origins,
data file paths, and timezone. Keeps dependencies minimal for the scaffold.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import List


@dataclass
class Settings:
    allowed_origins: List[str]
    users_file: str
    interactions_file: str
    timezone: str


def _default_data_path(filename: str) -> str:
    # backend/app/utils/settings.py -> backend/data/{filename}
    base = Path(__file__).resolve().parents[2] / "data"
    return str(base / filename)


def get_settings() -> Settings:
    origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173")
    allowed_origins = [o.strip() for o in origins_env.split(",") if o.strip()]

    users_file = os.getenv("USERS_FILE", _default_data_path("users.json"))
    interactions_file = os.getenv("INTERACTIONS_FILE", _default_data_path("interactions.json"))
    timezone = os.getenv("TIMEZONE", "UTC")

    return Settings(
        allowed_origins=allowed_origins,
        users_file=users_file,
        interactions_file=interactions_file,
        timezone=timezone,
    )

