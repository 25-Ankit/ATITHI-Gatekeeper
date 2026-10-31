# ATITHI – Frontend API Integration Specification

**Document ID:** ATITHI-DOC-07-INTEGRATION  
**Version:** 1.0.0 (Stage 3B Complete)  
**Date:** 30 October 2026  
**Status:** Implemented and Verified  

---

## 1. Overview & Architecture

In Stage 3B, the ATITHI frontend application was successfully decoupled from browser `localStorage` and connected to the authenticated Node.js / Express / Mongoose REST API.

```
+--------------------------------------------------------------------------+
|                       React 18 + TypeScript Client                       |
+--------------------------------------------------------------------------+
|  [AuthProvider]                                                          |
|       |                                                                  |
|       +--> [App.tsx] (Routes based on verified server role)              |
|                 |                                                        |
|                 +--> AdminDashboard    --> adminApi                      |
|                 +--> ResidentDashboard --> residentApi                   |
|                 +--> GuardDashboard    --> guardApi                      |
|                 +--> LoginScreen       --> authApi                       |
|                                                                          |
|  [Centralized apiClient (src/api/client.ts)]                             |
|       |-- credentials: 'include' (HTTP-only session cookie)              |
|       |-- Automatic CSRF double-submit token injection (x-csrf-token)    |
|       +-- Automatic retry on expired CSRF token (HTTP 403)               |
+--------------------------------------------------------------------------+
                                  |
                                  | HTTPS / Same-Origin Proxy
                                  v
+--------------------------------------------------------------------------+
|                        Express.js Backend Server                         |
|  /api/auth/*     /api/admin/*     /api/resident/*     /api/guard/*       |
+--------------------------------------------------------------------------+
```

---

## 2. API Client & Security Transport

### 2.1 Centralized Fetch Engine (`src/api/client.ts`)
- **Base URL Resolution:** Reads `import.meta.env.VITE_API_BASE_URL` with fallback to relative paths `/api/*` (proxied in Vite dev server).
- **Credentials:** Always transmits `credentials: 'include'` to ensure the HTTP-only session cookie (`atithi_session`) is presented.
- **CSRF Token Lifecycle:**
  1. For state-changing operations (`POST`, `PUT`, `PATCH`, `DELETE`), the client inspects its in-memory CSRF cache.
  2. If missing, it fetches `GET /api/csrf-token` with credentials and caches the token in memory.
  3. Attaches `x-csrf-token` header.
  4. If an operation fails with HTTP 403 due to CSRF rotation, the client invalidates the cache, acquires a fresh token, and replays the request once safely.
- **Error Normalization:** Converts non-2xx responses into `ApiClientError` containing `statusCode`, `message`, and error details.

---

## 3. Authentication & Session Management

### 3.1 Authentication Workflow (`src/context/AuthContext.tsx`)
- **Session Restoration on Mount:** The application executes `authApi.me()` on initial render. If the session cookie is valid and active in MongoDB, `AuthContext` populates the user state and routes directly to the user's dashboard.
- **Role Verification:** Client navigation is driven strictly by `user.role` returned by the server:
  - `ADMIN` -> `AdminDashboard`
  - `RESIDENT` -> `ResidentDashboard`
  - `GUARD` -> `GuardDashboard`
- **Sign In (`authApi.login`):** Sends credentials (`username` or `email` + `password`). Server issues session cookie upon bcrypt comparison.
- **Sign Out (`authApi.logout`):** Revokes session document in MongoDB and clears HTTP-only cookie. Resets React state to the landing page.

---

## 4. Dashboard Integration Mapping

### 4.1 Admin Dashboard (`src/components/AdminDashboard.tsx`)
- **Analytics Tab:**
  - `GET /api/admin/analytics`: Aggregated metrics (`totalToday`, `totalWeek`, `peakHour`, `topCategory`), 24-hour hourly entry distribution, and category breakdown for Recharts.
  - `GET /api/admin/entries`: Lists recent visitor entries with populated resident and gate details.
  - `GET /api/admin/sos`: Displays society-wide historical SOS incidents.
  - `GET /api/admin/reports/export`: Downloads CSV report of all visitor entries.
- **Flats & Gates Tab:**
  - `GET /api/admin/flats` & `POST /api/admin/flats`: View and create society flats with unique wing/number validation.
  - `GET /api/admin/gates` & `POST /api/admin/gates`: Configure checkpoints (e.g. Main Gate, North Gate).
  - Gate deactivation safety: Server blocks deactivating gates that have active guards assigned.
- **User Accounts Tab:**
  - `GET /api/admin/users`: Search and list all society accounts.
  - `POST /api/admin/users`: Provision new `RESIDENT` (requires flatId) or `GUARD` (requires gateId) accounts.
  - `PATCH /api/admin/users/:id/status`: Toggle user activation with immediate server-side session revocation.

### 4.2 Resident Dashboard (`src/components/ResidentDashboard.tsx`)
- **Gate Passes Tab:**
  - `GET /api/resident/visitor-passes`: Lists active and historical passes.
  - `POST /api/resident/visitor-passes`: Generates pass with 6-digit cryptographic PIN.
  - **One-Time PIN Display:** The plaintext PIN returned by the server is displayed **once in an unpersisted React modal dialog**. It is never written to `localStorage` or application logs.
  - `POST /api/resident/visitor-passes/:id/revoke`: Revokes active passes.
- **Walk-in Approvals Tab:**
  - `GET /api/resident/walk-ins`: Shows pending visitor requests initiated by gate security with 15-minute auto-expiration.
  - `POST /api/resident/walk-ins/:id/approve`: Approves visitor entry.
  - `POST /api/resident/walk-ins/:id/reject`: Declines visitor entry with optional reason.
- **Daily Staff Passes Tab:**
  - `GET /api/resident/recurring-passes` & `POST /api/resident/recurring-passes`: Register recurring domestic staff (Maid, Cook, Driver).
  - `PATCH /api/resident/recurring-passes/:id/status`: Suspends or activates staff access.
- **Flat Entry History Tab:**
  - `GET /api/resident/entries`: Real-time history of approved entries for the resident's flat.
- **Emergency SOS:**
  - `POST /api/resident/sos`: Triggers emergency SOS alert with confirmation dialog.

### 4.3 Security Guard Dashboard (`src/components/GuardDashboard.tsx`)
- **Assigned Gate Context:** Automatically selects the guard's assigned checkpoint from `user.assignedGateIds`.
- **PIN Verification:**
  - `POST /api/guard/visitor-passes/verify`: Submits `{ pin, gateId }`.
  - Atomic pass consumption and check-in logging (`EntryLog`).
  - Displays rich context returned by backend: Visitor name, purpose, resident name, and flat number.
- **Walk-In Registration:**
  - `POST /api/guard/walk-ins`: Registers unannounced visitor and transmits approval request to resident.
- **Daily Staff Check-In:**
  - `GET /api/guard/recurring-passes`: Searches active domestic staff passes.
  - `POST /api/guard/recurring-passes/:id/verify`: Records staff check-in at gate.
- **Entry & Check-Out Logging:**
  - `GET /api/guard/entries`: Lists checkpoint entries.
  - `POST /api/guard/entries/:id/check-out`: Checks out visitors and records `exitAt`.
- **Emergency SOS Response:**
  - `GET /api/guard/sos?status=OPEN`: Displays emergency alerts with pulsing red header.
  - `POST /api/guard/sos/:id/acknowledge` & `POST /api/guard/sos/:id/resolve`.

---

## 5. Storage Elimination Audit

| Storage Mechanism | Previous State | Current State |
|---|---|---|
| `localStorage.getItem('gp_accounts')` | Plaintext user accounts | **Removed.** Loaded via `adminApi.listUsers()`. |
| `localStorage.getItem('gp_flats')` | Unvalidated flats | **Removed.** Loaded via `adminApi.listFlats()`. |
| `localStorage.getItem('gp_passes')` | Plaintext PINs in browser storage | **Removed.** Managed on server; PINs stored exclusively as HMAC digests. |
| `localStorage.getItem('gp_entry_logs')` | Client entry records | **Removed.** Managed in MongoDB `EntryLog` collection. |
| `localStorage.getItem('gp_sos_alerts')` | Client SOS records | **Removed.** Managed in MongoDB `SosAlert` collection. |
| `localStorage.getItem('gp_session')` | Plaintext user session | **Removed.** Handled via HTTP-only cookie and verified via `authApi.me()`. |
| `BroadcastChannel('gp_events')` | Inter-tab data sync | **Removed as business data transport.** Component refetching and polling used. |

---

## 6. Verification and Test Results

```
> vitest run
Test Files  16 passed (16)
     Tests  125 passed (125)
  Duration  64.51s

> tsc --noEmit -p tsconfig.app.json
[Passed with 0 errors]

> vite build
✓ 2322 modules transformed.
dist/index.html                   0.64 kB │ gzip:   0.38 kB
dist/assets/index-rdg7f6jd.css   26.06 kB │ gzip:   5.23 kB
dist/assets/index-C4GAWZJk.js   635.40 kB │ gzip: 174.51 kB
✓ built in 3.24s
```

---

## 7. Remaining Limitations & Stage 4 Roadmap

1. **Real-time Cross-Device Updates:**  
   Currently, dashboards refresh data upon user actions, after mutations, and via polling fallbacks (e.g. 10s interval for guard SOS alerts). Full cross-device push notifications via Socket.IO will be implemented in Stage 4.
2. **MongoDB Atlas Production Credentials:**  
   All tests and integration flows pass using `mongodb-memory-server`. Live Atlas deployment requires populating `MONGODB_URI` in `.env`.
