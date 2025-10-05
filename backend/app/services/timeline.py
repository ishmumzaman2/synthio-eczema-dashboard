"""
Build a simple per-customer timeline from interactions.
Mapping is conservative and covers common interaction types present in the export.
Falls back to generic events when a type is unknown.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Tuple

from .state import get_user_by_id, get_user_by_phone, get_interactions_for_phone


def _stringify(value: Any) -> Optional[str]:
    if value is None:
        return None
    if isinstance(value, str):
        stripped = value.strip()
        return stripped or None
    return str(value)


def _status_label(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    return value.replace("_", " ").title()


def _shopify_status_to_type_and_title(
    status: Optional[str], order_name: Optional[str]
) -> Tuple[str, str]:
    normalized = (status or "").lower()
    mapping: Dict[str, Tuple[str, str]] = {
        "delivered": ("order_delivered", "Order delivered"),
        "in_transit": ("order_fulfilled", "Order in transit"),
        "out_for_delivery": ("order_fulfilled", "Out for delivery"),
        "ready_for_pickup": ("order_fulfilled", "Ready for pickup"),
        "fulfilled": ("order_fulfilled", "Order fulfilled"),
        "success": ("order_fulfilled", "Fulfillment updated"),
        "confirmed": ("order_placed", "Order confirmed"),
        "paid": ("order_placed", "Payment captured"),
        "attempted_delivery": ("order_fulfilled", "Delivery attempted"),
    }
    ev_type, title = mapping.get(normalized, ("order_placed", "Order update"))
    if order_name:
        title = f"{title} ({order_name})"
    return ev_type, title


def _extract_tracking_details(
    payload: Dict[str, Any], fulfillment: Optional[Dict[str, Any]]
) -> Dict[str, Any]:
    def _choose(key: str, plural_key: Optional[str] = None) -> Optional[str]:
        for source in (payload, fulfillment):
            if not isinstance(source, dict):
                continue
            if key in source and source[key]:
                return _stringify(source[key])
            if plural_key and plural_key in source:
                values = source[plural_key]
                if isinstance(values, list) and values:
                    return _stringify(values[0])
        return None

    company = _choose("tracking_company")
    number = _choose("tracking_number", "tracking_numbers")
    url = _choose("tracking_url", "tracking_urls")

    details: Dict[str, Any] = {}
    if company:
        details["carrier"] = company
    if number:
        details["tracking_number"] = number
    if url:
        details["tracking_url"] = url
    return details


def _extract_shopify_event(data: Dict[str, Any]) -> Tuple[str, str, Optional[str], Dict[str, Any]]:
    payload = data.get("payload")
    if not isinstance(payload, dict):
        payload = {}

    fulfillments = payload.get("fulfillments")
    fulfillment: Optional[Dict[str, Any]] = None
    if isinstance(fulfillments, list):
        for item in fulfillments:
            if isinstance(item, dict):
                fulfillment = item
                break

    shipment_status_raw = _stringify(payload.get("shipment_status"))
    if not shipment_status_raw and fulfillment:
        for key in ("shipment_status", "display_status", "status"):
            shipment_status_raw = _stringify(fulfillment.get(key))
            if shipment_status_raw:
                break

    fulfillment_status_raw = _stringify(payload.get("fulfillment_status"))
    if not fulfillment_status_raw:
        fulfillment_status_raw = _stringify(data.get("order_status"))

    financial_status_raw = _stringify(data.get("financial_status"))

    order_name = _stringify(
        payload.get("name")
        or payload.get("order_name")
        or data.get("order_name")
    )
    order_id = _stringify(
        payload.get("order_id")
        or payload.get("id")
        or data.get("order_id")
    )
    updated_at = _stringify(payload.get("updated_at"))

    primary_status = shipment_status_raw or fulfillment_status_raw or financial_status_raw
    ev_type, title = _shopify_status_to_type_and_title(primary_status, order_name)

    summary_parts: List[str] = []
    if shipment_status_raw:
        summary_parts.append(f"Shipment status: {_status_label(shipment_status_raw)}")
    if fulfillment_status_raw and (not shipment_status_raw or fulfillment_status_raw.lower() != shipment_status_raw.lower()):
        summary_parts.append(f"Fulfillment: {_status_label(fulfillment_status_raw)}")
    if financial_status_raw and financial_status_raw.lower() not in {"paid"}:
        summary_parts.append(f"Payment: {_status_label(financial_status_raw)}")

    summary = " | ".join(summary_parts) if summary_parts else "Shopify order update"

    details = {
        "order_id": order_id,
        "order_name": order_name,
        "shipment_status": _status_label(shipment_status_raw),
        "fulfillment_status": _status_label(fulfillment_status_raw),
    }
    if financial_status_raw:
        details["financial_status"] = _status_label(financial_status_raw)
    if updated_at:
        details["updated_at"] = updated_at
    details.update(_extract_tracking_details(payload, fulfillment))

    cleaned_details = {k: v for k, v in details.items() if v}
    return ev_type, title, summary, cleaned_details


def _map_interaction_to_event(row: Dict[str, Any]) -> Dict[str, Any]:
    itype = _stringify(row.get("interaction_type"))
    itype_lc = (itype or "").lower()
    ts = row.get("timestamp") or row.get("created_at")
    data = row.get("data", {}) or {}
    title = ""
    ev_type = "note"
    summary: Optional[str] = None
    recording_url: Optional[str] = None
    transcript: Optional[str] = None
    details: Dict[str, Any] = {}

    if itype_lc == "form_submitted":
        ev_type = "form_submitted"
        title = "Form submitted"
        summary = "Lead captured via campaign form"
    elif itype_lc.startswith("sms"):
        ev_type = "sms_sent"
        title = "SMS sent"
        msg = data.get("message")
        if isinstance(msg, str) and msg:
            summary = msg[:240]
    elif itype_lc in ("call_incoming", "call_outgoing"):
        ev_type = itype_lc
        title = "AI screening call (inbound)" if itype_lc == "call_incoming" else "AI call (outbound)"
    elif itype_lc == "vapi_webhook_received":
        ev_type = "webhook_received"
        title = "AI call transcript"
        summary = _stringify(data.get("call_summary")) or "Conversation transcript received"
        transcript = _stringify(data.get("call_transcript"))
        recording_url = _stringify(data.get("call_recording_url"))
        for key in ("call_duration", "call_started_at", "call_ended_at", "call_ended_reason"):
            value = _stringify(data.get(key))
            if value:
                details[key] = value
        call_messages = data.get("call_messages")
        if isinstance(call_messages, list):
            details["message_count"] = len(call_messages)
    elif itype_lc == "webhook_received":
        ev_type = "webhook_received"
        title = "Webhook received"
        webhook_type = _stringify(data.get("webhook_type"))
        if webhook_type:
            summary = webhook_type
    elif itype_lc == "stage_updated":
        ev_type = "stage_updated"
        title = "Stage updated"
        new_stage = _stringify(data.get("new_stage"))
        prev = _stringify(data.get("previous_stage"))
        if new_stage:
            summary = f"{prev or ''} -> {new_stage}".strip()
    elif "shopify" in itype_lc:
        ev_type, title, summary, shopify_details = _extract_shopify_event(data)
        details.update(shopify_details)
    else:
        ev_type = "note"
        title = itype or "Event"

    event: Dict[str, Any] = {
        "id": row.get("interaction_id") or f"evt-{ts}-{itype_lc}",
        "type": ev_type,
        "timestamp": ts,
        "title": title or (itype or "Event"),
    }
    if summary:
        event["summary"] = summary
    if recording_url:
        event["recording_url"] = recording_url
    if transcript:
        event["transcript"] = transcript
    if details:
        event["details"] = details

    return event


def build_timeline_for_customer(customer_id: str) -> List[Dict[str, Any]]:
    user = get_user_by_id(customer_id)
    phone = None
    if user:
        phone = user.phone_number
    else:
        up = get_user_by_phone(customer_id)
        if up:
            phone = up.phone_number
    if not phone:
        return []

    interactions = get_interactions_for_phone(phone)
    events = [_map_interaction_to_event(it.raw) for it in interactions]
    events.sort(key=lambda e: (e.get("timestamp") or ""))
    return events
