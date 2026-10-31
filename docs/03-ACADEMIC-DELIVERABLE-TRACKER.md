# ATITHI – Academic Deliverable Tracker

**Document type:** Tracking of academic project phases and deliverables  
**Audit date:** 30 October 2026 (Updated Post-Stage 5)  
**Status legend:** Complete = fully authored and verified in repo | In Progress = under active development | Pending = scheduled for future phase  

---

## Phase I – Preliminary Investigation
*Location:* `docs/academic/phase-1/01-PRELIMINARY-INVESTIGATION.md`

| # | Deliverable | Status | Location / Artifact | Notes |
|---|---|---|---|---|
| 1.1 | Synopsis | Complete | `phase-1/01-PRELIMINARY-INVESTIGATION.md` | Problem statement, objectives, and scope |
| 1.2 | Current system description | Complete | `phase-1/01-PRELIMINARY-INVESTIGATION.md` | Manual paper register and analog intercom analysis |
| 1.3 | Proposed system description | Complete | `phase-1/01-PRELIMINARY-INVESTIGATION.md` | Cryptographic 6-digit PIN and digital society platform |
| 1.4 | Feasibility study | Complete | `phase-1/01-PRELIMINARY-INVESTIGATION.md` | Technical, operational, economic, legal, and schedule feasibility |

**Phase I Status: Complete (4/4).**

---

## Phase II – System Analysis
*Location:* `docs/academic/phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md`

| # | Deliverable | Status | Location / Artifact | Notes |
|---|---|---|---|---|
| 2.1 | Event Table | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | Complete catalogue of system events, triggers, and responses |
| 2.2 | Use Case Diagram | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | Mermaid diagram with Admin, Resident, Guard, and Visitor actors |
| 2.3 | Entity Relationship Diagram | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | Detailed ERD matching all 8 Mongoose schemas |
| 2.4 | Activity Diagram | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | Activity flows for pass entry and walk-in visitor approval |
| 2.5 | Class Diagram | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | Domain classes, methods, and relationships |
| 2.6 | Object Diagram | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | Concrete runtime instance snapshot |
| 2.7 | Sequence Diagram | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | Pass verification, atomic consumption, and socket/email dispatch |
| 2.8 | Collaboration Diagram | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | Communication flow between UI, controllers, and services |
| 2.9 | State Diagram | Complete | `phase-2/02-SYSTEM-ANALYSIS-AND-DIAGRAMS.md` | State lifecycles for VisitorPass, SosAlert, and WalkIn |

**Phase II Status: Complete (9/9).**

---

## Phase III – System Design
*Location:* `docs/academic/phase-3/03-SYSTEM-DESIGN.md`

| # | Deliverable | Status | Location / Artifact | Notes |
|---|---|---|---|---|
| 3.1 | Component Diagram | Complete | `phase-3/03-SYSTEM-DESIGN.md` | React client, Express middleware, services, and MongoDB Atlas |
| 3.2 | Package Diagram | Complete | `phase-3/03-SYSTEM-DESIGN.md` | Presentation, Middleware, Controllers, Services, Models, Realtime |
| 3.3 | Deployment Diagram | Complete | `phase-3/03-SYSTEM-DESIGN.md` | Client browser, Node.js runtime, MongoDB Atlas replica set, SMTP |
| 3.4 | System Flowchart | Complete | `phase-3/03-SYSTEM-DESIGN.md` | End-to-end flowchart covering auth, pass, walk-in, and SOS |
| 3.5 | Structure Chart | Complete | `phase-3/03-SYSTEM-DESIGN.md` | Modular functional decomposition hierarchy |

**Phase III Status: Complete (5/5).**

---

## Phase IV – System Coding
*Location:* `docs/academic/phase-4/04-SYSTEM-CODING.md`

| # | Deliverable | Status | Location / Artifact | Notes |
|---|---|---|---|---|
| 4.1 | Menu Tree / Sitemap | Complete | `phase-4/04-SYSTEM-CODING.md` | Complete Admin, Resident, and Guard navigation tree |
| 4.2 | Data Dictionary | Complete | `phase-4/04-SYSTEM-CODING.md` | All 8 Mongoose models with fields, types, refs, and validations |
| 4.3 | Design Patterns Used | Complete | `phase-4/04-SYSTEM-CODING.md` | MVC, Middleware, Observer, Singleton, Provider patterns |
| 4.4 | Source Code | Complete | `server/` and `src/` | 100% production-quality TypeScript and Express backend |

**Phase IV Status: Complete (4/4).**

---

## Phase V – System Implementation
*Location:* `docs/academic/phase-5/05-SYSTEM-IMPLEMENTATION-AND-MANUALS.md`

| # | Deliverable | Status | Location / Artifact | Notes |
|---|---|---|---|---|
| 5.1 | Final project submission | Complete | Complete repository packaging | All source code, configs, and test suites ready |
| 5.2 | Testing & Evidence | Complete | `server/test/` (19 suites) | 147 automated tests passing with 100% pass rate |
| 5.3 | System UI Representations | Complete | `phase-5/05-SYSTEM-IMPLEMENTATION-AND-MANUALS.md` | ASCII wireframes of real running dashboard screens |
| 5.4 | Documentation – soft copy | Complete | `docs/` & `docs/academic/` | 8 core specifications + 5 academic phase packages |
| 5.5 | Operation Manuals | Complete | `phase-5/05-SYSTEM-IMPLEMENTATION-AND-MANUALS.md` | Dedicated Admin, Resident, and Guard operation manuals |

**Phase V Status: Complete (5/5).**

---

## Phase Summary

| Phase | Total Deliverables | Complete | Notes |
|---|---|---|---|
| **Phase I – Preliminary Investigation** | 4 | 4 | 100% complete in `docs/academic/phase-1/` |
| **Phase II – System Analysis** | 9 | 9 | 100% complete in `docs/academic/phase-2/` |
| **Phase III – System Design** | 5 | 5 | 100% complete in `docs/academic/phase-3/` |
| **Phase IV – System Coding** | 4 | 4 | 100% complete in `docs/academic/phase-4/` |
| **Phase V – System Implementation** | 5 | 5 | 100% complete in `docs/academic/phase-5/` |
| **Total Deliverables** | **27** | **27** | **100% Academic Deliverable Completion** |

---

## Academic Contradictions Resolution Matrix

| Academic Requirement | Code Implementation | Status |
|---|---|---|
| Centralized persistent database (C-01) | MongoDB Atlas + Mongoose backend; all React dashboards connect via API client | **Resolved** |
| Exactly 6-digit PIN (P-01, R-04) | Generated via crypto.randomInt(), stored as HMAC-SHA256 digest, displayed once in UI | **Resolved** |
| Secure role-based access (C-03) | Backend enforced (bcrypt, JWT, cookies, CSRF, requireRole); verified session restored on mount | **Resolved** |
| Real-time cross-device notifications (C-06) | Authenticated Socket.IO server with room isolation + Nodemailer email integration | **Resolved** |
| Visitor entry AND exit records (C-04) | Check-in and check-out endpoints implemented and integrated into Guard Dashboard | **Resolved** |
| Walk-in visitor registration (G-09) | Guard registers walk-in; resident approves/declines in Resident Dashboard | **Resolved** |
| Gate assignment for guards (G-02) | Guard gate context checked on server and displayed in Guard Dashboard | **Resolved** |
| Revocable PINs (P-04) | Resident revoke pass action implemented and integrated | **Resolved** |
| Recurring pass daily reset (R-07) | Recurring pass CRUD, suspension, and guard check-in logging integrated | **Resolved** |
| Account update (A-03, A-07) | Admin user account management and soft-deactivation integrated | **Resolved** |
| Report export (A-18) | Admin entries and SOS reports endpoints implemented with CSV export button | **Resolved** |
| Resident visitor history (R-09) | Resident visitor history tab integrated in Resident Dashboard | **Resolved** |
| Retrospective Manual Entry (G-14) | Guard logs visitors already inside with reason audit, gate validation, socket/email notifications | **Resolved** |
| Global Button Theme Update | All buttons unified to black and dark-blue tokens with strict preservation of white theme | **Resolved** |
