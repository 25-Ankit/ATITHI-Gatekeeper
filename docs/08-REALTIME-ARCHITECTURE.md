# ATITHI – Real-Time Communication & Email Notification Architecture

**Document ID:** ATITHI-DOC-08  
**Date:** 30 October 2026  
**Status:** Approved Architecture Specification  
**Version:** 1.0.0 (Stage 4)  

---

## 1. Architectural Overview

ATITHI implements a dual-channel notification pipeline to guarantee high-speed in-app awareness and durable asynchronous alerts:

1. **In-App Real-Time Channel (Socket.IO):**  
   Provides sub-second, bi-directional event distribution between the Express server and browser dashboards. Mounted on the single application HTTP server. Connections are strictly authenticated using the existing HTTP-only session cookie (`atithi_session`), with server-managed room allocation based on verified database roles, flat assignments, and gate assignments.

2. **Durable Email Notification Channel (Nodemailer SMTP):**  
   Dispatches transactional email notifications to residents, guards, and administrators when critical events occur. Designed for zero cost using standard SMTP (such as Gmail App Passwords or self-hosted SMTP) without external paid SaaS dependencies. Completely non-blocking: email delivery failures never compromise or roll back database transactions.

```
                                  +---------------------------------------+
                                  |     Domain Event Emitter (Server)     |
                                  +---------------------------------------+
                                        |                           |
                  (Immediate in-app push)                           (Durable async delivery)
                                        v                           v
                        +-------------------------------+   +-------------------------------+
                        |       Socket.IO Server        |   |     Nodemailer Email Engine   |
                        +-------------------------------+   +-------------------------------+
                                        |                                   |
         +------------------------------+--------------------+              | (SMTP Transport)
         |                              |                    |              v
         v                              v                    v       +---------------------+
+------------------+          +------------------+  +-------------+  |  Recipient Mailbox  |
|  role:resident   |          |    role:guard    |  | role:admin  |  +---------------------+
|  flat:<flatId>   |          |   gate:<gateId>  |  +-------------+
+------------------+          +------------------+
```

---

## 2. Socket.IO Authentication & Connection Lifecycle

### 2.1 Handshake Authentication
Socket.IO handshakes do not accept client-provided authentication headers or tokens in query parameters (which can leak in server logs). Instead, the connection handshake utilizes the existing HTTP-only session cookie:

1. **Cookie Extraction:** The connection middleware parses `socket.handshake.headers.cookie` for `atithi_session`. If missing, the handshake is rejected with `Authentication error: Missing session cookie`.
2. **Cryptographic JWT Verification:** The token is verified using `verifySessionToken()` against `JWT_SECRET`, validating signature, `issuer` (`atithi-api`), `audience` (`atithi-frontend`), and expiration.
3. **Database Session Validation:** The decoded session ID (`sid`) is checked against the MongoDB `AuthSession` collection via `sessionService.getSession(sessionId)`. If the session is missing, revoked, or expired, the socket is rejected with `Authentication error: Session is no longer valid`.
4. **Account Status Check:** The user record is queried from `User.findById(userId)`. If `isActive` is false, the socket is rejected with `Authentication error: Account deactivated`.
5. **Context Attachment:** The verified `user` document and `sessionId` are attached to `socket.user` and `socket.sessionId`.

---

## 3. Room Design & Authorization Rules

To prevent information leakage across society residents, rooms are managed **strictly by the server** upon connection. Clients cannot arbitrarily join rooms.

| Room Name | Target Audience | Membership Rule (Evaluated from Database) |
|---|---|---|
| `user:<userId>` | Specific User | Every authenticated socket joins its personal user room. |
| `role:admin` | Society Administrators | Joined only if `user.role === 'ADMIN'`. |
| `role:guard` | Security Guards | Joined only if `user.role === 'GUARD'`. |
| `role:resident` | Society Residents | Joined only if `user.role === 'RESIDENT'`. |
| `flat:<flatId>` | Flat Residents | Joined by residents assigned to `user.flatId`. |
| `gate:<gateId>` | Gate Security Checkpoints | Joined by guards assigned to `user.assignedGateIds`. |

---

## 4. Event Catalogue & Payload Contracts

All event payloads include a unique `eventId` (UUID) for client-side de-duplication and a timestamp. **PINs, pin digests, and password hashes are strictly prohibited from event payloads.**

### 4.1 Event: `visitor:verified`
- **Trigger:** A guard at a gate verifies an expected visitor pass.
- **Emission Target:** `flat:<flatId>` and `user:<residentId>`
- **Payload:**
  ```json
  {
    "eventId": "3c90c3cc-...",
    "type": "visitor:verified",
    "visitorName": "John Doe",
    "purpose": "Food Delivery",
    "wing": "A",
    "flatNumber": "101",
    "gateName": "North Gate",
    "entryAt": "2026-10-30T14:30:00.000Z"
  }
  ```

### 4.2 Event: `walkin:requested`
- **Trigger:** A guard registers an unannounced walk-in visitor.
- **Emission Target:** `flat:<flatId>` and `user:<residentId>`
- **Payload:**
  ```json
  {
    "eventId": "8d01ef...",
    "type": "walkin:requested",
    "requestId": "6722...",
    "visitorName": "Amazon Courier",
    "purpose": "Package Delivery",
    "gateName": "Main Gate",
    "createdAt": "2026-10-30T14:32:00.000Z",
    "expiresAt": "2026-10-30T14:47:00.000Z"
  }
  ```

### 4.3 Event: `walkin:decided`
- **Trigger:** A resident approves or rejects a pending walk-in request.
- **Emission Target:** `gate:<gateId>` and `role:guard`
- **Payload:**
  ```json
  {
    "eventId": "a902df...",
    "type": "walkin:decided",
    "requestId": "6722...",
    "decision": "APPROVED",
    "visitorName": "Amazon Courier",
    "residentName": "Alice Resident",
    "decidedAt": "2026-10-30T14:33:00.000Z",
    "rejectionReason": ""
  }
  ```

### 4.4 Event: `sos:triggered`
- **Trigger:** A resident activates the emergency SOS button.
- **Emission Target:** `role:guard` and `role:admin`
- **Payload:**
  ```json
  {
    "eventId": "f401ea...",
    "type": "sos:triggered",
    "alertId": "6722...",
    "residentName": "Alice Resident",
    "wing": "A",
    "flatNumber": "101",
    "status": "OPEN",
    "createdAt": "2026-10-30T14:35:00.000Z"
  }
  ```

### 4.5 Event: `sos:acknowledged`
- **Trigger:** A security guard on duty acknowledges an SOS incident.
- **Emission Target:** `role:guard`, `role:admin`, and `user:<residentId>`
- **Payload:**
  ```json
  {
    "eventId": "e501bc...",
    "type": "sos:acknowledged",
    "alertId": "6722...",
    "acknowledgedBy": "Bob Security",
    "acknowledgedAt": "2026-10-30T14:36:00.000Z",
    "status": "ACKNOWLEDGED"
  }
  ```

### 4.6 Event: `sos:resolved`
- **Trigger:** A security guard marks an emergency incident resolved.
- **Emission Target:** `role:guard`, `role:admin`, and `user:<residentId>`
- **Payload:**
  ```json
  {
    "eventId": "b701aa...",
    "type": "sos:resolved",
    "alertId": "6722...",
    "resolvedBy": "Bob Security",
    "resolvedAt": "2026-10-30T14:45:00.000Z",
    "status": "RESOLVED"
  }
  ```

---

## 5. Free Email Notification Pipeline (Nodemailer SMTP)

### 5.1 Environment Configuration
Zero-cost email delivery uses standard SMTP settings:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=mycollegeproject@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
MAIL_FROM="ATITHI Security" <mycollegeproject@gmail.com>
```
If `SMTP_HOST` or `SMTP_USER` is empty, the mailer enters a passive mode where outgoing emails are logged without throwing errors, preserving complete offline development and testing capability.

### 5.2 Failure Isolation Guarantee
Email dispatch is decoupled from core database operations using asynchronous execution. In pseudocode:
```js
// Commit database mutation first
await pass.save();
await entryLog.save();

// Emit real-time socket event
realtimeEmitter.emit('visitor:verified', payload);

// Safe background email dispatch
emailService.sendVisitorNotification(resident.email, payload).catch((err) => {
  logger.error('Failed to send email notification:', err.message);
});
```

### 5.3 Audit & Deduplication
To prevent duplicate emails on idempotent retries, each notification is logged with `{ eventId, recipient, subject, status, timestamp }` without persisting sensitive message contents.

---

## 6. Frontend Reconnection & Reliability

1. **Connection Timing:** Socket connects only when `AuthContext` has an authenticated user.
2. **Automatic Reconnection:** `socket.io-client` reconnects with exponential backoff on network drop.
3. **Session Invalidation:** On HTTP 401 or user logout, `socket.disconnect()` is immediately called.
4. **State Reconciliation:** Upon reconnection, dashboards perform a background REST query to reconcile any events missed while offline.
