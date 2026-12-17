# Architecture & Implementation Walkthrough

This guide explains how each layer of **OpsPulse** works so you can walk through any file during technical interviews.

## 1. Backend Architecture (`server/src/`)

- **`app.js` vs `server.js` separation**: `createApp()` builds the Express application without binding a port. `server.js` connects MongoDB and calls `app.listen()`. This allows Supertest in `tests/api.test.js` to execute full HTTP integration tests directly against the Express app without port conflicts.
- **Database Connection (`config/db.js`)**:
  - Uses `MONGO_URI` (MongoDB Atlas or local `mongod`) by default.
  - Supports `--in-memory` / `USE_IN_MEMORY_DB=true` for zero-dependency evaluation and automated tests via `mongodb-memory-server`.
  - Listens for `SIGINT`/`SIGTERM` in `server.js` to close the HTTP server and disconnect Mongoose cleanly.
- **Schemas (`models/Incident.js` & `models/Runbook.js`)**:
  - `Incident` stores embedded `timeline` subdocuments (append-only audit log of creation, status/severity changes, runbook links, and responder notes) plus an `ObjectId` reference (`runbook`) to `Runbook`.
  - `Runbook` validates at least one non-empty remediation step and normalizes `tags` to lowercase unique values.
  - Compound indexes on `{ status, severity, createdAt }` and `{ service, category }` keep filtered queries fast.
- **Error Handling (`middleware/validateObjectId.js` & `middleware/errorHandler.js`)**:
  - `validateObjectId('id')` rejects malformed Mongo IDs early with `400 INVALID_ID`.
  - `errorHandler` maps `AppError`, Mongoose `ValidationError`, `CastError`, malformed JSON, and duplicate key errors (`11000`) into a consistent `{ success: false, error: { code, message, details } }` envelope.
- **KPI Aggregation (`incidentController.js` -> `getIncidentStats`)**:
  - Uses a single `$facet` aggregation pipeline to compute total incidents, active vs. resolved counts, active `SEV1`/`SEV2` count, and average resolution duration (`resolvedAt - createdAt`) in minutes.

## 2. Frontend Architecture (`client/src/`)

- **API Client (`api/client.js`)**: `requestJson()` sets JSON headers, unwraps `{ success, data }`, and throws `ApiError` with backend error details when `!response.ok`.
- **State & Data Flow (`App.jsx`)**:
  - `refreshData()` fetches `/api/health`, `/api/incidents/stats`, `/api/incidents`, and `/api/runbooks` in parallel using `Promise.all`.
  - Filter changes (`status`, `severity`, `q` for incidents; `category`, `q` for runbooks) trigger re-fetches against the backend query endpoints.
- **Modals & Workflows**:
  - `IncidentFormModal` performs client-side field validation before `POST /api/incidents` and supports pre-filling from a Runbook card.
  - `IncidentDetailModal` fetches populated incident + runbook details, allows one-click workflow transitions (`OPEN` → `INVESTIGATING` → `MITIGATED` → `RESOLVED`), severity escalation, RCA/resolution editing, posting timeline notes, and interactive step checkoff.
