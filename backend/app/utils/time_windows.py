from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Dict, Tuple


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def window_bounds() -> Dict[str, Tuple[datetime, datetime]]:
    end = now_utc()
    return {
        "yesterday": (end - timedelta(days=1), end),
        "last_3_days": (end - timedelta(days=3), end),
        "last_week": (end - timedelta(days=7), end),
        "last_month": (end - timedelta(days=30), end),
        "overall": (datetime.min.replace(tzinfo=timezone.utc), end),
    }

