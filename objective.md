# SynthioLabs Campaign Dashboard – Objectives

This document captures the agreed goals, scope, and next steps for the eczema campaign dashboard and CRM. It summarizes the repo, the data you shared, and the desired product behavior from the transcript with Raj.

## Context
- Campaign runs a freebie funnel for eczema patients via LinkedIn/Reddit → form → AI screening call → sample shipments → weekly AI follow‑ups → reviews → potential subscription.
- We need a client‑facing dashboard (funnel view + metrics) and a CRM with per‑customer timelines.
- Data provided as two CSVs (Users and Interactions). JSON exports in the repo are for reference and prototyping.

## Primary Objectives
- Dashboard: Visual funnel/flowchart for the 6‑week journey with counts per stage and time filters.
- CRM: Customer list with screening result, last contacted, current status; drill‑down timeline of all interactions.
- Backend: Lightweight FastAPI service that ingests the CSVs, derives stages/metrics, and serves the frontend.
- Delivery: Functional wireframe suitable for sharing with clients within 1–2 weeks; add auth before external sharing.

## Data Sources
- Users table (CSV): user_id, phone_number, name, email, address, created_at, current_stage (ignore; recompute), zip, etc.
- Interactions table (CSV): user_id or phone_number, interaction_type, timestamp, status, data (JSON payload: transcripts, order/webhook details), etc.
- Key: Prefer `user_id`; if missing, normalize `phone_number` (E.164) for joins.
- Reference artifacts in repo: `SynthioSoteriBackendUsersTable (1).json`, `SynthioSoteriBackendInteractionsTable (2).json` (large), and smaller prototype JSON under `public/data/`.

## Funnel Structure (Proposed)
Node IDs and labels (based on current prototype):
- `intake_form` – Intake form filled (start)
- `ai_screening` – AI screening call (process)
- `sample_1_shipped` – Sample #1 shipped (process)
- `no_action` – No further action (end)
- `text_checkin_1a` – Text/call check‑in #1 (process)
- `text_checkin_2a` – Text/call check‑in #2 (process)
- `ai_review_1` – AI call for product review (action)
- `sample_2_shipped` – Sample #2 shipped (process)
- `text_checkin_1b` – Text/call check‑in #1 (process)
- `text_checkin_2b` – Text/call check‑in #2 (process)
- `ai_review_2` – AI call for product review (action)
- `promo_text` – Text with promo code for subscription (process)
- `subscribing` – Subscribing customer (success)
- `lost_customer` – Lost customer (end)

Connections follow the funnel progression and include exit paths (e.g., to `no_action` / `lost_customer`).

## Metrics & Filters
- Time windows: `yesterday`, `last_3_days`, `last_week`, `last_month`, `overall` (confirm timezone/definitions).
- For each window: counts per node/stage and derived metrics (conversion rates, drop‑offs).
- KPI cards: Configurable list (e.g., Intake Forms, AI Screenings, Samples Shipped, Reviews).

## Customer CRM
- List: Searchable by name; filter by status. Columns: Name, Screening Result, Last Contacted, Current Status, Actions (View Details).
- Detail: Two tabs
  - Overview: Summary, key attributes, review status, and a short narrative/markdown call summary.
  - Timeline: Chronological events (form, AI calls with transcripts, SMS, order placed/fulfilled/delivered, follow‑ups), with metadata and links to recordings where available.

## Backend (FastAPI) Deliverables
- Ingestion: Load Users + Interactions CSV on startup; validate types; parse `data` JSON.
- Stage derivation: Compute each user’s current stage deterministically from their interaction history.
- Metrics: Aggregate counts per stage for each time window (rolling windows; confirm definitions) and compute conversion rates.
- Endpoints (initial):
  - `GET /api/funnel/structure` → nodes + edges (can mirror the prototype structure above)
  - `GET /api/funnel/metrics?range=overall|last_week|...` → counts keyed by node id + KPI card config
  - `GET /api/customers?search=&status=&page=&per_page=` → list view data
  - `GET /api/customers/{id}` → customer summary (screening result, current status, last contacted)
  - `GET /api/customers/{id}/timeline` → ordered interaction events (with transcripts/order info)
- Cross‑cutting: CORS for dev (`http://localhost:5173`), env‑driven CSV paths, simple in‑memory cache (or SQLite) with hot reload option.

## Frontend Integration
- Replace static fetches in `Dashboard` and `CRM` with API calls; maintain current UI/UX.
- Keep React Flow funnel visualization and conversion/drop‑off calculations client‑side using API data.
- Add robust loading/error states; clean up encoding artifacts observed in sample JSON (e.g., replacement characters in markdown).
- Optional: Sanitize markdown before rendering if any content is untrusted.

## Security & Privacy
- PII care: Limit exposure of addresses/emails; no sensitive data in logs.
- Auth: Add basic auth/JWT before client sharing.
- CORS: Restrictive in prod; permissive for local dev.

## Deployment
- Backend: Containerize; env vars for CSV locations; health endpoint; deploy (e.g., Render/Fly/EC2).
- Frontend: Vite static build; configure API base URL via `VITE_API_BASE`; host on Netlify/Vercel/S3.

## Open Questions (for Raj)
- Final CSV schemas and canonical `interaction_type` list.
- Ground‑truth mapping: interaction → canonical stage; confirm funnel node names/edges used for clients.
- Time window rules: UTC vs. local; rolling vs. calendar.
- Transcript handling: show raw vs. summarized; any redactions required?
- Status taxonomy: values for screening/current status; how to compute "last contacted".
- Authentication approach for client access.

## Milestones & Check‑ins
- Day 1–2: FastAPI skeleton, CSV loaders, stage logic draft, metrics for one window.
- Day 3: Customer list + timeline endpoints, wire Dashboard to API.
- Day 4: Wire CRM to API, polish loading/error states, validate metrics, prepare demo build.
- Next Monday: Review demo, confirm mapping/metrics, plan auth/deployment.

---
Last updated: YYYY‑MM‑DD (update as scope evolves)
# SynthioLabs Campaign Dashboard – Objectives

Note by Ishmum Zaman — Added this objectives document to capture frontend goals (funnel dashboard + CRM) and high-level scope.
Why: Keep a durable reference for requirements and priorities shared with the manager.
Purpose: Guide day-to-day implementation and align the team on deliverables and constraints.
