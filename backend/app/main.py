"""
Note by Ishmum Zaman —
Minimal FastAPI skeleton with CORS and a health check to support the frontend during development.
Why: Establish a running backend baseline and endpoint namespace (/api/*) before adding loaders and business logic.
Purpose: Verify server runs, CORS is configured for Vite (localhost:5173), and provide a place to add routes next.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .schemas import Health
from .utils.settings import get_settings
from .routes import funnel as funnel_routes
from .routes import customers as customers_routes
from .services.state import initialize_store


settings = get_settings()

app = FastAPI(title="SynthioLabs API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=Health)
def health() -> Health:
    return Health(ok=True)

# Include routers (stubbed to serve static JSON for now)
app.include_router(funnel_routes.router)
app.include_router(customers_routes.router)


@app.on_event("startup")
def on_startup() -> None:
    # Load users/interactions into memory so services can build timelines
    initialize_store()
