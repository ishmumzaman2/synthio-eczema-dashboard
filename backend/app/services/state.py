"""
In-memory state for users and interactions with simple lookup indices.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Optional

from ..repositories.loaders import load_users, load_interactions, User, Interaction


@dataclass
class Store:
    users: List[User] = field(default_factory=list)
    interactions: List[Interaction] = field(default_factory=list)
    users_by_id: Dict[str, User] = field(default_factory=dict)
    users_by_phone: Dict[str, User] = field(default_factory=dict)
    interactions_by_phone: Dict[str, List[Interaction]] = field(default_factory=dict)


store = Store()


def initialize_store() -> None:
    users = load_users()
    interactions = load_interactions()

    users_by_id = {u.user_id: u for u in users if u.user_id}
    users_by_phone = {u.phone_number: u for u in users if u.phone_number}

    interactions_by_phone: Dict[str, List[Interaction]] = {}
    for it in interactions:
        if it.phone_number:
            interactions_by_phone.setdefault(it.phone_number, []).append(it)

    # Sort each user's interactions by timestamp ascending (string sort ok for ISO strings)
    for phone, arr in interactions_by_phone.items():
        arr.sort(key=lambda x: x.timestamp)

    store.users = users
    store.interactions = interactions
    store.users_by_id = users_by_id
    store.users_by_phone = users_by_phone
    store.interactions_by_phone = interactions_by_phone


def get_user_by_id(user_id: str) -> Optional[User]:
    return store.users_by_id.get(user_id)


def get_user_by_phone(phone: str) -> Optional[User]:
    return store.users_by_phone.get(phone)


def get_interactions_for_phone(phone: str) -> List[Interaction]:
    return store.interactions_by_phone.get(phone, [])

