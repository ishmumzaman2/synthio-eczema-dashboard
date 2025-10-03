# Backend Plan (FastAPI) – SynthioLabs Campaign Dashboard

Note by Ishmum Zaman — Added this backend plan (plan layed out by chatgpt 5 codex) to outline FastAPI architecture, endpoints, and data processing needed for the dashboard and CRM.
Why: Provide a concrete, step-by-step roadmap before coding the backend so the frontend can switch over cleanly.
Purpose: Serve funnel metrics and per-customer timelines from Users/Interactions data with minimal churn to the UI.

This document outlines the end‑to‑end backend plan to power the Dashboard funnel and CRM (list + per‑customer timeline) from Users and Interactions data.

## Objectives
- Funnel data: serve nodes/edges and counts per time window.
- CRM data: serve a paginated customer list and a detailed, chronological timeline per customer.
- Contract‑first: match the existing frontend shapes for a drop‑in swap.

## Architecture
- Stack: FastAPI + Pydantic; Python data processing (pandas optional).
- Layout:
  - `backend/app/main.py`: app, routes, CORS, startup.
  - `backend/app/schemas.py`: Pydantic response models.
  - `backend/app/routes/{funnel,customers}.py`: API routers.
  - `backend/app/repositories/`: file loaders/normalizers.
  - `backend/app/services/`: mapping, stages, metrics, timelines.
  - `backend/app/utils/`: time windows, settings, phone normalization.
  - `backend/data/`: local data files (`users.json`, `interactions.json`) – not public.
- Config: env‑driven file paths, timezone (UTC), allowed origins.

## Data Inputs
- Users: `user_id`, `phone_number`, name, email, address, created_at, zip, `current_stage` (ignore; recompute).
- Interactions: `user_id` or `phone_number`, `interaction_type`, `timestamp`, `status`, `data` (JSON: transcripts/order payloads etc.).
- Join key: prefer `user_id`; fallback to normalized E.164 `phone_number`.

## Canonical Event Types
- Calls: `call_incoming`, `call_outgoing`, `ai_screening`.
- Messaging: `sms_sent`, `sms_received`.
- Orders: `order_placed`, `order_fulfilled`, `order_delivered` (from `shopify_webhook_*`).
- System: `webhook_received` (transcripts), `stage_updated`, `form_submitted`, `note`.
- Map all raw `interaction_type` values to these in one place.

## Stage Derivation (Customer status)
- Example precedence (confirm with PM):
  1) `order_delivered` → `sample_delivered`
  2) `order_fulfilled` → `sample_shipped`
  3) `order_placed` → `order_placed`
  4) Positive `ai_screening` outcome → `screened`
  5) `form_submitted` → `form_submitted`
  6) Otherwise: `no_action`/`lost` if stalled after N days or explicit `stage_updated`.
- `last_contacted`: max timestamp among call/SMS/webhook/order events.

## Time Windows (UTC)
- `yesterday` (last 24h), `last_3_days`, `last_week` (7 days), `last_month` (30 days), `overall`.
- Count methodology (to confirm): unique customers who reached a stage within the window.

## API Design
- `GET /api/health` → `{ ok: true }`.
- `GET /api/funnel/structure` → mirrors current structure JSON.
- `GET /api/funnel/metrics?range=overall|last_week|...` → returns timestamp, filters, card_metrics, and counts keyed by node id for the requested range.
- `GET /api/customers?search=&status=&page=1&per_page=25` → items[], total, page, per_page.
- `GET /api/customers/{id}` → summary (name, screening_result, current_status, last_contacted).
- `GET /api/customers/{id}/timeline` → ordered events: id, type, timestamp, title, summary, optional transcript/recording_url/details.

## Implementation Steps
1) Scaffolding
- Create `backend/app/{routes,services,repositories,utils}` and `backend/data/`.
- Add `requirements.txt` (fastapi, uvicorn, pydantic, python-dateutil, phonenumbers-lite).
- Implement `main.py` with CORS for `http://localhost:5173`.

2) Settings & Startup
- `utils/settings.py`: env vars for file paths/timezone/origins.
- App startup: load users/interactions into memory; build indices.

3) Loaders (repositories)
- `load_users(path)` / `load_interactions(path)`: parse JSON/CSV, coerce timestamps (aware UTC), normalize phone numbers, validate required fields.
- Build `interactions_by_user[user_key]` sorted by timestamp.

4) Mapping & Helpers (services/utils)
- `mapping.py`: raw → canonical event types; extract transcript/order details from payloads; build human titles/summaries.
- `time_windows.py`: compute window boundaries.

5) Stages (services/stages.py)
- `derive_stage(user_interactions)`; `derive_screening_result(user_interactions)`; `last_contacted(user_interactions)`.

6) Timeline (services/timeline.py)
- `build_timeline(user_interactions)` → frontend event shape; ensure ascending order; dedupe.

7) Metrics (services/metrics.py)
- For each window, compute unique customers reaching each node id; return counts object.
- Keep `card_metrics` descriptor static alongside.

8) Schemas (schemas.py)
- Pydantic models for FunnelStructure, MetricsResponse, CustomerSummary, TimelineEvent, PaginatedCustomers.

9) Routes
- `routes/funnel.py`: `/api/funnel/structure`, `/api/funnel/metrics`.
- `routes/customers.py`: `/api/customers`, `/api/customers/{id}`, `/api/customers/{id}/timeline`.

10) Error Handling & Validation
- 404 for unknown `id`; 422 for invalid params; avoid logging PII.

11) Performance & Caching
- Cache parsed datasets and precomputed metrics; optional reload endpoint.

12) Security
- Dev CORS only; plan auth (basic/JWT) before client access.

13) Deployment
- Run with `uvicorn backend.app.main:app --reload` locally.
- Containerize or deploy (Render/Fly/EC2). Env‑driven data paths. Add `/api/health`.

## Data Contracts (Frontend Alignment)
- Funnel metrics: same shape as current `public/data/workflow-metrics.json`, but server filters by `range`.
- Timeline events: match `TimelineEvent` in `src/types.ts`.
- Customers list: id, name, screening_result.value, current_status.value, last_contacted.timestamp.

## Testing & Validation
- Spot‑check a few users: derived stage, last_contacted, timeline order/types.
- Metrics sanity: monotonicity across funnel stages; conversion rates match frontend.
- Window boundaries: events fall into expected ranges.

## Open Questions (Confirm with PM)
- Exact funnel node names/edges for client view (use current prototype?).
- Time window definitions (UTC vs local, rolling vs calendar).
- Screening result source of truth (from screening payload vs stage updates).
- Should counts be unique users per stage or event counts?

---
Last updated: YYYY‑MM‑DD
