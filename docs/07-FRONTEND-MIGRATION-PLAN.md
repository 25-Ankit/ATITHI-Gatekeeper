# ATITHI – Stage 3B Frontend Migration Plan

**Document ID:** ATITHI-DOC-07  
**Date:** 30 October 2026  
**Status:** Approved for Implementation  
**Target:** React + TypeScript Frontend Migration to Authenticated Express REST API  

---

## 1. Executive Summary & Objective

The ATITHI frontend was initially scaffolded with client-side mock state using browser `localStorage` and `BroadcastChannel`. Stage 3B transitions the frontend to an enterprise-grade client for the authenticated Express + Mongoose backend developed in Stages 1, 2, and 3A.

**Core Directives:**
1. **Preserve Visual Design & UX:** The existing Tailwind layout, typography, animations, dashboards, and role cards will remain visually intact.
2. **Zero `localStorage` Business Records:** Remove all browser storage persistence for users, flats, gates, passes, recurring staff, entry logs, and SOS alerts.
3. **Defense-in-Depth Security:** All authorization is enforced server-side. Passwords, JWTs, and PINs are never stored in browser storage.
4. **Resilient Network Client:** Implement automatic CSRF token handling (double-submit cookie pattern), session restoration on refresh (`GET /api/auth/me`), standardized error feedback, and loading states.

---

## 2. Pre-Migration Audit: Existing Store Analysis

### 2.1 Current Storage Keys in `src/lib/store.ts`
| Key | Content | Replacement Backend API |
|---|---|---|
| `gp_accounts` | Seeded admin + all created user records | `GET /api/admin/users`, `POST /api/admin/users`, etc. |
| `gp_flats` | Society flats list | `GET /api/admin/flats`, `POST /api/admin/flats`, etc. |
| `gp_passes` | Generated visitor passes + plaintext PINs | `GET /api/resident/visitor-passes`, `POST /api/resident/visitor-passes` |
| `gp_entry_logs` | Visitor log records | `GET /api/guard/entries`, `GET /api/admin/entries`, `GET /api/resident/entries` |
| `gp_sos_alerts` | Emergency SOS incidents | `GET /api/guard/sos`, `POST /api/resident/sos`, `GET /api/admin/sos` |
| `gp_recurring_passes` | Domestic staff passes | `GET /api/resident/recurring-passes`, `POST /api/resident/recurring-passes` |
| `gp_session` | Stored current account in plaintext | Eliminated. Authentication is managed via HTTP-only cookie and verified via `GET /api/auth/me`. |

### 2.2 BroadcastChannel Audit
The current prototype uses `new BroadcastChannel('gp_events')` to broadcast:
- `entry_log_insert`, `entry_log_any`
- `sos_insert`, `sos_update`
- `account_created`, `pass_verified`

**Migration Decision:**
BroadcastChannel will be removed as the authoritative data transport. Dashboards will fetch real data from the backend on mount and re-fetch following state-changing mutations. True cross-device real-time sync will be implemented in Stage 4 using Socket.IO.

---

## 3. Missing Backend Endpoints Identified & Planned Extensions

During the pre-migration audit, three endpoints required by existing UI views were identified as missing from the backend:

1. **Resident Visitor History (`GET /api/resident/entries`):**
   - *Requirement:* Residents need to view the history of visitors and staff who entered their specific flat.
   - *Solution:* Add `GET /api/resident/entries` with date and pagination filters, querying `EntryLog` where `residentId: req.user._id` and `decision: 'APPROVED'`.

2. **Admin Analytics Aggregation (`GET /api/admin/analytics`):**
   - *Requirement:* Admin Dashboard analytics tab displays stats (`totalToday`, `totalWeek`, `peakHour`, `topCategory`), a 24-hour hourly entry bar chart, and a category pie chart.
   - *Solution:* Implement `GET /api/admin/analytics` on the backend using high-performance MongoDB aggregation pipelines rather than requiring the client to download raw entry arrays.

3. **Admin Report CSV Export (`GET /api/admin/reports/export`):**
   - *Requirement:* Academic traceability matrix requirement `A-18` (export reports).
   - *Solution:* Add `GET /api/admin/reports/export` returning a downloadable CSV file of visitor entries.

---

## 4. Frontend Architecture & API Client Design

### 4.1 Client Layer Structure
```
src/
├── api/
│   ├── client.ts         # Base fetch wrapper with credentials, CSRF, and error handling
│   ├── types.ts          # TypeScript interfaces for API requests/responses
│   ├── auth.api.ts       # login, logout, me, getCsrfToken
│   ├── admin.api.ts      # flats, gates, users, entries, analytics, sos, export
│   ├── resident.api.ts   # visitor passes, recurring passes, walk-ins, sos, entries
│   └── guard.api.ts      # verify PIN, entries, checkout, walk-ins, recurring verify, sos
├── context/
│   └── AuthContext.tsx   # React Context providing user, role, loading, login, logout
├── hooks/
│   └── useApi.ts         # Generic loading/error state management hook
└── components/
    ├── RoleSelector.tsx  # Landing view
    ├── LoginScreen.tsx   # Authenticated login form
    ├── AdminDashboard.tsx
    ├── ResidentDashboard.tsx
    └── GuardDashboard.tsx
```

### 4.2 CSRF Token Lifecycle
1. On application bootstrap or prior to any state-changing request, the client checks if a valid memory-cached CSRF token exists.
2. If missing, it executes `GET /api/csrf-token` with `credentials: 'include'`, caching the token in client memory.
3. Every mutation (`POST`, `PUT`, `PATCH`, `DELETE`) includes the `x-csrf-token` header alongside `credentials: 'include'`.
4. If a mutation responds with HTTP 403 (`invalid csrf token`), the client refreshes the CSRF token once and safely retries the request.

---

## 5. UI Component Migration Mapping

### 5.1 `LoginScreen.tsx` & `App.tsx`
- Remove `login()` call from `store.ts` that verified against `localStorage`.
- Invoke `authApi.login(username, password)`.
- Server validates credentials, establishes session, sets HTTP-only cookie, and returns sanitized user object.
- `App.tsx` executes `authApi.me()` on initial mount to restore existing sessions seamlessly.
- Role-based routing is driven strictly by `user.role` returned by the backend (`ADMIN` -> admin, `RESIDENT` -> resident, `GUARD` -> guard).

### 5.2 `AdminDashboard.tsx`
- **Analytics Tab:** Fetches `GET /api/admin/analytics` and populates Recharts.
- **Flats Tab:** Fetches `GET /api/admin/flats`; creates flats via `POST /api/admin/flats`; toggles status via `PATCH /api/admin/flats/:id/status`.
- **Gates Tab:** Fetches `GET /api/admin/gates`; creates gates via `POST /api/admin/gates`; toggles status via `PATCH /api/admin/gates/:id/status`.
- **Accounts Tab:** Fetches `GET /api/admin/users`; creates accounts via `POST /api/admin/users`; toggles status via `PATCH /api/admin/users/:id/status`.

### 5.3 `ResidentDashboard.tsx`
- **Passes Tab:** Fetches `GET /api/resident/visitor-passes`. Creates passes via `POST /api/resident/visitor-passes`. Displays returned 6-digit PIN **only once in a prominent modal dialog**. Revokes passes via `POST /api/resident/visitor-passes/:id/revoke`.
- **Daily Staff Tab:** Fetches `GET /api/resident/recurring-passes`. Creates staff passes via `POST /api/resident/recurring-passes`. Toggles status via `PATCH /api/resident/recurring-passes/:id/status`.
- **Walk-in Approvals Tab:** Fetches pending requests via `GET /api/resident/walk-ins`. Approves via `POST /api/resident/walk-ins/:id/approve` or rejects via `POST /api/resident/walk-ins/:id/reject`.
- **Emergency SOS:** Triggers via `POST /api/resident/sos`.

### 5.4 `GuardDashboard.tsx`
- **Assigned Gate:** Identified from `user.assignedGateIds`.
- **PIN Verification:** Invokes `POST /api/guard/visitor-passes/verify` with `{ pin, gateId }`. Displays rich verification result returned by the backend (visitor name, resident name, flat number).
- **Recent Entries:** Fetches `GET /api/guard/entries`. Checks out visitors via `POST /api/guard/entries/:id/check-out`.
- **Walk-in Visitors:** Registers walk-in visitor via `POST /api/guard/walk-ins` and displays pending resident approval status.
- **Daily Staff Verification:** Searches staff passes via `GET /api/guard/recurring-passes` and checks in staff via `POST /api/guard/recurring-passes/:id/verify`.
- **Emergency SOS:** Displays open incidents via `GET /api/guard/sos`. Acknowledges via `POST /api/guard/sos/:id/acknowledge` and resolves via `POST /api/guard/sos/:id/resolve`.

---

## 6. Implementation Sequence & Verification Checkpoints

1. **Backend Extension (Phase 8):** Add `GET /api/resident/entries`, `GET /api/admin/analytics`, and `GET /api/admin/reports/export`. Verify with unit tests.
2. **API Client & Auth Layer (Phases 1 & 2):** Implement `src/api/*`, `src/context/AuthContext.tsx`, and connect `LoginScreen.tsx` and `App.tsx`.
3. **Dashboard Connections (Phases 4, 5, 6):** Incrementally wire `AdminDashboard`, `ResidentDashboard`, and `GuardDashboard`.
4. **Store Deprecation (Phase 7):** Remove all business data methods from `store.ts`.
5. **Quality Gate (Phase 9):** Execute `npm test`, `npm run typecheck`, and `npm run build`.
6. **Documentation (Phase 10):** Author `docs/07-FRONTEND-API-INTEGRATION.md` and update traceability matrices.
