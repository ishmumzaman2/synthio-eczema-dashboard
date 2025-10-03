"""
Load Users and Interactions from JSON files specified in settings.
Keeps shapes close to the raw exports and avoids premature normalization.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional

from ..utils.settings import get_settings


@dataclass
class User:
    user_id: str
    phone_number: Optional[str]
    raw: Dict[str, Any]


@dataclass
class Interaction:
    interaction_id: str
    interaction_type: str
    timestamp: str
    phone_number: Optional[str]
    data: Dict[str, Any]
    raw: Dict[str, Any]


def _read_json(path: str | Path) -> Any:
    p = Path(path)
    return json.loads(p.read_text(encoding="utf-8"))


def load_users() -> List[User]:
    settings = get_settings()
    arr = _read_json(settings.users_file)
    users: List[User] = []
    for row in arr:
        users.append(
            User(
                user_id=str(row.get("user_id", "")),
                phone_number=row.get("phone_number"),
                raw=row,
            )
        )
    return users


def load_interactions() -> List[Interaction]:
    settings = get_settings()
    arr = _read_json(settings.interactions_file)
    interactions: List[Interaction] = []
    for row in arr:
        interactions.append(
            Interaction(
                interaction_id=str(row.get("interaction_id", "")),
                interaction_type=str(row.get("interaction_type", "")),
                timestamp=str(row.get("timestamp", row.get("created_at", ""))),
                phone_number=row.get("phone_number"),
                data=row.get("data", {}) or {},
                raw=row,
            )
        )
    return interactions

