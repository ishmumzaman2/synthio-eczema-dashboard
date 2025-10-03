"""
Note by Ishmum Zaman —
Placeholder Pydantic schemas module. Starts with Health and will expand with
Funnel/Customer/Timeline models as endpoints are added.
"""

from pydantic import BaseModel


class Health(BaseModel):
    ok: bool = True

