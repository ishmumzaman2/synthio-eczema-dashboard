"""
Build a customer list backed by Users + Interactions in memory.
The shape matches the current frontend expectations to avoid UI churn.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from .state import store, get_interactions_for_phone


def _full_name(raw: Dict[str, Any]) -> str:
    first = str(raw.get("first_name", "")).strip()
    last = str(raw.get("last_name", "")).strip()
    name = (first + " " + last).strip()
    return name or raw.get("email") or raw.get("phone_number") or "Unknown"


def _iso_or_default(*vals: Optional[str]) -> str:
    for v in vals:
        if isinstance(v, str) and v:
            return v
    return "1970-01-01T00:00:00Z"


def _derive_last_contacted(phone: Optional[str], user_raw: Dict[str, Any]) -> str:
    if not phone:
        return _iso_or_default(user_raw.get("updated_at"), user_raw.get("created_at"))
    latest = None
    for it in get_interactions_for_phone(phone):
        ts = it.timestamp
        if ts and (latest is None or ts > latest):  # ISO string compare okay
            latest = ts
    if latest:
        return latest
    return _iso_or_default(user_raw.get("updated_at"), user_raw.get("created_at"))


def _derive_screening_result(phone: Optional[str]) -> str:
    if not phone:
        return "Unknown"
    has_call = False
    for it in get_interactions_for_phone(phone):
        t = it.interaction_type.lower()
        if t == "stage_updated":
            new_stage = (it.data or {}).get("new_stage", "").lower()
            if "not_eligible" in new_stage or "ineligible" in new_stage:
                return "Not Eligible"
        if t in ("call_incoming", "call_outgoing", "ai_screening"):
            has_call = True
    return "Eligible" if has_call else "Unknown"


def _derive_current_status(phone: Optional[str]) -> str:
    if not phone:
        return "Unknown"
    saw = {
        "delivered": False,
        "fulfilled": False,
        "order": False,
        "call": False,
        "form": False,
    }
    for it in get_interactions_for_phone(phone):
        t = it.interaction_type.lower()
        if t == "form_submitted":
            saw["form"] = True
        if t in ("call_incoming", "call_outgoing", "ai_screening"):
            saw["call"] = True
        if "shopify" in t:
            if "delivered" in t:
                saw["delivered"] = True
            elif "fulfill" in t or "in_transit" in t:
                saw["fulfilled"] = True
            elif "order" in t:
                saw["order"] = True

    if saw["delivered"]:
        return "Sample Delivered"
    if saw["fulfilled"]:
        return "Sample Shipped"
    if saw["order"]:
        return "Order Placed"
    if saw["call"] and saw["form"]:
        return "Screened"
    if saw["form"]:
        return "Form Submitted"
    return "Unknown"


def _empty_tabs() -> Dict[str, Any]:
    return {
        "overall": {
            "title": "Overall",
            "call_summary": {
                "title": "Call Summary",
                "markdown_content": "",
            },
        },
        "internal": {
            "title": "Internal",
            "conversations_summary": [],
            "reviews_obtained": [],
            "call_recordings": [],
        },
    }


def get_customers_list() -> Dict[str, Any]:
    items: List[Dict[str, Any]] = []
    for u in store.users:
        raw = u.raw
        phone = u.phone_number
        items.append(
            {
                "id": u.user_id,
                "name": _full_name(raw),
                "screening_result": {
                    "label": "Screening Result",
                    "value": _derive_screening_result(phone),
                },
                "last_contacted": {
                    "label": "Last Contacted",
                    "timestamp": _derive_last_contacted(phone, raw),
                },
                "current_status": {
                    "label": "Current Status",
                    "value": _derive_current_status(phone),
                },
                "tabs": _empty_tabs(),
            }
        )
    return {"customers": items}

