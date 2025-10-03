"""
Utilities to access the existing static JSON under the frontend's
public/data directory so we can stub backend endpoints without duplicating files.
"""

from __future__ import annotations

from pathlib import Path


def repo_root() -> Path:
    # backend/app/utils/static_data.py -> repo root is parents[3]
    # utils -> app -> backend -> root
    return Path(__file__).resolve().parents[3]


def public_data_dir() -> Path:
    return repo_root() / "public" / "data"


def path_workflow_structure() -> Path:
    return public_data_dir() / "workflow-structure.json"


def path_workflow_metrics() -> Path:
    return public_data_dir() / "workflow-metrics.json"


def path_crm() -> Path:
    return public_data_dir() / "crm.json"


def path_timeline(customer_id: str) -> Path:
    return public_data_dir() / "timeline" / f"{customer_id}.json"

