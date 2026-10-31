# ATITHI – Phase II: System Analysis & UML Diagrams

**Project Title:** ATITHI – Digital Society Visitor Management System  
**Academic Phase:** Phase II – System Analysis  
**Date:** 30 October 2026  
**Status:** Completed Academic Deliverable  

---

## 1. Event Table

The Event Table documents the complete set of system stimuli, triggering actors, business conditions, and expected system responses across the platform.

| Event # | Event Name | Triggering Actor | Pre-Conditions | System Processing & Actions | Output / Response | Target Receivers |
|---|---|---|---|---|---|---|
| E-01 | Sign In | Admin / Resident / Guard | User possesses allotted credentials | Compares bcrypt hash; checks `isActive`; creates `AuthSession` in MongoDB; signs JWT; sets HTTP-only cookie | HTTP 200 + safe user profile | Authenticating Actor |
| E-02 | Sign Out | Authenticated User | Valid session cookie present | Revokes `AuthSession` in database; clears HTTP-only cookie; terminates active socket connection | HTTP 200 "Logged out" | Calling User |
| E-03 | Add Society Flat | Admin | Authenticated as ADMIN | Validates unique `{ wing, flatNumber }` compound index; creates `Flat` document | HTTP 201 + flat details | Admin Console |
| E-04 | Add Security Gate | Admin | Authenticated as ADMIN | Validates unique uppercase `code`; creates `Gate` document | HTTP 201 + gate details | Admin Console |
| E-05 | Provision Account | Admin | Authenticated as ADMIN | Hashes password (12 rounds); validates flatId for RESIDENT or assignedGateIds for GUARD; stores `User` | HTTP 201 + sanitized account | Admin Console |
| E-06 | Deactivate Account | Admin | Authenticated as ADMIN | Sets `isActive: false`; atomically revokes all active sessions; disconnects live sockets | HTTP 200 + updated user | Admin Console |
| E-07 | Create Visitor Pass | Resident | Authenticated as RESIDENT | Generates 6-digit PIN via `crypto.randomInt()`; computes HMAC-SHA256 digest; stores `VisitorPass` (`status: ACTIVE`) | HTTP 201 + one-time plaintext PIN | Resident UI (Modal Dialog) |
| E-08 | Revoke Visitor Pass | Resident | Authenticated as RESIDENT | Checks pass ownership and `status === ACTIVE`; updates status to `REVOKED` | HTTP 200 + revoked pass | Resident UI |
| E-09 | Verify Visitor PIN | Guard | Authenticated as GUARD | Checks guard gate assignment; hashes PIN with HMAC; verifies status, validity dates; atomically marks pass `USED`; creates `EntryLog` (`APPROVED`) | HTTP 200 + safe visitor & resident flat context | Guard UI; Socket push to Resident; Email |
| E-10 | Reject Invalid PIN | Guard | Authenticated as GUARD | Hashes candidate PIN; checks database; identifies expired, revoked, used, or non-existent pass | HTTP 400/404 with specific security rejection reason | Guard UI |
| E-11 | Check Out Visitor | Guard | Authenticated as GUARD | Validates guard gate assignment; verifies visitor is currently checked in (`exitAt === null`); sets `exitAt: now` | HTTP 200 + updated entry log | Guard UI |
| E-12 | Request Walk-in | Guard | Authenticated as GUARD | Guard registers visitor at gate; creates `EntryLog` (`decision: PENDING`, `visitorType: WALK_IN`) | HTTP 201 + pending request | Guard UI; Socket push to Resident; Email |
| E-13 | Decide Walk-in | Resident | Authenticated as RESIDENT | Validates ownership; checks 15-min TTL; updates `decision` to `APPROVED` or `REJECTED`; sets `entryAt` if approved | HTTP 200 + updated record | Resident UI; Socket push to Guard Gate |
| E-14 | Create Recurring Pass | Resident | Authenticated as RESIDENT | Validates staff type and name; creates `RecurringPass` (`status: ACTIVE`) | HTTP 201 + staff pass | Resident UI |
| E-15 | Verify Recurring Staff | Guard | Authenticated as GUARD | Guard searches staff name; verifies status and resident validity; creates `EntryLog` (`visitorType: RECURRING`) | HTTP 200 + verified confirmation | Guard UI |
| E-16 | Trigger Emergency SOS | Resident | Authenticated as RESIDENT | Creates `SosAlert` (`status: OPEN`) linking resident and flat | HTTP 201 + open SOS alert | Resident UI; Flashing alert to Guards & Admins; Urgent Email |
| E-17 | Acknowledge SOS | Guard | Authenticated as GUARD | Validates alert `status === OPEN`; sets `status: ACKNOWLEDGED`, records `acknowledgedBy` and timestamp | HTTP 200 + acknowledged alert | Guard UI; Socket push to Resident & Admin; Email |
| E-18 | Resolve SOS | Guard | Authenticated as GUARD | Validates alert `status === ACKNOWLEDGED`; sets `status: RESOLVED`, records `resolvedAt` | HTTP 200 + resolved alert | Guard UI; Socket push to Resident & Admin; Email |

---

## 2. Conceptual Clarification: Visitor vs. Visit vs. VisitorPass

In academic software engineering, it is critical to distinguish between real-world actors, temporal events, and security tokens:
- **Visitor (Physical Entity):** The human being (guest, delivery courier, technician, cab driver) arriving at the premises. Visitors do *not* have application accounts, usernames, or database user IDs.
- **VisitorPass (Authorization Token):** A pre-approved pass created by a resident containing the visitor's name, purpose, validity window, and cryptographic HMAC PIN digest.
- **EntryLog / Visit (Audit Record):** The physical occurrence of entrance and departure. Created atomically when a pass is verified or a walk-in is approved, recording `entryAt`, `exitAt`, `guardId`, and `gateId`.

---

## 3. Use Case Diagram

```mermaid
graph TD
    subgraph ATITHI Visitor Management System
        UC1[Sign In / Session Authentication]
        UC2[Manage Flats & Wings]
        UC3[Manage Security Gates]
        UC4[Manage User Accounts & Roles]
        UC5[View Gate Analytics & Export Reports]
        UC6[Generate 6-Digit Visitor Pass PIN]
        UC7[Revoke Active Visitor Pass]
        UC8[Manage Daily Recurring Staff Passes]
        UC9[Approve / Reject Walk-in Visitors]
        UC10[Trigger Emergency SOS]
        UC11[Verify Visitor PIN via Keypad]
        UC12[Check-Out Visitor upon Exit]
        UC13[Register Walk-in Visitor at Gate]
        UC14[Verify Daily Staff Check-In]
        UC15[Acknowledge & Resolve SOS Incidents]
    end

    Admin((Society Admin))
    Resident((Resident))
    Guard((Security Guard))
    Visitor([Visitor - No Account / Verbal PIN])

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5

    Resident --> UC1
    Resident --> UC6
    Resident --> UC7
    Resident --> UC8
    Resident --> UC9
    Resident --> UC10

    Guard --> UC1
    Guard --> UC11
    Guard --> UC12
    Guard --> UC13
    Guard --> UC14
    Guard --> UC15

    Visitor -. Verbal PIN .-> Guard
```

---

## 4. Entity Relationship Diagram (ERD)

The ER diagram directly reflects the Mongoose schemas implemented in MongoDB:

```mermaid
erDiagram
    USER ||--o{ FLAT : "allotted to (Resident)"
    USER ||--o{ GATE : "assigned to (Guard)"
    USER ||--o{ AUTH_SESSION : "owns"
    USER ||--o{ VISITOR_PASS : "creates (Resident)"
    USER ||--o{ RECURRING_PASS : "authorizes (Resident)"
    USER ||--o{ ENTRY_LOG : "verifies (Guard)"
    USER ||--o{ SOS_ALERT : "triggers (Resident)"
    USER ||--o{ SOS_ALERT : "acknowledges (Guard)"
    FLAT ||--o{ USER : "residentIds"
    GATE ||--o{ ENTRY_LOG : "occurs at"
    VISITOR_PASS ||--o{ ENTRY_LOG : "authorized by"

    USER {
        ObjectId _id PK
        string fullName
        string username UK
        string email UK
        string phone
        string passwordHash
        string role "ADMIN | RESIDENT | GUARD"
        ObjectId flatId FK
        ObjectId[] assignedGateIds FK
        boolean isActive
        Date createdAt
        Date updatedAt
    }

    FLAT {
        ObjectId _id PK
        string wing "UK compound"
        string flatNumber "UK compound"
        ObjectId[] residentIds FK
        boolean isActive
        Date createdAt
        Date updatedAt
    }

    GATE {
        ObjectId _id PK
        string name
        string code UK
        string location
        boolean isActive
        Date createdAt
        Date updatedAt
    }

    VISITOR_PASS {
        ObjectId _id PK
        ObjectId residentId FK
        string visitorName
        string visitorPhone
        string purpose
        string pinDigest "HMAC-SHA256"
        string status "ACTIVE | USED | EXPIRED | REVOKED"
        Date validFrom
        Date expiresAt
        Date usedAt
        ObjectId verifiedBy FK
        ObjectId gateId FK
        Date createdAt
        Date updatedAt
    }

    RECURRING_PASS {
        ObjectId _id PK
        ObjectId residentId FK
        string staffName
        string staffType
        string phone
        Date validFrom
        Date validUntil
        string status "ACTIVE | SUSPENDED | EXPIRED"
        Date createdAt
        Date updatedAt
    }

    ENTRY_LOG {
        ObjectId _id PK
        string visitorName
        string visitorPhone
        string purpose
        ObjectId residentId FK
        ObjectId passId FK
        ObjectId guardId FK
        ObjectId gateId FK
        string visitorType "EXPECTED | WALK_IN | RECURRING"
        string decision "APPROVED | REJECTED | PENDING"
        Date entryAt
        Date exitAt
        string rejectionReason
        Date createdAt
        Date updatedAt
    }

    SOS_ALERT {
        ObjectId _id PK
        ObjectId residentId FK
        ObjectId acknowledgedBy FK
        string status "OPEN | ACKNOWLEDGED | RESOLVED"
        Date acknowledgedAt
        Date resolvedAt
        Date createdAt
        Date updatedAt
    }

    AUTH_SESSION {
        ObjectId _id PK
        string sessionId UK
        ObjectId userId FK
        Date expiresAt
        Date revokedAt
        Date lastUsedAt
        Date createdAt
        Date updatedAt
    }
```

---

## 5. Activity Diagrams

### 5.1 Pre-Approved Visitor Pass & Gate Entry Flow
```mermaid
stateDiagram-v2
    [*] --> ResidentLogin
    ResidentLogin --> InputVisitorDetails: Select purpose & visitor name
    InputVisitorDetails --> GeneratePass: Click Generate Pass
    GeneratePass --> DisplayOneTimePin: Server returns 6-digit PIN
    DisplayOneTimePin --> SharePinVerbal: Resident communicates PIN to Visitor
    SharePinVerbal --> VisitorArrivesAtGate: Visitor reaches Checkpoint
    VisitorArrivesAtGate --> GuardEntersPin: Visitor recites PIN verbally
    GuardEntersPin --> ServerHmacVerification: Guard submits PIN & Gate ID

    state ServerHmacVerification {
        [*] --> CheckHmac
        CheckHmac --> CheckStatus: Matching pass found
        CheckStatus --> AtomicConsume: ACTIVE and Valid Date
        CheckStatus --> RejectPass: EXPIRED / USED / REVOKED
        CheckHmac --> RejectPass: No matching pass
    }

    RejectPass --> DisplayRejection: Guard rejects entry
    DisplayRejection --> [*]

    AtomicConsume --> RecordEntryLog: Create check-in timestamp
    RecordEntryLog --> SocketPushNotification: Broadcast to flat & user room
    SocketPushNotification --> DispatchEmail: Asynchronous SMTP email
    RecordEntryLog --> DisplayApproval: Show visitor & flat on Guard screen
    DisplayApproval --> BarrierOpened: Visitor enters society
    BarrierOpened --> CheckOutVisitor: Visitor leaves gate
    CheckOutVisitor --> [*]
```

### 5.2 Walk-in Visitor Approval Flow
```mermaid
stateDiagram-v2
    [*] --> VisitorAtGate: Unannounced visitor arrives
    VisitorAtGate --> GuardRegistersWalkIn: Guard inputs name, phone & target flat
    GuardRegistersWalkIn --> CreatePendingLog: Server creates EntryLog (PENDING)
    CreatePendingLog --> PushToResident: Socket.IO emit (walkin:requested)
    PushToResident --> ResidentReview: Resident sees real-time approval banner

    state ResidentReview {
        [*] --> Choice
        Choice --> Approve: Click Approve Entry
        Choice --> Decline: Click Decline Entry
        Choice --> Timeout: 15 minutes expire without action
    }

    Approve --> SetApproved: Update decision APPROVED & entryAt=now
    Decline --> SetRejected: Update decision REJECTED & reason
    Timeout --> SetRejected: Auto-expired by server

    SetApproved --> SocketToGuard: Push walkin:decided (APPROVED) to Gate
    SetRejected --> SocketToGuard: Push walkin:decided (REJECTED) to Gate

    SocketToGuard --> GuardAction: Guard admits or turns away visitor
    GuardAction --> [*]
```

---

## 6. Class Diagram

```mermaid
classDiagram
    class User {
        +ObjectId id
        +String fullName
        +String username
        +String email
        +String phone
        +String passwordHash
        +Role role
        +ObjectId flatId
        +ObjectId[] assignedGateIds
        +Boolean isActive
        +toJSON() Object
    }

    class Flat {
        +ObjectId id
        +String wing
        +String flatNumber
        +ObjectId[] residentIds
        +Boolean isActive
    }

    class Gate {
        +ObjectId id
        +String name
        +String code
        +String location
        +Boolean isActive
    }

    class VisitorPass {
        +ObjectId id
        +ObjectId residentId
        +String visitorName
        +String visitorPhone
        +String purpose
        +String pinDigest
        +PassStatus status
        +Date validFrom
        +Date expiresAt
        +Date usedAt
        +ObjectId verifiedBy
        +ObjectId gateId
        +toJSON() Object
    }

    class EntryLog {
        +ObjectId id
        +String visitorName
        +String visitorPhone
        +String purpose
        +ObjectId residentId
        +ObjectId passId
        +ObjectId guardId
        +ObjectId gateId
        +VisitorType visitorType
        +EntryDecision decision
        +Date entryAt
        +Date exitAt
        +String rejectionReason
    }

    class SosAlert {
        +ObjectId id
        +ObjectId residentId
        +ObjectId acknowledgedBy
        +SosStatus status
        +Date acknowledgedAt
        +Date resolvedAt
    }

    class AuthSession {
        +ObjectId id
        +String sessionId
        +ObjectId userId
        +Date expiresAt
        +Date revokedAt
        +Date lastUsedAt
        +isValid() Boolean
        +isRevoked() Boolean
        +isExpired() Boolean
    }

    User "1" --> "0..*" AuthSession : maintains
    User "1" --> "0..1" Flat : resides in
    User "1" --> "0..*" Gate : assigned to
    User "1" --> "0..*" VisitorPass : issues
    User "1" --> "0..*" EntryLog : logs
    VisitorPass "0..1" --> "1" EntryLog : authorizes
    Gate "1" --> "0..*" EntryLog : checkpoint
    User "1" --> "0..*" SosAlert : triggers
```

---

## 7. Object Diagram (Concrete Runtime Snapshot)

A concrete runtime snapshot illustrating an active expected visitor pass verification scenario:

```mermaid
classDiagram
    class AdminUser {
        id = "usr_001"
        fullName = "Society Administrator"
        role = "ADMIN"
    }

    class Flat_A101 {
        id = "flt_101"
        wing = "A"
        flatNumber = "101"
    }

    class Resident_Alice {
        id = "usr_002"
        fullName = "Alice Sharma"
        username = "alice101"
        role = "RESIDENT"
        flatId = "flt_101"
    }

    class Guard_Bob {
        id = "usr_003"
        fullName = "Bob Security"
        username = "bob_guard"
        role = "GUARD"
        assignedGateIds = ["gate_01"]
    }

    class Gate_North {
        id = "gate_01"
        name = "North Gate"
        code = "GATE-N1"
    }

    class Pass_Swiggy {
        id = "pass_555"
        visitorName = "Swiggy Delivery"
        purpose = "Food Delivery"
        pinDigest = "4f2a7b8e...hmac"
        status = "ACTIVE"
        expiresAt = "2026-10-30T16:00:00Z"
    }

    Resident_Alice --> Flat_A101 : resident
    Guard_Bob --> Gate_North : on duty
    Resident_Alice --> Pass_Swiggy : pre-approved
```

---

## 8. Sequence Diagram: PIN Verification & Cross-Device Notification

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitor
    actor G as Security Guard
    participant UI_G as Guard Dashboard
    participant API as Express API
    participant DB as MongoDB
    participant RT as Socket.IO Server
    participant SMTP as Nodemailer SMTP
    participant UI_R as Resident Dashboard
    actor R as Resident

    V->>G: Recites 6-digit PIN verbally ("481029")
    G->>UI_G: Inputs PIN on keypad & selects Gate
    UI_G->>API: POST /api/guard/visitor-passes/verify { pin, gateId }
    Note over API: Computes HMAC-SHA256(pin, PIN_HASH_SECRET)
    API->>DB: findOne({ pinDigest })
    DB-->>API: Returns VisitorPass document (ACTIVE)
    API->>DB: findOneAndUpdate({ _id, status: 'ACTIVE' }, { status: 'USED', ... })
    Note over API,DB: Atomic consumption guarantees zero double-use
    API->>DB: create EntryLog { visitorName, gateId, entryAt, ... }
    DB-->>API: EntryLog saved
    API-->>UI_G: HTTP 200 { verified: true, visitor, resident, flat }
    UI_G->>G: Displays "Approved: Food Delivery for Flat A-101"

    par Real-Time In-App Push
        API->>RT: emit('visitor:verified', payload)
        RT->>UI_R: Push to room "flat:A-101"
        UI_R->>R: Banner & Sound: "Visitor Entered: Swiggy at North Gate"
    and Asynchronous Transactional Email
        API->>SMTP: sendVisitorVerifiedEmail(resident.email, payload)
        SMTP-->>R: Email notification delivered to mailbox
    end
```

---

## 9. Collaboration / Communication Diagram

```mermaid
graph LR
    G[1: Security Guard] -->|1.1: Inputs verbal PIN| UI_G[Guard UI]
    UI_G -->|1.2: POST /verify| CTRL[VisitorPassController]
    CTRL -->|1.3: verifyAndConsumePass| SVC[VisitorPassService]
    SVC -->|1.4: HMAC Hash| PIN[PinUtil]
    SVC -->|1.5: Atomic Update| DB[(MongoDB)]
    SVC -->|1.6: emit visitor:verified| BUS[DomainEventEmitter]
    BUS -->|1.7: Broadcast| SOCK[SocketServer]
    BUS -->|1.8: Send Email| MAIL[EmailService]
    SOCK -->|1.9: WebSocket push| UI_R[Resident UI]
    MAIL -->|1.10: SMTP dispatch| MBOX[Resident Mailbox]
```

---

## 10. State Transition Diagrams

### 10.1 VisitorPass Lifecycle
```mermaid
stateDiagram-v2
    [*] --> ACTIVE: Created by Resident (HMAC digest stored)
    ACTIVE --> USED: Guard verifies PIN at Checkpoint (atomic consume)
    ACTIVE --> EXPIRED: Current time exceeds expiresAt
    ACTIVE --> REVOKED: Resident clicks Revoke Pass
    USED --> [*]: Historical Record Preserved
    EXPIRED --> [*]: Historical Record Preserved
    REVOKED --> [*]: Historical Record Preserved
```

### 10.2 Emergency SOS Lifecycle
```mermaid
stateDiagram-v2
    [*] --> OPEN: Resident triggers SOS button
    OPEN --> ACKNOWLEDGED: Guard on duty clicks Acknowledge
    ACKNOWLEDGED --> RESOLVED: Guard clicks Resolve Incident
    RESOLVED --> [*]: Audited Historical Incident Record
```

### 10.3 Walk-in Approval Lifecycle
```mermaid
stateDiagram-v2
    [*] --> PENDING: Guard registers walk-in at Gate
    PENDING --> APPROVED: Resident clicks Approve Entry within 15 min
    PENDING --> REJECTED: Resident clicks Decline Entry
    PENDING --> REJECTED: 15-minute TTL timeout expires
    APPROVED --> [*]: EntryLog entryAt timestamp set
    REJECTED --> [*]: Entry turned away at gate
```
