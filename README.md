# OpsPulse — Cloud Incident & Runbook Tracker

> A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application built for DevOps and SRE teams to log production cloud incidents, manage incident lifecycle workflows, maintain reusable remediation runbooks, and track resolution metrics.

---

## 1. Project Overview & Problem Statement

During production outages, engineering teams often lose critical minutes searching scattered docs for recovery steps while simultaneously trying to track incident status, root cause, and timeline updates in chat threads.

**OpsPulse** solves this by uniting **Incident Management** and **DevOps Runbooks** in a single operational console:
- On-call engineers can log incidents with severity (`SEV1`–`SEV4`), affected service, and assignee.
- Each incident can be linked directly to a standardized **Runbook**, displaying an interactive remediation checklist right inside the incident triage view.
- Every status transition (`OPEN` → `INVESTIGATING` → `MITIGATED` → `RESOLVED`) and responder note is recorded automatically in an auditable incident timeline, feeding real-time KPI metrics.

---

## 2. Features & Functionality

### Incident Management
- **Create & Triage Incidents**: Log incidents with title, affected service, severity (`SEV1`–`SEV4`), status, assignee, summary, and optional linked runbook.
- **Workflow Transitions & Audit Timeline**: Transition incidents across `OPEN`, `INVESTIGATING`, `MITIGATED`, and `RESOLVED` (with automatic `resolvedAt` timestamping and timeline audit events).
- **Live Investigation Notes**: Add responder updates to the incident timeline and record Root Cause Analysis (RCA) and Resolution Notes.
- **Search & Multi-Filter**: Filter incidents by status, severity, or keyword across title, service, summary, and assignee.
- **Aggregated KPI Dashboard**: Live MongoDB aggregation pipeline computing active incidents, critical (`SEV1`/`SEV2`) active count, resolved count, and average resolution time.

### DevOps Runbook Library
- **Create, Edit & Delete Runbooks**: Manage reusable playbooks with target service, category (`Database`, `Kubernetes`, `Networking`, `CI/CD`, `Auth`, `Storage`, `General`), ordered steps, tags, and owner.
- **Interactive Triage Checklist**: Check off linked runbook steps side-by-side while investigating an incident.
- **One-Click Incident Creation**: Launch a pre-filled incident report directly from any runbook card.
- **Referential Integrity**: Deleting a runbook automatically unlinks it from any referencing incidents (`runbook: null`) instead of leaving broken references.

### Reliability, Validation & Error Handling
- Mongoose schema validation, ObjectId validation middleware, and centralized Express error handling returning structured JSON errors (`VALIDATION_ERROR`, `INVALID_ID`, `*_NOT_FOUND`).
- Client-side form validation with inline field error messages, loading states, confirmation dialogs for destructive actions, and live `/api/health` database connectivity indicator.

---

## 3. Technologies Used

| Layer | Technology |
| --- | --- |
| **Database** | MongoDB + Mongoose ODM (`mongodb-memory-server` for automated tests & optional zero-config evaluation) |
| **Backend** | Node.js, Express.js, Helmet, CORS, Morgan, dotenv |
| **Frontend** | React 18, Vite, Lucide React, CSS3 |
| **Testing** | Vitest, Supertest, React Testing Library, jsdom |
| **AI Tooling** | Code0 VS Code Extension (`frigga.code0`) |

---

## 4. Application Architecture

```text
┌───────────────────────────┐        HTTP / JSON (/api/*)        ┌──────────────────────────────┐
│   React + Vite Frontend   │ ─────────────────────────────────► │   Express.js REST API        │
│   (client/)               │                                    │   (server/)                  │
│                           │ ◄───────────────────────────────── │                              │
│  - StatsGrid              │        { success, data / error }   │  - Routes & ObjectId Guard   │
│  - IncidentTable & Modals │                                    │  - Controllers               │
│  - RunbookList & Editor   │                                    │  - Centralized Error Handler │
└───────────────────────────┘                                    └──────────────┬───────────────┘
                                                                                │ Mongoose ODM
                                                                                ▼
                                                                 ┌──────────────────────────────┐
                                                                 │   MongoDB Database           │
                                                                 │   - incidents                │
                                                                 │   - runbooks                 │
                                                                 └──────────────────────────────┘
```

### Project Structure

```text
cloud-incident-runbook-tracker/
├── client/
│   ├── src/
│   │   ├── api/                # Fetch wrapper & incident/runbook API clients
│   │   ├── components/         # Common, Layout, Stats, Incidents, Runbooks UI components
│   │   ├── constants/          # Severity, status, and category metadata
│   │   ├── styles/app.css      # Responsive operations console styling
│   │   ├── tests/              # React Testing Library unit/integration tests
│   │   └── utils/              # Time and duration formatters
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/             # Environment config and MongoDB connection manager
│   │   ├── controllers/        # Business logic for incidents and runbooks
│   │   ├── middleware/         # ObjectId validation and centralized error handler
│   │   ├── models/             # Mongoose Incident and Runbook schemas
│   │   ├── routes/             # Express route definitions (/api/health, /incidents, /runbooks)
│   │   ├── seed/               # Idempotent sample DevOps data seeder
│   │   ├── utils/              # Operational AppError class
│   │   ├── app.js              # Express app factory (exported for Supertest)
│   │   └── server.js           # Server bootstrap & graceful shutdown
│   ├── tests/                  # Supertest + mongodb-memory-server API integration tests
│   └── package.json
├── package.json                # Convenience scripts for client & server
└── README.md
```

### REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API uptime & MongoDB connection state |
| `GET` | `/api/incidents/stats` | Aggregated incident KPI metrics |
| `GET` | `/api/incidents` | List incidents (supports `status`, `severity`, `service`, `q`) |
| `POST` | `/api/incidents` | Create a new incident |
| `GET` | `/api/incidents/:id` | Get full incident details with populated runbook |
| `PATCH` | `/api/incidents/:id` | Update fields, link runbook, or transition status |
| `POST` | `/api/incidents/:id/timeline` | Append a responder note to the incident timeline |
| `DELETE` | `/api/incidents/:id` | Delete an incident |
| `GET` | `/api/runbooks` | List runbooks (supports `category`, `service`, `q`) |
| `POST` | `/api/runbooks` | Create a new runbook |
| `GET` | `/api/runbooks/:id` | Get runbook details & linked incident count |
| `PATCH` | `/api/runbooks/:id` | Update a runbook |
| `DELETE` | `/api/runbooks/:id` | Delete a runbook and unlink referencing incidents |

---

## 5. Setup & Installation Instructions

### Prerequisites
- **Node.js** v18+ (tested on Node v24) and **npm**
- **MongoDB** (either a [MongoDB Atlas](https://www.mongodb.com/atlas) connection string or a local `mongod` instance)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/AmitPilkhwal20/cloud-incident-runbook-tracker.git
   cd cloud-incident-runbook-tracker
   ```

2. Install dependencies for both backend and frontend:
   ```bash
   npm run install:all
   ```

3. Configure environment variables:
   ```bash
   cp server/.env.example server/.env
   ```
   Update `server/.env` with your MongoDB connection string:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/incident_tracker?retryWrites=true&w=majority
   CLIENT_ORIGIN=http://localhost:5173
   ```

4. *(Optional)* Seed sample DevOps runbooks and incidents into MongoDB:
   ```bash
   npm run seed
   ```

---

## 6. Instructions to Run & Test

### Run in Development Mode
Open two terminals from the project root:

- **Terminal 1 — Backend API (`http://localhost:5000`)**
  ```bash
  npm run dev:server
  ```
  > **Note for quick local evaluation without an external MongoDB server:** You can run `npm run dev:server:memory` to start the API with an ephemeral `mongodb-memory-server` instance auto-seeded with sample data.

- **Terminal 2 — Frontend UI (`http://localhost:5173`)**
  ```bash
  npm run dev:client
  ```

### Run Automated Tests & Production Build

- **Backend Integration Tests** (Vitest + Supertest + `mongodb-memory-server`):
  ```bash
  npm run test:server
  ```
- **Frontend Component Tests** (Vitest + React Testing Library):
  ```bash
  npm run test:client
  ```
- **Frontend Production Build**:
  ```bash
  npm run build:client
  ```

---

## 7. Screenshots & Demonstration

> **[Add your screenshots or short demo GIF/link here before final submission]**
> - `docs/screenshots/incidents-dashboard.png` — Incidents table, KPI strip, and filters
> - `docs/screenshots/incident-detail-runbook.png` — Split triage modal with timeline and runbook checklist
> - `docs/screenshots/runbooks-library.png` — Runbook cards and creation form

---

## 8. AI Development Experience (Code0 VS Code Extension)

> **[Complete this section after running Code0 (`frigga.code0`) in VS Code on this repository so every entry reflects your genuine hands-on verification.]**

### Overview of Using Code0
*(Explain how you installed `frigga.code0` in VS Code and used it alongside your own engineering review for code understanding, refactoring, testing, or debugging.)*

### 9. Specific Tasks Completed with Code0 (3–5 Activities)

1. **Task 1 — API & Schema Review (`server/src/models/Incident.js`, `server/src/controllers/incidentController.js`)**
   - **How Code0 helped:** *(Describe the prompt/explanation Code0 gave you for status transitions, `resolvedAt` handling, and MongoDB aggregation.)*
   - **Independent verification:** *(Explain what you checked manually—e.g., reopening a `RESOLVED` incident clears `resolvedAt` to `null` and running `npm run test:server`.)*
   - **Final outcome:** *(Confirm the verified behavior.)*

2. **Task 2 — Error Handling & Validation Edge Cases (`server/src/middleware/errorHandler.js`)**
   - **How Code0 helped:** *(Describe using Code0 to review/extend validation or error edge cases such as malformed JSON or invalid ObjectIds.)*
   - **Independent verification:** *(Explain testing with invalid IDs and malformed payloads via Supertest or curl/Postman.)*
   - **Final outcome:** *(Confirm structured `400`/`404` responses.)*

3. **Task 3 — Frontend Component & Workflow Enhancement (`client/src/components/`)**
   - **How Code0 helped:** *(Describe using Code0 to explain, refine, or extend a React component such as `IncidentDetailModal.jsx` or adding a UI improvement.)*
   - **Independent verification:** *(Explain testing the workflow in the browser and running `npm run test:client`.)*
   - **Final outcome:** *(Confirm UI behavior and passing tests.)*

4. **Task 4 — Test Coverage & Debugging (`server/tests/api.test.js`, `client/src/tests/App.test.jsx`)**
   - **How Code0 helped:** *(Describe using Code0 to design or expand an extra test case—e.g., testing runbook deletion unlinking or filter queries.)*
   - **Independent verification:** *(Explain running the test suite before and after to confirm the assertion genuinely catches regressions.)*
   - **Final outcome:** *(Confirm all test suites pass.)*

---

## Known Limitations

- **No Authentication / Multi-User RBAC**: Assignee and timeline author fields are free-text inputs without user login or role-based permissions.
- **No Real-Time WebSocket Push**: Updates are refreshed on user actions rather than pushed over WebSockets/SSE across concurrent browser tabs.
- **Local Checklist State**: Checking off runbook steps inside the incident detail view is stored in component UI state for triage convenience rather than persisted per-incident in MongoDB.
- **No Pagination**: Incident and runbook lists load all matching documents at once, which is suitable for small/medium teams but would need cursor/offset pagination at large scale.
