"""
Build a simple per-customer timeline from interactions.
Mapping is conservative and covers common interaction types present in the export.
Falls back to generic events when a type is unknown.
"""

from __future__ import annotations

from typing import Any, Dict, List

from .state import get_user_by_id, get_user_by_phone, get_interactions_for_phone


def _map_interaction_to_event(row: Dict[str, Any]) -> Dict[str, Any]:
    itype = str(row.get("interaction_type", "")).lower()
    ts = row.get("timestamp") or row.get("created_at")
    data = row.get("data", {}) or {}
    title = ""
    ev_type = "note"
    summary = None
    recording_url = None

    if itype == "form_submitted":
        ev_type = "form_submitted"
        title = "Form submitted"
        summary = "Lead captured via campaign form"
    elif itype.startswith("sms"):
        ev_type = "sms_sent"
        title = "SMS sent"
        # provider message if present
        msg = (data or {}).get("message")
        if msg:
            summary = msg[:240]
    elif itype in ("call_incoming", "call_outgoing"):
        ev_type = itype
        title = "AI screening call (inbound)" if itype == "call_incoming" else "AI call (outbound)"
    elif itype == "webhook_received":
        ev_type = "webhook_received"
        title = "Webhook received"
        wtype = (data or {}).get("webhook_type")
        if wtype:
            summary = str(wtype)
    elif itype == "stage_updated":
        ev_type = "stage_updated"
        title = "Stage updated"
        new_stage = (data or {}).get("new_stage")
        prev = (data or {}).get("previous_stage")
        if new_stage:
            summary = f"{prev or ''} → {new_stage}"
    elif "shopify" in itype:
        # coarse mapping for order lifecycle
        if "delivered" in itype:
            ev_type = "order_delivered"
            title = "Delivered"
        elif "fulfill" in itype or "in_transit" in itype:
            ev_type = "order_fulfilled"
            title = "Order fulfilled"
        elif "order" in itype:
            ev_type = "order_placed"
            title = "Order placed"
        else:
            ev_type = "order_placed"
            title = "Order update"
    else:
        ev_type = "note"
        title = itype or "Event"

    return {
        "id": row.get("interaction_id") or f"evt-{ts}-{itype}",
        "type": ev_type,
        "timestamp": ts,
        "title": title,
        "summary": summary,
        "recording_url": recording_url,
    }


def build_timeline_for_customer(customer_id: str) -> List[Dict[str, Any]]:
    # Try user_id first
    user = get_user_by_id(customer_id)
    phone = None
    if user:
        phone = user.phone_number
    else:
        # The route param may actually be a phone in some contexts
        up = get_user_by_phone(customer_id)
        if up:
            phone = up.phone_number
    if not phone:
        return []

    interactions = get_interactions_for_phone(phone)
    events = [_map_interaction_to_event(it.raw) for it in interactions]
    # Ensure ascending order by timestamp
    events.sort(key=lambda e: (e.get("timestamp") or ""))
    return events

