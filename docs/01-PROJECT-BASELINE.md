# ATITHI – Project Baseline

**Document type:** Technical Audit of Existing Implementation
**Original prototype name:** GatePass Pro
**Official project name:** ATITHI – Visitor Management System
**Audit date:** 30 October 2026
**Audit scope:** Read-only inspection of all source files. No application code was modified.

---

## 1. Project Overview

The repository contains a working prototype called **GatePass Pro**, a browser-based gate-pass and visitor-management application for residential societies. It is a single-page React application with three user roles — Admin, Resident, and Security Guard — and a visitor flow based on numeric PINs.

The prototype is being adopted as the official academic and real-world project **ATITHI**. This document records the *actual* state of the codebase at the time of audit, so that future work starts from an accurate baseline rather than assumptions.

### What works today
- A role-selection landing page, login screen, and three role-based dashboards.
- Residents can generate one-time gate passes (PIN-based), create recurring daily-staff passes, receive cross-tab notifications, and trigger an SOS alert.
- Guards can enter a PIN, see an approved/rejected result, view recent entries, search residents, and acknowledge SOS alerts.
- Admins can create flats, create resident/guard accounts, deactivate/delete accounts, search residents, view analytics charts (entries by hour, by category), and see SOS history.

### What does not exist today
- No centralized/persistent database. All data lives in the browser's `localStorage`.
- No real authentication — passwords are stored and compared as plain text.
- No server is wired into the frontend. An Express server exists but the React app does not call it.
- No role-based access control enforced server-side.
- No exit logging, no report export, no guard-gate assignment, no walk-in visitor registration.
- PINs are randomly 4 or 6 digits; the requirement is *exactly* 6 digits.
- No auditable operation log (only visitor entry logs exist).

---

## 2. Existing Architecture

```
+-------------------------------------------------------------+
|  Browser (single page app)                                  |
|                                                             |
|  React UI (App.tsx)                                         |
|    |-- RoleSelector   (landing page)                        |
|    |-- LoginScreen    (shared login form)                   |
|    |-- ResidentDashboard                                     |
|    |-- GuardDashboard                                        |
|    |-- AdminDashboard                                        |
|    |-- PrivacyPolicy / TermsAndConditions                   |
|                                                             |
|  Data layer: src/lib/store.ts                               |
|    |-- localStorage  (persistence, per-browser)              |
|    |-- BroadcastChannel (cross-tab "real-time" events)      |
+-------------------------------------------------------------+

+-------------------------------------------------------------+
|  server/index.js  (Express REST API)                        |
|    |-- In-memory JS objects (resets on restart)             |
|    |-- NOT called by the React frontend                     |
|    |-- Runs separately on port 3001                         |
+-------------------------------------------------------------+
```

### Key architectural facts
- The **frontend is fully self-contained**. It reads and writes `localStorage` directly via `src/lib/store.ts`. There are no `fetch`/`axios` calls to the Express server anywhere in `src/`.
- The **Express server** (`server/index.js`) is a parallel, standalone implementation of the same data model and operations, but nothing in the React app consumes it. It exists as scaffolding for a future client-server architecture.
- "Real-time" updates work **only between tabs of the same browser** via the `BroadcastChannel` API. There is no WebSocket, no Server-Sent Events, and no push to other devices.
- Data is **per-browser**. A resident on their phone and a guard on a tablet have completely separate data stores and will never see each other's data.

---

## 3. Technology Stack

| Layer | Technology | Version | Notes |
|---|---|---|---|
| Build tool | Vite | ^5.4.8 | React plugin, `@` alias to `src/` |
| UI framework | React | ^18.3.1 | Functional components, hooks |
| Language | TypeScript | ^5.5.3 | `tsc --noEmit` for type-checking |
| Styling | Tailwind CSS | ^3.4.10 | Utility classes, custom keyframes in `index.css` |
| Icons | lucide-react | ^0.400.0 | Used throughout all components |
| Charts | recharts | ^2.12.7 | Admin analytics (bar + pie charts) |
| Backend (unused) | Express | ^4.19.2 | REST API, in-memory store |
| Backend CORS | cors | ^2.8.5 | Enabled globally (`*`) |
| Runtime (backend) | Node.js | — | CommonJS (`require`), ESM not used in server |

### Not present
- No database driver / ORM (no Supabase, no Prisma, no `pg`).
- No auth library (no JWT, no bcrypt, no Supabase Auth).
- No test framework (no Jest, Vitest, Playwright).
- No environment variable loading (no `dotenv`) — server hardcodes port 3001.
- No `.env` file is present in the repository.

---

## 4. Repository Structure

```
/home/project
|-- index.html                  # Vite HTML entry, title "GatePass Pro"
|-- package.json                # "gatepass-pro" v1.0.0, scripts: dev/build/server/typecheck
|-- vite.config.ts              # React plugin + @ alias
|-- tailwind.config.js          # Content scan only, no theme extension
|-- postcss.config.js
|-- tsconfig.json / tsconfig.app.json / tsconfig.node.json
|-- eslint.config.js
|-- .gitignore
|-- .bolt/config.json           # template: bolt-vite-react-ts
|
|-- server/
|   `-- index.js                # Express API (NOT connected to frontend)
|
`-- src/
    |-- main.tsx                # React root bootstrap
    |-- App.tsx                 # View router (home/login/resident/guard/admin/privacy/terms)
    |-- index.css               # Tailwind + Inter font + keyframes
    |-- vite-env.d.ts
    |-- lib/
    |   `-- store.ts            # localStorage data layer + BroadcastChannel
    `-- components/
        |-- RoleSelector.tsx
        |-- LoginScreen.tsx
        |-- ResidentDashboard.tsx
        |-- GuardDashboard.tsx
        |-- AdminDashboard.tsx
        |-- PrivacyPolicy.tsx
        `-- TermsAndConditions.tsx
```

No `docs/` directory existed prior to this audit (it was created to hold this document).

---

## 5. Existing Modules

### 5.1 Data store — `src/lib/store.ts`
The single source of truth for the frontend. Responsibilities:
- Defines all TypeScript interfaces: `Flat`, `Account`, `Pass`, `EntryLog`, `SosAlert`, `RecurringPass`.
- Persists every entity to `localStorage` under `gp_*` keys.
- Provides CRUD functions: `getAccounts`, `createAccount`, `deleteAccount`, `toggleAccount`, `login`, `getFlats`, `addFlat`, `getPasses`, `createPass`, `markPassUsed`, `deletePass`, `getEntryLogs`, `logEntry`, `getSosAlerts`, `createSosAlert`, `acknowledgeSos`, recurring-pass functions.
- Seeds a default admin account (`admin` / `admin123`) on startup via `ensureSeedAdmin()`.
- Broadcasts change events over a `BroadcastChannel` named `gatepass` for cross-tab updates.

### 5.2 App shell — `src/App.tsx`
- Manages a `view` state: `home | login | resident | guard | admin | privacy | terms`.
- On mount, seeds admin and restores any saved session from `localStorage`.
- Routes to the correct dashboard based on `account.role`.

### 5.3 RoleSelector — `src/components/RoleSelector.tsx`
- Landing page with three role cards (Resident, Guard, Admin).
- Footer links to Privacy Policy and Terms & Conditions.
- Selecting a role just switches to the login view; the role choice is not passed forward (the login form is role-agnostic).

### 5.4 LoginScreen — `src/components/LoginScreen.tsx`
- Single shared login form (username + password) with show/hide password toggle.
- Calls `login()` from the store; on success passes the `Account` up to `App`.
- Displays a hardcoded admin hint: "Use username `admin` and password `admin123`".

### 5.5 ResidentDashboard — `src/components/ResidentDashboard.tsx`
Three tabs:
- **Gate Passes** — generate one-time passes (visitor name + category), list passes with PIN, delete passes.
- **Daily Staff** — create recurring passes (maid/milkman/etc.), toggle active/inactive, delete.
- **Notifications** — shows cross-tab entry notifications and an SOS-sent confirmation.
- **SOS** — a confirmation modal then `createSosAlert` for the resident's flat.

### 5.6 GuardDashboard — `src/components/GuardDashboard.tsx`
- **PIN verification** — text input + numeric keypad, checks one-time passes then recurring passes, shows approved/rejected result.
- **Resident search** — searches by name/username/phone.
- **Recent entries** — last 15 entry logs.
- **SOS alerts** — real-time list with acknowledge buttons; header flashes red on new alert.

### 5.7 AdminDashboard — `src/components/AdminDashboard.tsx`
Three tabs:
- **Analytics** — stat cards (entries today/this week, peak hour, top category), hourly bar chart, category pie chart, recent entries, SOS history.
- **Flats** — add flats (block + number), list flats with resident counts.
- **Accounts** — create resident/guard accounts (with flat assignment for residents), toggle active/inactive, delete, search residents, list all accounts.

### 5.8 PrivacyPolicy / TermsAndConditions
- Static informational pages linked from the landing page. They reference "4-digit PINs" (privacy policy) which contradicts the actual 4-or-6-digit implementation and the 6-digit requirement.

### 5.9 Express server — `server/index.js`
A standalone REST API mirroring the store's operations. **Not referenced by the frontend.** Key endpoints:
- `GET /api/health`
- `GET/POST /api/accounts`, `GET /api/accounts/search`, `POST /api/accounts/login`, `DELETE /api/accounts/:id`, `PATCH /api/accounts/:id/toggle`
- `GET/POST /api/flats`
- `GET /api/passes`, `GET /api/passes/flat/:flatId`, `POST /api/passes`, `PATCH /api/passes/:id/used`
- `GET/POST /api/recurring-passes`, `GET /api/recurring-passes/flat/:flatId`
- `GET /api/entry-logs`, `POST /api/entry-logs/verify`
- `GET /api/sos-alerts`, `GET /api/sos-alerts/active`, `POST /api/sos-alerts`, `PATCH /api/sos-alerts/:id/acknowledge`

---

## 6. Existing Backend Functionality

The Express server implements the same operations as the frontend store but is **disconnected**:

| Capability | Implemented in server? | Used by frontend? |
|---|---|---|
| Account CRUD + login | Yes | **No** |
| Flat CRUD | Create + list only (no update/delete) | **No** |
| Pass create + mark used | Yes | **No** |
| Recurring pass create | Yes | **No** |
| PIN verification + entry log | Yes (`POST /api/entry-logs/verify`) | **No** |
| SOS create + acknowledge | Yes | **No** |
| Analytics/reporting | No | No |
| Persistent storage | **No** (in-memory, lost on restart) | — |
| Authentication / sessions | **No** (returns account object, no token) | — |

Because the server stores data in plain JS objects, a restart wipes everything. Even if the frontend were connected, there would be no persistence.

---

## 7. Database / Storage Status

**There is no database.** This is the single largest gap between the current prototype and the ATITHI requirements.

| Storage concern | Current state |
|---|---|
| Persistence mechanism | Browser `localStorage` (frontend); in-memory objects (server) |
| Scope | Per-browser on frontend; per-process on server |
| Shared across users/devices | **No** — each browser has its own isolated dataset |
| Schema migrations | N/A (no schema) |
| Backups | None |
| Data integrity | None — no constraints, no relations, no validation beyond UI |
| Concurrent writes | Not handled; last-write-wins in localStorage |

The ATITHI requirement calls for a "centralized persistent database." Neither the frontend store nor the Express server satisfies this. A Supabase (Postgres) instance is provisioned for the project but is not yet referenced by any code.

---

## 8. Authentication Implementation

| Aspect | Current state |
|---|---|
| Login mechanism | Username + plaintext password compared against `localStorage` |
| Password storage | **Plaintext** in `localStorage` (and in server memory) |
| Password hashing | None |
| Session management | Entire `Account` object saved to `localStorage` key `gp_session` |
| Token / JWT | None |
| Session expiry | None — session persists until explicit logout |
| Role enforcement | UI-only; `App.tsx` checks `account.role` before rendering a dashboard. No server check. |
| Brute-force protection | None |
| Password reset | None |
| Account lockout | None (inactive accounts can't log in, but there's no failed-attempt tracking) |
| Default credentials | Seeded admin: `admin` / `admin123`, shown on the login screen |

**Security impact:** Anyone who opens the browser console can read all accounts and passwords from `localStorage`. There is no server to enforce anything.

---

## 9. Existing PIN Generation and Verification

### Generation (`generatePinWithLength` in `store.ts` and `generatePin` in `server/index.js`)
- Randomly chooses **4 or 6 digits** with 50/50 probability.
- Uses `Math.random()` (not cryptographically secure).
- One-time passes expire after 24 hours.
- Recurring (daily staff) passes reset their `last_reset_date` daily but the **PIN itself never changes** — only a date field is updated.

### Verification (Guard dashboard)
- Guard enters a PIN; the app searches all passes for a matching `pin` string.
- One-time pass: must be `status === 'active'` and not expired → marks used, logs entry.
- Recurring pass: must be `active` → logs entry (no usage limit, no daily cap).
- Rejected cases: already-used pass, expired pass, no match.
- **No "revoked" status exists.** Residents can only delete a pass; there is no revoke-and-keep-audit-trail action.

### Contradictions with ATITHI requirements
| Requirement | Actual |
|---|---|
| Exactly 6-digit PIN | Randomly 4 or 6 digits |
| One-time PIN | Implemented (status set to `used`) |
| Time-limited | 24-hour expiry on one-time passes (OK) |
| Revocable | Only delete; no revoke status |
| Cryptographically secure | `Math.random()` used |

---

## 10. Recurring Staff Pass Logic

| Aspect | Current state |
|---|---|
| Create | Resident picks a staff name + category; a PIN is generated |
| Reuse | Guard can verify the same PIN repeatedly (no per-day limit) |
| Daily reset | `resetRecurringPassIfNeeded` updates `last_reset_date` to today — but **the PIN does not change**. The "resets daily" label in the UI is misleading. |
| Deactivate | Resident can toggle active/inactive |
| Delete | Resident can delete |
| Per-day entry cap | **None** — a staff PIN can be used unlimited times per day |
| Audit trail | Each use logs an `EntryLog` with `recurring_pass_id` |

**Gap:** The requirement implies a daily pass that resets (presumably a new PIN or a per-day usage counter). The current code only resets a date field; the PIN is static and unlimited.

---

## 11. SOS Implementation

| Aspect | Current state |
|---|---|
| Trigger | Resident clicks SOS → confirmation modal → `createSosAlert` |
| Payload | Flat ID + a generic message ("SOS from Flat …") |
| Delivery to guard | `BroadcastChannel` — **same browser only** |
| Guard view | Active SOS list with acknowledge button; header flashes red for 6 seconds |
| Acknowledge | Sets status to `acknowledged`, broadcasts update |
| Admin view | SOS history in analytics tab (read-only, no acknowledge) |
| Cross-device | **No** — a guard on a different device will never see the SOS |
| Escalation | None |
| Audit | Alert record persists in `localStorage` |

**Critical gap:** SOS only works if the resident and guard share the same browser. On real devices it is effectively non-functional.

---

## 12. Notification Mechanism

| Aspect | Current state |
|---|---|
| Channel | `BroadcastChannel('gatepass')` — same-origin, same-browser only |
| Events | `entry_log_insert`, `entry_log_any`, `sos_insert`, `sos_update`, `account_created`, `pass_verified` |
| Resident receives | Toast + notification list entry when their flat's visitor enters |
| Guard receives | SOS insert/update, entry log refresh |
| Admin receives | New entry logs and SOS alerts appended to lists |
| Cross-device | **No** |
| Persistence | Notifications are in-memory React state (lost on refresh); the underlying data persists but the notification toast does not |
| Push notifications | None (no service worker, no Web Push) |

---

## 13. Admin, Resident, and Guard Dashboard Audit

### Admin Dashboard
| Feature | Present? | Notes |
|---|---|---|
| Secure login | Partial | Same plaintext login as everyone |
| Create resident accounts | Yes | With flat assignment |
| Update resident accounts | **No** | Can only toggle active or delete — cannot edit name/phone/flat |
| Deactivate accounts | Yes | Toggle button |
| Remove accounts | Yes | Delete button |
| Create guard accounts | Yes | |
| Update guard accounts | **No** | Same limitation |
| Deactivate/remove guards | Yes | |
| Manage flats | Partial | Can add flats; cannot edit or delete flats; no wings, no gates |
| Search/filter accounts | Partial | Resident search by name/username/phone; no filter by role/flat/status |
| View visitor records | Yes | Recent entries list |
| View entry history | Partial | Recent entries only; no pagination, no date filter, no export |
| Review SOS incidents | Partial | SOS history list (read-only); no detail view, no filtering |
| View reports | Partial | Charts on analytics tab; no export (CSV/PDF) |
| Export reports | **No** | |

### Resident Dashboard
| Feature | Present? | Notes |
|---|---|---|
| Secure login | Partial | Plaintext |
| View profile/flat | Partial | Name + flat shown in header; no profile page, no edit |
| Pre-approve expected visitors | Yes | Generate pass with visitor name + category |
| Generate 6-digit PIN | **No** | Generates 4-or-6-digit randomly |
| Share PIN verbally | Yes (manual) | PIN displayed; resident shares it themselves |
| Recurring staff passes | Yes | Create/toggle/delete; reset logic is incomplete |
| Receive visitor notifications | Partial | Same-browser only |
| View visitor history | **No** | Resident sees only their current passes, not a history of entries to their flat |
| One-tap SOS | Yes | Two-tap (confirm modal); close to requirement |

### Guard Dashboard
| Feature | Present? | Notes |
|---|---|---|
| Secure login | Partial | Plaintext |
| View assigned gate | **No** | No gate concept exists; shows "Gate Checkpoint" generically |
| Enter/verify PIN | Yes | Keypad + text input |
| Identify resident & flat | Yes | On approval, shows flat + visitor name |
| Reject invalid/expired/used PIN | Yes | Distinct messages for each |
| Reject revoked PIN | **No** | No revoke status exists |
| Register walk-in visitors | **No** | No walk-in registration flow |
| Process resident approval (walk-in) | **No** | |
| View entry records | Yes | Last 15 entries |
| Acknowledge SOS | Yes | |

---

## 14. Environment and Deployment Configuration

| Item | Status |
|---|---|
| `.env` file | **Not present** in the repository (`.gitignore` excludes it) |
| Environment variables used | None — all config is hardcoded |
| Server port | Hardcoded `3001` in `server/index.js` |
| Frontend API base URL | N/A (frontend does not call the server) |
| Build script | `vite build` (configured, functional) |
| Dev script | `vite` (dev server) |
| Server script | `node server/index.js` (separate process, not integrated with Vite) |
| Typecheck script | `tsc --noEmit -p tsconfig.app.json` |
| Deployment config | None (no Dockerfile, no CI/CD, no hosting config) |
| Supabase | Provisioned for the project but **not referenced anywhere in code** |

---

## 15. Technical Issues

1. **No persistence / no shared data.** `localStorage` is per-browser; the server is in-memory and unused. Multi-user, multi-device operation is impossible.
2. **Plaintext passwords.** Stored and compared as raw strings. No hashing, no salt.
3. **`Math.random()` for PINs.** Not cryptographically secure; predictable in theory.
4. **PIN length is 4 or 6, not exactly 6.** Contradicts the core requirement.
5. **Recurring pass "reset" is cosmetic.** Only a date field changes; the PIN is static and unlimited per day.
6. **No exit logging.** Only entry (`entered_at`) is recorded. There is no exit timestamp or exit log.
7. **No gate/wing model.** Flats have only `block` + `number`. Guards have no assigned gate.
8. **No walk-in visitor flow.** Guards can only verify PINs; there is no way to register an unannounced visitor and request resident approval.
9. **No revoke status.** Residents can only delete a pass; there is no "revoked" state distinct from "deleted."
10. **Server is dead code.** `server/index.js` duplicates the store but is never called. Maintaining two parallel implementations risks divergence.
11. **No account update.** Admin cannot edit a resident's name, phone, or flat after creation — only activate/deactivate or delete.
11. **No error handling on storage failures.** `readAll`/`writeAll` swallow parse errors; a corrupted `localStorage` entry silently returns empty data.
12. **Session is the full account object.** Including the plaintext password — it sits in `localStorage` indefinitely.
13. **No input validation server-side.** The Express server accepts any body shape for account/flat/pass creation with only minimal null checks.
14. **No tests.** No test files, no test runner, no test script in `package.json`.
15. **No CORS restriction.** Server uses `cors()` with default `*`.

---

## 16. Security Gaps

| Gap | Severity | Detail |
|---|---|---|
| Plaintext password storage | Critical | Readable via browser devtools or server memory dump |
| No server-side auth | Critical | The "login" is a client-side localStorage comparison; trivially bypassed |
| No authorization / RLS | Critical | Any logged-in user type can read any data from localStorage; no role separation on data access |
| Default admin credentials exposed on login screen | High | `admin` / `admin123` shown in plaintext to any visitor |
| Session contains password | High | `gp_session` holds the full account including password |
| No rate limiting | High | Unlimited login attempts; no brute-force protection |
| `Math.random()` PINs | Medium | Not cryptographically secure |
| No HTTPS enforcement | Medium | Server has no TLS config |
| CORS wildcard | Medium | Server allows any origin |
| No audit log | Medium | No record of who created/deleted/modified what; only visitor entries are logged |
| No input sanitization (XSS) | Medium | Visitor names are rendered as text (React escapes by default), but no server-side validation exists |
| No CSRF protection | Low | No cookies used, but if added later this becomes relevant |

---

## 17. Current Implementation Limitations

### Architectural
- Single-browser-only; not a multi-user system despite the UI suggesting otherwise.
- Two parallel, unsynchronized data layers (frontend localStorage + server in-memory).
- No real-time capability across devices.

### Functional
- No exit tracking, no walk-in visitors, no gate assignment, no report export, no account editing, no PIN revocation, no visitor history for residents.
- PIN length and security do not meet the spec.
- Recurring pass daily reset is incomplete.
- SOS and notifications are same-browser only.

### Operational
- No deployment config, no environment management, no tests, no CI.
- Supabase is provisioned but unused.

### Academic
- The prototype demonstrates UI flows but does not satisfy the "centralized persistent database," "secure role-based access," or "real-time cross-device notifications" core requirements. Treat the current state as a front-end demo, not a production or academically complete system.

---

## 18. Stage 1 Update — Backend Foundation (30 October 2026)

After the initial audit, Stage 1 restructured the backend. The sections above describe the **pre-Stage-1 state** and are preserved for historical reference. The changes below supersede the prior backend description.

### What changed
- **`server/index.js`** rewritten from CommonJS to ES modules. The old in-memory REST API (accounts, flats, passes, entry-logs, sos-alerts) has been removed. It was unused by the frontend and duplicated the frontend store.
- **New backend structure** created under `server/` with `config/`, `models/`, `middleware/`, `routes/`, `utils/`, `app.js`, and `index.js`.
- **MongoDB + Mongoose** integrated. Connection module reports disconnection honestly.
- **7 Mongoose schemas** created: User, Flat, Gate, VisitorPass, RecurringPass, EntryLog, SosAlert. Passwords stored as `passwordHash`; PINs as `pinDigest` (never plaintext).
- **Health endpoints** added: `GET /health`, `GET /api/health/live`, `GET /api/health/ready`. The readiness endpoint returns 503 when MongoDB is not connected.
- **`.env.example`** added with placeholder values.
- **`npm start`** script added as alias for `npm run server`.
- Dependencies added: `mongoose`, `zod`, `dotenv`.

### What did NOT change
- The React frontend (`src/`) is untouched. It still uses `localStorage` via `src/lib/store.ts`.
- No frontend store migration, no auth implementation, no PIN workflows, no Socket.IO.

### Verification
- `npm run build` — passes (frontend production build).
- `npm run typecheck` — passes (TypeScript type checking).
- Server smoke test — all three health endpoints respond correctly. `/api/health/ready` returns 503 with `connected: false` when no `MONGODB_URI` is set.

See `docs/04-TECHNICAL-ARCHITECTURE.md` for the full architecture documentation.
