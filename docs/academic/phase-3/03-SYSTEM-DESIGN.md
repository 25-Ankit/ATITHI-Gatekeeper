# ATITHI – Phase III: System Design Specification

**Project Title:** ATITHI – Digital Society Visitor Management System  
**Academic Phase:** Phase III – System Design  
**Date:** 30 October 2026  
**Status:** Completed Academic Deliverable  

---

## 1. Component Diagram

The Component Diagram details the structural modules of the ATITHI platform, clearly depicting client components, server middleware, domain services, database collections, and external protocols.

```mermaid
graph TD
    subgraph Client Application (React 18 + TypeScript)
        UI[Views: RoleSelector, LoginScreen, Dashboards]
        CTX[AuthProvider & SocketProvider]
        API_C[Centralized apiClient (Fetch + CSRF)]
        SOCK_C[Socket.IO Client (withCredentials)]
    end

    subgraph Node.js / Express Server
        subgraph Security & Routing Middleware
            CORS[cors: Credentials enabled]
            COOKIE[cookie-parser]
            CSRF[csrf-csrf: Double Submit Cookie]
            AUTH_MW[requireAuth & requireRole]
            ORIGIN[originCheck]
            RATE[loginRateLimiter]
        end

        subgraph Controllers
            AUTH_CTRL[authController]
            ADM_CTRL[adminControllers: Flats, Gates, Users]
            RES_CTRL[residentControllers: Passes, Walkins, Staff, SOS]
            GRD_CTRL[guardControllers: Verify, Entries, SOS]
        end

        subgraph Domain Services & Business Logic
            USER_SVC[userService & sessionService]
            FLAT_SVC[flatService & gateService]
            PASS_SVC[visitorPassService]
            WALK_SVC[walkInService]
            REC_SVC[recurringPassService]
            SOS_SVC[sosService]
            LOG_SVC[entryLogService]
        end

        subgraph Real-Time & Event Dispatch
            BUS[Domain EventEmitter]
            SOCK_S[Socket.IO Server & Room Manager]
            MAIL_S[Nodemailer Email Service]
        end
    end

    subgraph Database Layer (MongoDB Atlas)
        M_USER[(User Collection)]
        M_FLAT[(Flat Collection)]
        M_GATE[(Gate Collection)]
        M_PASS[(VisitorPass Collection)]
        M_LOG[(EntryLog Collection)]
        M_SOS[(SosAlert Collection)]
        M_SESS[(AuthSession Collection)]
    end

    subgraph External Infrastructure
        SMTP[Configured SMTP Gateway (e.g. Gmail)]
    end

    UI --> CTX
    CTX --> API_C
    CTX --> SOCK_C
    API_C -->|HTTP / JSON| Security & Routing Middleware
    SOCK_C -->|WebSocket + Cookie| SOCK_S

    Security & Routing Middleware --> Controllers
    Controllers --> Domain Services & Business Logic
    Domain Services & Business Logic --> Database Layer
    Domain Services & Business Logic --> BUS
    BUS --> SOCK_S
    BUS --> MAIL_S
    MAIL_S --> SMTP
```

---

## 2. Package Diagram

The Package Diagram documents code modularity and dependency layers adhering to Clean Architecture principles:

```mermaid
graph TD
    subgraph Presentation Layer (src/)
        PKG_COMP[components: Admin, Resident, Guard, Login]
        PKG_CTX[context: AuthContext]
        PKG_RT_FE[realtime: SocketProvider, socketClient]
        PKG_API[api: apiClient, adminApi, residentApi, guardApi]
    end

    subgraph Server Routing Layer (server/routes/)
        PKG_ROUTER[auth.routes, admin.routes, resident.routes, guard.routes, health.routes]
    end

    subgraph Middleware Layer (server/middleware/)
        PKG_MW[auth, csrf, originCheck, loginRateLimiter, validate, errorMiddleware]
    end

    subgraph Controller Layer (server/controllers/)
        PKG_CTRL[adminFlat, adminGate, adminUser, residentPass, guardPass, entryLog, walkIn, sos]
    end

    subgraph Domain Service Layer (server/services/)
        PKG_SVC[flatService, gateService, userService, visitorPassService, walkInService, sosService, entryLogService, emailService]
    end

    subgraph Server Realtime Layer (server/realtime/)
        PKG_RT[socketServer, socketAuth, socketRooms, socketEvents, eventEmitter]
    end

    subgraph Data Access Layer (server/models/)
        PKG_MODELS[User, Flat, Gate, VisitorPass, RecurringPass, EntryLog, SosAlert, AuthSession]
    end

    subgraph Utility Layer (server/utils/)
        PKG_UTILS[pin, password, jwt, ApiError, response, logger]
    end

    PKG_COMP --> PKG_CTX
    PKG_COMP --> PKG_API
    PKG_CTX --> PKG_API
    PKG_CTX --> PKG_RT_FE
    PKG_API --> PKG_ROUTER

    PKG_ROUTER --> PKG_MW
    PKG_ROUTER --> PKG_CTRL
    PKG_CTRL --> PKG_SVC
    PKG_SVC --> PKG_MODELS
    PKG_SVC --> PKG_UTILS
    PKG_SVC --> PKG_RT
    PKG_RT --> PKG_MODELS
```

---

## 3. Deployment Diagram

The Deployment Diagram details physical and containerized node execution across client browsers, reverse proxies, Node.js runtime, and cloud database clusters:

```mermaid
graph TD
    subgraph Client Device (Desktop / Tablet / Mobile Browser)
        BRW[Modern Web Browser - Chrome, Firefox, Safari]
        REACT_APP[Vite React SPA in Memory]
        BRW --> REACT_APP
    end

    subgraph Web & Application Server (Node.js Environment)
        VITE_PROXY[Reverse Proxy / Static Asset Server]
        NODE[Node.js v20+ Runtime Environment]
        EXPRESS[Express.js Application (Port 3001)]
        SOCK_IO[Socket.IO Server Engine]
        NODE --> EXPRESS
        NODE --> SOCK_IO
    end

    subgraph Cloud Database Tier (MongoDB Atlas)
        PRIMARY[(Primary Replica Set Node)]
        SEC1[(Secondary Replica Set Node)]
        SEC2[(Secondary Replica Set Node)]
        PRIMARY --- SEC1
        PRIMARY --- SEC2
    end

    subgraph Transactional Email Gateway
        SMTP_SERVER[Zero-Cost SMTP Server: Gmail / Mailtrap]
    end

    REACT_APP -->|HTTPS REST with atithi_session cookie| EXPRESS
    REACT_APP -->|WSS WebSocket with atithi_session cookie| SOCK_IO
    EXPRESS -->|Mongoose ODM / TCP 27017 TLS| PRIMARY
    NODE -->|SMTP TLS Port 587| SMTP_SERVER
```

---

## 4. End-to-End System Flowchart

The System Flowchart maps out decision paths from public landing to dashboard operations:

```mermaid
flowchart TD
    START([Start / User Navigates to ATITHI]) --> CHECK_SESS{Existing Session Cookie?}
    CHECK_SESS -- Yes --> VERIFY_ME[Call GET /api/auth/me]
    VERIFY_ME --> ME_OK{Valid Active User?}
    ME_OK -- Yes --> ROUTE_ROLE{Server-Verified Role}
    ME_OK -- No --> LANDING[Show Landing Page / RoleSelector]
    CHECK_SESS -- No --> LANDING

    LANDING --> LOGIN_SCR[User Navigates to LoginScreen]
    LOGIN_SCR --> INPUT_CREDS[Input Username/Email & Password]
    INPUT_CREDS --> POST_LOGIN[Call POST /api/auth/login]
    POST_LOGIN --> CRED_CHECK{Valid & Active?}
    CRED_CHECK -- No --> SHOW_ERR[Display Error Alert] --> LOGIN_SCR
    CRED_CHECK -- Yes --> SET_COOKIE[Server Sets httpOnly Cookie] --> ROUTE_ROLE

    ROUTE_ROLE -- ADMIN --> ADMIN_DASH[Admin Dashboard: Analytics, Flats, Gates, Users]
    ROUTE_ROLE -- RESIDENT --> RES_DASH[Resident Dashboard: Passes, Walkins, Staff, SOS]
    ROUTE_ROLE -- GUARD --> GUARD_DASH[Guard Dashboard: Verify PIN, Entries, Walkin, SOS]

    RES_DASH --> RES_ACTION{Resident Action}
    RES_ACTION -- Pre-Approve Pass --> GEN_PIN[Server Generates 6-Digit PIN] --> SHOW_MODAL[Modal: Display Verbal PIN Once]
    RES_ACTION -- Walkin Alert --> APPROVE_WALK[Click Approve / Decline] --> UPDATE_WALKIN[Server Updates EntryLog & Notifies Gate]
    RES_ACTION -- Emergency --> CONFIRM_SOS[Confirm Emergency SOS] --> BROADCAST_SOS[Push Red Alert to All Guards]

    GUARD_DASH --> GUARD_ACTION{Guard Action}
    GUARD_ACTION -- Verify PIN --> KEYPAD_IN[Input 6-Digit Verbal PIN] --> ATOMIC_VERIFY[Server Consumes Pass & Creates EntryLog]
    GUARD_ACTION -- Checkout --> MARK_EXIT[Set exitAt Timestamp]
    GUARD_ACTION -- SOS Event --> ACK_SOS[Acknowledge / Resolve Incident]
```

---

## 5. Structure Chart (Modular Hierarchy)

```
ATITHI Visitor Management System
├── 1.0 Authentication & Session Control
│   ├── 1.1 Credential Verification (bcrypt.compare)
│   ├── 1.2 Session Token Generation (JWT HMAC-SHA256)
│   ├── 1.3 Database Session Lifecycle (AuthSession)
│   ├── 1.4 CSRF Protection (csrf-csrf double submit)
│   └── 1.5 Rate Limiting (express-rate-limit)
├── 2.0 Society Configuration (Admin)
│   ├── 2.1 Wing & Flat Management
│   ├── 2.2 Security Gate Checkpoint Management
│   └── 2.3 User Account Provisioning & Role Allotment
├── 3.0 Visitor Access Control
│   ├── 3.1 Resident Visitor Pass Pre-Approval
│   │   ├── 3.1.1 Cryptographic 6-Digit PIN Generation
│   │   ├── 3.1.2 Keyed HMAC-SHA256 Storage
│   │   └── 3.1.3 One-Time Unpersisted PIN Modal
│   ├── 3.2 Guard PIN Verification & Atomic Consumption
│   ├── 3.3 Walk-in Visitor Registration & Approval Pipeline
│   └── 3.4 Recurring Domestic Staff Pass Verification
├── 4.0 Visitor Movement & Audit Trail
│   ├── 4.1 Gate Check-In Timestamp Recording
│   ├── 4.2 Gate Check-Out Departure Recording
│   └── 4.3 CSV Entry Report Export
├── 5.0 Emergency SOS Incident Response
│   ├── 5.1 One-Touch Emergency Trigger
│   ├── 5.2 Multi-Console Guard & Admin Red Alert Broadcast
│   └── 5.3 Guard Acknowledgement & Resolution Audit
└── 6.0 Multi-Channel Notification Dispatch
    ├── 6.1 Server-Controlled Socket.IO Room Broadcasts
    └── 6.2 Zero-Cost Asynchronous SMTP Email Delivery
```
