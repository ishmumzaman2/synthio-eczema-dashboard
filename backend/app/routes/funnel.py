"""
Funnel routes: serve structure and metrics from existing static JSON for now.
"""

from __future__ import annotations

import json
from fastapi import APIRouter, HTTPException

from ..utils.static_data import path_workflow_structure, path_workflow_metrics
from ..services.metrics import compute_metrics


router = APIRouter(prefix="/api/funnel", tags=["funnel"])


@router.get("/structure")
def get_structure():
    p = path_workflow_structure()
    if not p.exists():
        raise HTTPException(status_code=404, detail="workflow-structure.json not found")
    return json.loads(p.read_text(encoding="utf-8"))


@router.get("/metrics")
def get_metrics(range: str | None = None):
    """
    Compute live metrics from interactions. Returns the same shape as the
    static file (filters, card_metrics, data for all ranges). The optional
    'range' is currently ignored by the frontend, which selects client-side.
    """
    try:
        return compute_metrics()
    except Exception:
        # Fallback to static if anything goes wrong
        p = path_workflow_metrics()
        if not p.exists():
            raise HTTPException(status_code=500, detail="metrics unavailable")
        return json.loads(p.read_text(encoding="utf-8"))
