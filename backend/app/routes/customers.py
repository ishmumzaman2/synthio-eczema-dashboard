"""
Customers routes: serve list and per-customer timeline from existing static JSON for now.
"""

from __future__ import annotations

import json
from fastapi import APIRouter, HTTPException

from ..utils.static_data import path_crm, path_timeline
from ..services.timeline import build_timeline_for_customer
from ..services.customers import get_customers_list


router = APIRouter(prefix="/api", tags=["customers"])


@router.get("/customers")
def list_customers():
    # Build from Users + Interactions; no pagination yet.
    return get_customers_list()


@router.get("/customers/{customer_id}")
def get_customer(customer_id: str):
    p = path_crm()
    if not p.exists():
        raise HTTPException(status_code=404, detail="crm.json not found")
    data = json.loads(p.read_text(encoding="utf-8"))
    customers = data.get("customers", [])
    for c in customers:
        if c.get("id") == customer_id:
            # Return the same shape as list items for now.
            return c
    raise HTTPException(status_code=404, detail="customer not found")


@router.get("/customers/{customer_id}/timeline")
def get_customer_timeline(customer_id: str):
    # Try to build from interactions first
    events = build_timeline_for_customer(customer_id)
    if events:
        return {"customer_id": customer_id, "events": events}

    # Fallback to static file
    p = path_timeline(customer_id)
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    raise HTTPException(status_code=404, detail="timeline not found for customer")
