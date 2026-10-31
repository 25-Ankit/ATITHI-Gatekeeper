# ATITHI – Business Logic & REST API Specification

**Document ID:** ATITHI-DOC-06  
**Version:** 1.0.0 (Stage 3A / 3B Complete)  
**Date:** 30 October 2026  
**Status:** Authoritative Backend Contract  

---

## 1. Global API Standards

- **Base URL:** `/api`
- **Transport Security:** HTTPS in production.
- **Authentication:** Cookie-based session (`atithi_session`) carrying a signed HMAC-SHA256 JWT.
- **CSRF Defense:** State-changing methods (`POST`, `PUT`, `PATCH`, `DELETE`) require header `x-csrf-token` matching the signed double-submit cookie.
- **Standard Response Shape:**
  - Success: `{ "success": true, "data": <payload> }`
  - Error: `{ "success": false, "error": "<message>" }`

---

## 2. Admin APIs (`/api/admin`)
*Requires `requireAuth` and `requireRole('ADMIN')`.*

### 2.1 Flats Management
- `GET /api/admin/flats`: Returns all society flats with populated resident profiles.
- `POST /api/admin/flats`: Creates a new flat.
  - Body: `{ "wing": "A", "flatNumber": "101" }`
  - Validation: Wing auto-uppercased; compound unique index on `{ wing, flatNumber }`. Returns 409 on duplicate.
- `GET /api/admin/flats/:id`: Returns flat details by ID.
- `PATCH /api/admin/flats/:id`: Updates wing or flat number. Checks for uniqueness conflicts.
- `PATCH /api/admin/flats/:id/status`: Updates operational status.
  - Body: `{ "isActive": false }`

### 2.2 Security Gates Management
- `GET /api/admin/gates`: Returns all configured checkpoints.
- `POST /api/admin/gates`: Creates a new checkpoint.
  - Body: `{ "name": "North Gate", "code": "GATE-N1", "location": "Perimeter North" }`
  - Validation: Code auto-uppercased and unique. Returns 409 on duplicate.
- `GET /api/admin/gates/:id`: Returns gate by ID.
- `PATCH /api/admin/gates/:id`: Updates name, code, or location.
- `PATCH /api/admin/gates/:id/status`: Toggles gate status.
  - Safety rule: Rejects deactivation with 400 if active guards are currently assigned to this gate.

### 2.3 User Accounts Management
- `GET /api/admin/users`: Lists accounts. Supports query parameters `?role=RESIDENT&isActive=true&search=raj`.
- `POST /api/admin/users`: Provisions accounts.
  - Body (Resident): `{ "fullName": "Alice", "username": "alice101", "password": "Password123!", "role": "RESIDENT", "flatId": "<id>" }`
  - Body (Guard): `{ "fullName": "Bob", "username": "bobguard", "password": "Password123!", "role": "GUARD", "assignedGateIds": ["<id>"] }`
  - Validation: Passwords hashed with bcrypt (12 rounds). Prohibits public/API registration of ADMIN accounts.
- `GET /api/admin/users/:id`: Returns single account details (passwordHash stripped).
- `PATCH /api/admin/users/:id`: Updates name, email, phone, password, flat, or gates. Password changes revoke active sessions immediately.
- `PATCH /api/admin/users/:id/status`: Soft deactivation. Immediately revokes all active database sessions and terminates live socket connections.

### 2.4 Analytics & Reporting
- `GET /api/admin/analytics`: Computes database aggregation metrics: `totalToday`, `totalWeek`, `peakHour`, `topCategory`, 24-hour hourly distribution, and category distribution for Recharts.
- `GET /api/admin/entries`: Society-wide entry logs with date range and gate filtering.
- `GET /api/admin/reports/export`: Downloads CSV file of society visitor records.
- `GET /api/admin/sos`: Society-wide emergency SOS incident history.

---

## 3. Resident APIs (`/api/resident`)
*Requires `requireAuth` and `requireRole('RESIDENT')`.*

### 3.1 Visitor Passes
- `POST /api/resident/visitor-passes`: Generates a visitor pass.
  - Body: `{ "visitorName": "Swiggy", "purpose": "Food Delivery", "visitorPhone": "9876543210" }`
  - Response (201): Returns pass details with **plaintext 6-digit PIN returned only once**. `pinDigest` is never returned.
- `GET /api/resident/visitor-passes`: Lists active and historical passes owned by authenticated resident.
- `GET /api/resident/visitor-passes/:id`: Returns pass details (enforces ownership).
- `POST /api/resident/visitor-passes/:id/revoke`: Revokes pass (enforces ownership; rejects used/expired passes).

### 3.2 Walk-in Approvals
- `GET /api/resident/walk-ins`: Lists pending and decided walk-in requests for the resident's flat with 15-minute auto-expiration.
- `POST /api/resident/walk-ins/:id/approve`: Approves walk-in entry. Updates `decision: 'APPROVED'` and `entryAt: now`. Emits `walkin:decided` to gate.
- `POST /api/resident/walk-ins/:id/reject`: Rejects walk-in entry.
  - Body: `{ "rejectionReason": "Not available" }`

### 3.3 Daily Staff Passes
- `POST /api/resident/recurring-passes`: Creates domestic staff pass (Maid, Driver, Cook).
- `GET /api/resident/recurring-passes`: Lists recurring staff passes.
- `PATCH /api/resident/recurring-passes/:id`: Updates staff details.
- `PATCH /api/resident/recurring-passes/:id/status`: Toggles status (`ACTIVE`, `SUSPENDED`, `EXPIRED`).

### 3.4 Flat Entry History
- `GET /api/resident/entries`: Returns history of visitors who entered the resident's flat.

### 3.5 Emergency SOS
- `POST /api/resident/sos`: Triggers emergency SOS alert. Broadcasts `sos:triggered` to all active guards and admins.

---

## 4. Security Guard APIs (`/api/guard`)
*Requires `requireAuth` and `requireRole('GUARD')`.*

### 4.1 PIN Verification
- `POST /api/guard/visitor-passes/verify`:
  - Body: `{ "pin": "581029", "gateId": "<id>" }`
  - Validation: Validates guard is assigned to gate. Computes HMAC-SHA256 digest of PIN. Atomically consumes pass (`status: 'USED'`) and creates `EntryLog`.
  - Rejections: 404 (Invalid PIN), 400 (Used, Expired, Revoked, Future validity), 403 (Guard unassigned to gate).
  - Broadcast: Emits `visitor:verified` to resident flat room and sends email notification.

### 4.2 Entry & Exit Logging
- `GET /api/guard/entries`: Lists visitor entries for the guard's assigned checkpoint.
- `POST /api/guard/entries/manual`: Records a retrospective entry for a visitor who has already entered the society.
  - Body: `{ "visitorName": "string (required)", "visitorPhone": "string (optional)", "purpose": "string (required)", "residentId": "<id> (required)", "flatId": "<id> (optional)", "gateId": "<id> (required)", "entryAt": "ISO Date (required)", "manualEntryReason": "string (required)", "additionalExplanation": "string (optional)" }`
  - Business Rules & Security Controls:
    1. Enforces authenticated `GUARD` role; derives `guardId` strictly from server session (`req.user._id`), never trusting client payload.
    2. Validates gate checkpoint against the guard's database assigned gates (`assignedGateIds`). Rejects unassigned gate with 403.
    3. Validates that the destination resident exists, is active, has `role: 'RESIDENT'`, and has an active flat allotted. Rejects mismatched `flatId` with 400.
    4. Validates actual entry timestamp (`entryAt`): rejects future timestamps with 400; rejects timestamps older than the documented 24-hour retrospective limit with 400.
    5. Prevents duplicate submissions: rejects submissions for identical visitor, guard, and gate within 1 minute with 409.
    6. Creates permanent `EntryLog` record with `entryMethod: 'MANUAL_RETROSPECTIVE'`, `visitorType: 'WALK_IN'`, `decision: 'APPROVED'`, server timestamp `recordedAt: now`, and `exitAt: null`. Never creates fake `VisitorPass` or simulated resident approval.
    7. Emits real-time event `visitor:manual-entry-recorded` to the resident's flat room and society admins. Dispatches asynchronous notification email to resident without exposing credentials or internal tokens. Email failure never rolls back database persistence.
    8. Enables visitors to be checked out later via `POST /api/guard/entries/:id/check-out`.
- `POST /api/guard/entries/:id/check-out`: Records visitor departure timestamp (`exitAt: now`). Rejects duplicate checkouts.

### 4.3 Walk-in Registration
- `POST /api/guard/walk-ins`: Registers unannounced visitor.
  - Body: `{ "visitorName": "John", "visitorPhone": "9876543210", "purpose": "Guest", "residentId": "<id>", "gateId": "<id>" }`
  - Broadcast: Emits `walkin:requested` to resident flat room and sends notification email.
- `GET /api/guard/walk-ins`: Monitors walk-in request status at the gate.

### 4.4 Daily Staff Check-In
- `GET /api/guard/recurring-passes`: Searches active domestic staff passes.
- `POST /api/guard/recurring-passes/:id/verify`:
  - Body: `{ "gateId": "<id>" }`
  - Validates pass is active and resident is active. Logs check-in in `EntryLog` (`visitorType: 'RECURRING'`).

### 4.5 Emergency SOS Incident Response
- `GET /api/guard/sos?status=OPEN`: Lists active emergency alerts.
- `POST /api/guard/sos/:id/acknowledge`: Acknowledges alert. Broadcasts `sos:acknowledged`.
- `POST /api/guard/sos/:id/resolve`: Resolves alert. Broadcasts `sos:resolved`.
