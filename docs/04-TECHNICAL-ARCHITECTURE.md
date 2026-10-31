# ATITHI – Technical Architecture

**Document type:** Backend architecture and design documentation
**Stage:** 1 – Backend Foundation and MongoDB Architecture
**Date:** 30 October 2026

---

## 1. Architecture Decisions

### 1.1 Module system
The project uses ES modules (`"type": "module"` in `package.json`). The previous `server/index.js` used CommonJS `require()` which was incompatible. The entire backend has been standardized on ES module `import`/`export` syntax.

### 1.2 Frontend / backend separation
The React frontend and Express backend are separate processes:
- **Frontend** — Vite dev server (`npm run dev`) or static production build (`npm run build`). Still uses `localStorage` for data; not migrated yet.
- **Backend** — Express API (`npm run server` or `npm start`) on port 3001. Connects to MongoDB Atlas.

The frontend does not yet call the backend. This is intentional — Stage 1 establishes the foundation only. Frontend migration is a later stage.

### 1.3 Database choice
MongoDB Atlas with Mongoose ODM, as specified. No Supabase is used.

### 1.4 Honest disconnection
When `MONGODB_URI` is absent, the backend starts but reports `not_ready` on the readiness endpoint. No fake success responses are returned.

---

## 2. Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | React + TypeScript + Vite | 18.3 / 5.4 |
| Backend | Node.js + Express | 4.19 |
| Database | MongoDB Atlas | — |
| ODM | Mongoose | 9.x |
| Validation | Zod | 4.x |
| Environment | dotenv | 18.x |
| Real-time (planned) | Socket.IO | future stage |

---

## 3. Backend Directory Structure

```
server/
  config/
    env.js            # Environment variable loader
    database.js        # MongoDB connection manager
  models/
    User.js            # Admin / Resident / Guard accounts
    Flat.js            # Society flats (wing + flatNumber)
    Gate.js            # Society gates
    VisitorPass.js     # One-time visitor PIN passes
    RecurringPass.js   # Recurring domestic staff passes
    EntryLog.js        # Visitor entry/exit records
    SosAlert.js        # Emergency SOS alerts
  middleware/
    errorMiddleware.js # 404 + error JSON handlers
  routes/
    health.routes.js   # /health, /api/health/live, /api/health/ready
  utils/
    ApiError.js        # Operational error class
    logger.js          # Lightweight console logger
  app.js               # Express app configuration
  index.js             # Server bootstrap + DB connect + graceful shutdown
```

---

## 4. Frontend / Backend Communication

Currently the frontend and backend are independent. When wired together (future stage), the frontend will make HTTP requests to the Express API:

```
Browser → fetch() → Express API (port 3001) → Mongoose → MongoDB Atlas
```

CORS is configured via `CORS_ORIGIN` env var. The Express app parses JSON bodies. All API routes are prefixed with `/api`. The health endpoint is at `/health` (no prefix).

---

## 5. MongoDB Connection Design

`server/config/database.js` manages the connection:

- **Connection** — `mongoose.connect()` with `serverSelectionTimeoutMS: 10000`. Returns `true` on success, `false` on failure.
- **Event listeners** — `connected`, `error`, `disconnected` events are logged and tracked via an `isConnected` flag.
- **Readiness check** — `isDatabaseConnected()` returns `true` only when `isConnected` is true and `mongoose.connection.readyState === 1`.
- **Graceful shutdown** — `SIGTERM`/`SIGINT` handlers close the HTTP server then disconnect Mongoose.
- **No URI** — If `MONGODB_URI` is unset, the server starts with a warning and the readiness endpoint returns 503.

---

## 6. Data Entities and Relationships

```
User
  ├── role: ADMIN | RESIDENT | GUARD
  ├── flatId → Flat (for RESIDENT)
  ├── assignedGateIds → Gate[] (for GUARD)
  └── passwordHash (never plaintext)

Flat
  ├── wing + flatNumber (unique compound index)
  └── residentIds → User[]

Gate
  ├── code (unique)
  └── isActive

VisitorPass
  ├── residentId → User
  ├── pinDigest (hashed PIN, never plaintext)
  ├── status: ACTIVE | USED | EXPIRED | REVOKED
  ├── verifiedBy → User (guard)
  └── gateId → Gate

RecurringPass
  ├── residentId → User
  ├── status: ACTIVE | SUSPENDED | EXPIRED
  └── validFrom / validUntil

EntryLog
  ├── residentId → User
  ├── passId → VisitorPass (nullable for walk-ins)
  ├── guardId → User
  ├── gateId → Gate
  ├── decision: APPROVED | REJECTED | PENDING
  └── entryAt / exitAt

SosAlert
  ├── residentId → User
  ├── acknowledgedBy → User
  └── status: OPEN | ACKNOWLEDGED | RESOLVED
```

### Indexes
- User: `{ role, isActive }` for role-based queries
- Flat: `{ wing, flatNumber }` unique compound
- VisitorPass: `{ residentId }`, `{ status, expiresAt }`
- RecurringPass: `{ residentId }`, `{ status }`
- EntryLog: `{ residentId, entryAt }`, `{ guardId, entryAt }`, `{ gateId }`
- SosAlert: `{ residentId }`, `{ status }`

### Security notes
- `passwordHash` is stripped from JSON responses via `toJSON` transform.
- `pinDigest` is stripped from VisitorPass JSON responses.
- No PIN is ever stored in plaintext; only a digest is persisted.
- No TTL deletion on VisitorPass or EntryLog — historical records are preserved.

---

## 7. Security Design Principles

1. **No plaintext secrets in DB** — Passwords are stored as `passwordHash`; PINs as `pinDigest`.
2. **No credentials in source** — All secrets come from environment variables via `dotenv`.
3. **No fake success** — The readiness endpoint honestly reports DB connection state.
4. **Graceful degradation** — Server starts without DB but clearly signals unready.
5. **No default production credentials** — No seeded admin user in the new backend.
6. **CORS configurable** — Via `CORS_ORIGIN` env var, defaults to `*` for development.
7. **Error sanitization** — 500 errors return a generic message in production; details only in development.
8. **Future: JWT + httpOnly cookies** — Authentication will use server-managed sessions, not implemented in this stage.

---

## 8. Environment Variables

Defined in `.env.example`:

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | Runtime environment |
| `PORT` | No | `3001` | Express server port |
| `MONGODB_URI` | Yes (for DB) | — | MongoDB Atlas connection string |
| `MONGODB_DB_NAME` | No | `atithi` | Database name |
| `CORS_ORIGIN` | No | `*` | Allowed origins for CORS |

Copy `.env.example` to `.env` and fill in real values. The `.env` file is gitignored.

---

## 9. Health Check Endpoints

| Endpoint | Status | Purpose |
|---|---|---|
| `GET /health` | 200 | App is running |
| `GET /api/health/live` | 200 | Liveness probe (process is alive) |
| `GET /api/health/ready` | 200 or 503 | Readiness probe (DB connected?) |

The readiness endpoint returns:
```json
{
  "status": "ready" | "not_ready",
  "timestamp": "ISO-8601",
  "checks": {
    "database": { "connected": true/false, "readyState": 1/0 }
  }
}
```

No credentials or internal config are exposed in any response.

---

## 10. Future Socket.IO Integration

Socket.IO will be added in a later stage for real-time cross-device notifications:
- Resident receives a notification when a guard verifies their visitor's PIN.
- Guard receives SOS alerts in real time.
- Admin sees live entry updates.

**Planned integration points:**
- Socket.IO server attached to the same Express HTTP server in `server/index.js`.
- A `services/socketService.js` module will manage connection/auth.
- Event types: `visitor:entered`, `sos:created`, `sos:acknowledged`, `pass:verified`.
- JWT-based socket authentication (once auth is implemented).
- Room-based broadcasting (by `flatId`, by `gateId`, by role).

No Socket.IO code is added in this stage.

---

## 11. NPM Scripts

| Script | Command | Purpose |
|---|---|---|
| `dev` | `vite` | Frontend dev server |
| `server` | `node server/index.js` | Backend API server |
| `start` | `node server/index.js` | Alias for server (production convention) |
| `build` | `vite build` | Frontend production build |
| `typecheck` | `tsc --noEmit -p tsconfig.app.json` | TypeScript type checking |

Frontend and backend run as separate processes. Both `dev` and `server` can run simultaneously in separate terminals.
