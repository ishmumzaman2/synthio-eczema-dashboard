from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from typing import Dict, Set

from ..services.state import store
from ..utils.time_windows import window_bounds


# Node ids expected by the frontend structure
NODES = [
    "intake_form",
    "ai_screening",
    "sample_1_shipped",
    "no_action",
    "text_checkin_1a",
    "text_checkin_2a",
    "ai_review_1",
    "sample_2_shipped",
    "text_checkin_1b",
    "text_checkin_2b",
    "ai_review_2",
    "promo_text",
    "subscribing",
    "lost_customer",
]


def _parse_iso(s: str | None) -> datetime | None:
    if not s:
        return None
    try:
        # fromisoformat handles offsets
        return datetime.fromisoformat(s.replace("Z", "+00:00"))
    except Exception:
        return None


def _stage_for_interaction(itype: str, message: str | None = None) -> str | None:
    t = itype.lower()
    if t == "form_submitted":
        return "intake_form"
    if t in ("call_incoming", "call_outgoing", "ai_screening"):
        return "ai_screening"
    if "shopify" in t:
        if "delivered" in t or "fulfill" in t or "in_transit" in t:
            return "sample_1_shipped"
        if "order" in t:
            # treat order as shipped proxy in absence of granular events
            return "sample_1_shipped"
    if t.startswith("sms"):
        # Treat any sms_* as check-in #1 for now
        return "text_checkin_1a"
    # Could extend mapping for reviews/promo later
    return None


def compute_metrics() -> Dict:
    bounds = window_bounds()
    # For each window, maintain a set of phones per node id
    per_window: Dict[str, Dict[str, Set[str]]] = {
        key: {node: set() for node in NODES} for key in bounds.keys()
    }

    for it in store.interactions:
        ts = _parse_iso(it.timestamp)
        if ts is None:
            continue
        stage = _stage_for_interaction(it.interaction_type, None)
        if not stage or not it.phone_number:
            continue
        for key, (start, end) in bounds.items():
            if start <= ts <= end:
                per_window[key][stage].add(it.phone_number)

    # Convert sets to counts, ensure all nodes present
    data = {}
    for key in bounds.keys():
        data[key] = {node: len(per_window[key].get(node, set())) for node in NODES}

    response = {
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "filters": [
            {"id": "yesterday", "label": "Yesterday"},
            {"id": "last_3_days", "label": "Last 3 days"},
            {"id": "last_week", "label": "Last week"},
            {"id": "last_month", "label": "Last month"},
            {"id": "overall", "label": "Overall"},
        ],
        "card_metrics": [
            {
                "id": "workflow_overview",
                "title": "Workflow Overview",
                "metrics": [
                    {"label": "Intake Forms", "node_id": "intake_form", "format": "number"},
                    {"label": "AI Screenings", "node_id": "ai_screening", "format": "number"},
                    {"label": "Samples Shipped", "node_id": "sample_1_shipped", "format": "number"},
                ],
            },
            {
                "id": "customer_outcomes",
                "title": "Customer Outcomes",
                "metrics": [
                    {"label": "Reviews Obtained (Round 1)", "node_id": "ai_review_1", "format": "number"},
                    {"label": "Reviews Obtained (Round 2)", "node_id": "ai_review_2", "format": "number"},
                ],
            },
        ],
        "data": data,
    }
    return response

