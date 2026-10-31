# ATITHI – Authentication and Security Architecture

**Document ID:** ATITHI-DOC-05  
**Version:** 1.0.0 (Stage 2 Complete)  
**Date:** 30 October 2026  
**Status:** Verified Implementation  
**Phase:** Phase IV – System Coding / Phase V – Implementation  

---

## 1. Overview & Security Philosophy

The ATITHI Visitor Management System implements a defense-in-depth security model. Authentication and authorization are enforced strictly on the server; the frontend is treated as an untrusted client.

Stage 2 establishes a hybrid authentication model:
- **Stateless Transport:** JSON Web Tokens (JWT) carried in `httpOnly`, `sameSite`, `secure` cookies prevent JavaScript access and mitigate XSS-based credential harvesting.
- **Stateful Validation:** Every request validates against an `AuthSession` document in MongoDB. This enables immediate session revocation on logout, account deactivation, or administrative session invalidation.

```
+-------------------------------------------------------------------------+
|                              Client (Browser)                           |
+-------------------------------------------------------------------------+
       |                                                |
       | 1. GET /api/csrf-token                         | 3. State-changing requests
       v                                                |    (Cookie: atithi_session,
+--------------------+                                  |     x-csrf-token header)
|  CSRF Token Cookie |                                  v
+--------------------+                       +----------------------+
                                             |  Express API Server  |
                                             +----------------------+
                                                        |
                         +------------------------------+-------------------------------+
                         |                              |                               |
                         v                              v                               v
                 [originCheck]             [doubleCsrfProtection]               [requireAuth]
              Blocks disallowed               Validates header vs              1. Verify JWT signature
                   origins                       CSRF cookie                   2. Verify DB session valid
                                                                               3. Verify User active
                                                                               4. Touch lastUsedAt
```

---

## 2. Threat Matrix and Security Controls

| Threat Vector | Severity | Mitigation Strategy | Implemented Component |
|---|---|---|---|
| **Credential Theft / Rainbow Tables** | Critical | Passwords hashed using bcrypt with adaptive work factor (`BCRYPT_ROUNDS=12`). Unique salt per hash. | `server/utils/password.js` |
| **Password Leakage in Queries** | High | `passwordHash` marked `select: false` in Mongoose schema. Schema `toJSON` transform explicitly strips `passwordHash` and `__v`. | `server/models/User.js` |
| **XSS Token Harvesting** | Critical | JWT stored in `httpOnly` cookie. Inaccessible to client-side scripts via `document.cookie`. Flagged `secure` in production and `sameSite: 'strict'` / `'lax'`. | `server/middleware/auth.js` (`setAuthCookie`) |
| **Cross-Site Request Forgery (CSRF)** | High | Stateless Double Submit Cookie pattern via `csrf-csrf` (v4). State-changing requests require matching `x-csrf-token` header and signed cookie. | `server/middleware/csrf.js` |
| **Cross-Origin Navigation / CSRF** | High | `originCheck` middleware rejects state-changing requests from unapproved origins. | `server/middleware/originCheck.js` |
| **Brute Force / Credential Stuffing** | High | IP-keyed rate limiter on `POST /api/auth/login` (configurable window and max attempts). | `server/middleware/loginRateLimiter.js` |
| **Token Forgery / Tampering** | Critical | Cryptographic JWT signing using HMAC-SHA256 with minimum 32-character secret validated on startup. Unique `jti` UUID per token. | `server/utils/jwt.js`, `server/config/env.js` |
| **Zombie Sessions / Replay Post-Logout**| High | Server-side `AuthSession` collection tracks `sessionId`, `revokedAt`, and `expiresAt`. `requireAuth` rejects revoked sessions. | `server/models/AuthSession.js`, `server/services/sessionService.js` |
| **Privilege Escalation** | Critical | Roles (`ADMIN`, `RESIDENT`, `GUARD`) enforced server-side via `requireRole` middleware inspecting verified database user record. Frontend-submitted roles are never trusted. | `server/middleware/auth.js` (`requireRole`) |
| **Inactive Account Access** | High | Deactivated accounts (`isActive: false`) are rejected at both login and on subsequent requests within `requireAuth`. | `server/routes/auth.routes.js`, `server/middleware/auth.js` |
| **Information Disclosure** | Medium | Generic error message (`Invalid credentials`) returned on both username mismatch and bad password to prevent user enumeration. 500 errors sanitized in production. | `server/routes/auth.routes.js`, `server/middleware/errorMiddleware.js` |

---

## 3. Endpoints Specification

### 3.1 `GET /api/csrf-token`
- **Description:** Issues a CSRF token and sets the corresponding CSRF cookie.
- **Authentication:** Public (called on application load).
- **Response (200):**
  ```json
  {
    "csrfToken": "3587b12d...hmac"
  }
  ```
- **Cookie Set:** `atithi.x-csrf-token` (dev) or `__Host-atithi.x-csrf-token` (production).

### 3.2 `POST /api/auth/login`
- **Description:** Authenticates user credentials, establishes an `AuthSession` in MongoDB, and issues a signed session cookie.
- **Rate Limit:** 10 attempts per 15 minutes (default, IP-keyed).
- **Security:** Requires valid `x-csrf-token` header and cookie.
- **Request Body:**
  ```json
  {
    "username": "resident1",
    "password": "SecurePassword123!"
  }
  ```
  *(Accepts `email` in lieu of `username`, or email address within `username` field)*
- **Response (200):**
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "6722...31",
        "fullName": "Society Resident",
        "username": "resident1",
        "email": "resident1@society.org",
        "phone": "+91 98765 43210",
        "role": "RESIDENT",
        "flatId": "6722...10",
        "assignedGateIds": [],
        "isActive": true
      }
    }
  }
  ```
- **Cookie Set:** `atithi_session=<JWT>; HttpOnly; Path=/; SameSite=Lax`

### 3.3 `POST /api/auth/logout`
- **Description:** Revokes current session in MongoDB and clears the authentication cookie.
- **Authentication:** `requireAuth`
- **Security:** Requires valid `x-csrf-token`.
- **Response (200):**
  ```json
  {
    "success": true,
    "message": "Logged out"
  }
  ```

### 3.4 `GET /api/auth/me`
- **Description:** Returns the authenticated user's profile and active role.
- **Authentication:** `requireAuth`
- **Response (200):**
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "6722...31",
        "fullName": "Society Resident",
        "username": "resident1",
        "role": "RESIDENT",
        "isActive": true
      }
    }
  }
  ```

---

## 4. Middleware Execution Sequence

1. `cors(corsOptions)`: Restricts cross-origin requests; allows credentials from configured origins.
2. `express.json()` & `express.urlencoded()`: Body parsers.
3. `cookieParser()`: Populates `req.cookies`.
4. `originCheck`: Validates `Origin` header on state-changing methods against allowed frontend domains.
5. `/api/csrf-token`: Public token generation endpoint.
6. `doubleCsrfProtection`: Enforces CSRF token check on all non-safe requests (`POST`, `PUT`, `DELETE`, `PATCH`).
7. `loginRateLimiter`: Enforces per-IP attempt throttling specifically on `POST /api/auth/login`.
8. `requireAuth`: Validates JWT signature, checks `AuthSession.isValid()` in MongoDB, verifies `user.isActive`, updates `session.lastUsedAt`, attaches `req.user` and `req.sessionId`.
9. `requireRole(...roles)`: Rejects requests with HTTP 403 if `req.user.role` is not permitted.
10. `notFoundHandler` & `errorHandler`: Sanitizes internal errors and formats standard JSON error payloads.

---

## 5. Admin Bootstrap CLI

To prevent insecure default credentials from being committed to source control or existing in databases, the system includes a one-shot secure administrative bootstrap script:

```bash
BOOTSTRAP_ADMIN_NAME="Chief Administrator" \
BOOTSTRAP_ADMIN_USERNAME="societyadmin" \
BOOTSTRAP_ADMIN_PASSWORD="StrongAdminPassword123!" \
BOOTSTRAP_ADMIN_EMAIL="admin@society.org" \
npm run bootstrap:admin
```

**Security constraints implemented in bootstrap:**
- Refuses to run if any `ADMIN` user already exists in MongoDB.
- Rejects passwords shorter than 8 characters.
- Validates uniqueness of username across all account types.
- Hashes password using bcrypt work factor before database insertion.
- Strips password hash from memory upon completion.

---

## 6. Verification and Test Evidence

Stage 2 implementation was validated with an automated test suite executed via Vitest against an in-memory MongoDB replica (`mongodb-memory-server`):

| Test Suite | File | Tests | Status |
|---|---|---|---|
| Password Utility Tests | `server/test/password.test.js` | 7 | PASS |
| JWT Signing & Verification | `server/test/jwt.test.js` | 10 | PASS |
| Session Service & Validity | `server/test/session.test.js` | 14 | PASS |
| Admin Bootstrap Utility | `server/test/bootstrapAdmin.test.js` | 5 | PASS |
| Auth Endpoints & Security | `server/test/auth.routes.test.js` | 26 | PASS |
| **Total** | **5 test suites** | **62 tests** | **100% PASS** |

### Connectivity Status Note
- **In-Memory Testing:** Automated test suite successfully connects, manipulates collections, and disconnects against `mongodb-memory-server`.
- **Live Atlas Connectivity:** `MONGODB_URI` in `.env` is currently unconfigured (`unset`). A live cloud MongoDB Atlas connection has not been verified pending user provision of Atlas cluster connection strings.
