# ATITHI – Phase I: Preliminary Investigation Report

**Project Title:** ATITHI – Digital Society Visitor Management System  
**Academic Phase:** Phase I – Preliminary Investigation  
**Author:** AI Software Engineering Agent (antigravity)  
**Date:** 30 October 2026  
**Status:** Completed Academic Deliverable  

---

## 1. Project Synopsis

Residential cooperative housing societies, gated communities, and apartment complexes face critical security vulnerabilities and administrative inefficiencies due to outdated manual visitor management techniques. Paper registers maintained at security guard checkpoints suffer from illegible handwriting, falsified contact details, lack of identity verification, and zero auditability. Crucially, residents possess no real-time visibility into who enters the premises on their behalf until a visitor physically arrives at their door.

**ATITHI** (Sanskrit for "Guest") is an enterprise-grade digital visitor management system engineered to modernize society entry security. It establishes a multi-tiered, role-based platform serving three primary stakeholders: **Society Administrators**, **Residents**, and **Security Guards**.

Visitors require no native smartphone application, registration, or login credentials. Instead, residents pre-approve expected visitors (guests, couriers, food delivery agents) by generating an unpredictable, cryptographically secure 6-digit one-time PIN (generated via Node.js `crypto.randomInt()` and stored strictly as an HMAC-SHA256 digest). The resident verbally communicates this PIN to the visitor via telephone or messaging. Upon arrival at the gate, the visitor verbally recites the PIN to the security guard, who verifies it through the guard checkpoint interface. Upon atomic verification, the visitor pass is marked as used, entry is recorded with check-in timestamps, and immediate push notifications are transmitted across the resident's devices via Socket.IO and transactional SMTP email.

For unexpected walk-in visitors, security guards register an approval request at the gate, prompting a real-time push notification to the resident's dashboard for instant one-tap approval or rejection. Furthermore, ATITHI integrates a one-touch Emergency SOS alert system and daily domestic staff passes (maids, cooks, drivers).

---

## 2. Introduction

Modern urban living centers around high-density gated societies comprising hundreds to thousands of individual residential flats. Gate security represents the first line of defense against unauthorized intrusion, theft, harassment, and trespassing. Despite significant technological advancements in residential living, entrance management has remained largely analog.

ATITHI introduces a secure, scalable web architecture built upon React 18, TypeScript, Tailwind CSS, Node.js, Express.js, MongoDB Atlas (Mongoose), Socket.IO, and Nodemailer. By adopting web standards, ATITHI operates cross-platform on desktops, tablets (guard gate stations), and mobile browsers without requiring native app-store distribution.

---

## 3. Problem Statement

Manual visitor management in gated residential complexes exhibits five fundamental systemic failures:
1. **Unverifiable Visitor Identity:** Visitors frequently write fictitious names and phone numbers in paper logbooks. Security guards cannot verify the accuracy of handwritten entries during peak arrival hours.
2. **Lack of Resident Awareness:** Residents are unaware of visitor arrivals until the intercom rings or the visitor knocks at the door, compromising privacy and physical safety.
3. **Data Loss & Tampering:** Paper logbooks are prone to physical deterioration, water damage, page tearing, and loss. Historical inspection or forensic audit during security incidents is practically impossible.
4. **Intercom Congestion & Delay:** Telephone and intercom-based gate approvals cause gate bottlenecks, traffic queues outside the society gates, and guard frustration.
5. **No Instant Emergency Channel:** Residents facing domestic emergencies, medical crises, or physical danger lack an immediate silent channel to alert gate security.

---

## 4. Existing System

The existing system in traditional societies relies on physical paper registers and analog EPABX intercom lines:
1. A visitor arrives at the society entrance gate.
2. The security guard requests the visitor's name, phone number, and destination flat.
3. The visitor hand-writes these details into a paper register.
4. The guard dials the resident's flat via the intercom.
5. If the resident answers, the guard verbally asks for entry permission.
6. If approved, the guard raises the boom barrier or opens the gate.

---

## 5. Disadvantages of the Existing System

| Defect Category | Existing Manual System Failure |
|---|---|
| **Security** | Zero authentication; anyone can enter a fake name, phone number, or flat number. |
| **Integrity** | Paper registers can be altered, stolen, destroyed, or lost. |
| **Privacy** | Any subsequent visitor or delivery driver waiting at the desk can view previous visitors' personal names and mobile numbers written on open pages. |
| **Efficiency** | Intercom lines are frequently busy, unanswered, or broken, causing security queues. |
| **Auditability** | Generating analytical reports on visitor volume, peak traffic hours, or recurring staff attendance requires manual page-by-page tallying. |
| **Safety** | No mechanism for residents to trigger instant silent emergency alerts to security staff. |

---

## 6. Proposed System (ATITHI)

ATITHI replaces manual registers and intercom dependency with a cryptographic, role-based digital management system:
1. **Pre-Approved Visitor Passes:** Residents generate a 6-digit one-time PIN in advance with custom validity periods (up to 24 hours).
2. **Cryptographic Integrity:** Plaintext PINs are never stored in the database. The server hashes PINs using HMAC-SHA256 with a dedicated `PIN_HASH_SECRET`. The PIN is displayed once to the resident and never logged.
3. **Guard PIN Checkpoint:** The guard inputs the verbal PIN into a digital keypad. The backend atomically consumes the pass and creates an entry log, returning safe resident and flat information.
4. **Walk-In Visitor Approval:** Guards can register unannounced visitors. The resident receives an immediate real-time push alert to approve or decline the visit.
5. **Daily Staff Passes:** Domestic staff (housekeepers, cooks, drivers) receive recurring passes that can be activated or suspended with a single tap.
6. **One-Tap Emergency SOS:** Residents can trigger an instant emergency alert that sounds and flashes red on all security guards' checkpoint screens.
7. **Comprehensive Audit Logs & Analytics:** Administrators have real-time access to society entry records, peak visitor hours, category breakdowns, and downloadable CSV reports.

---

## 7. Advantages of the Proposed System

- **Zero-Friction for Visitors:** Visitors do not need to download apps, register accounts, or scan complex QR codes. They simply state a 6-digit PIN verbally.
- **Enhanced Resident Safety:** Residents approve entries in advance or on-demand from any connected device.
- **Privacy Preservation:** Phone numbers and personal details are masked and not exposed on public paper logs.
- **Atomic Concurrency Protection:** Pass consumption prevents race conditions and PIN replay attacks.
- **Accurate Timestamps:** Digital check-in and check-out logs record exact arrival and departure times.
- **Cross-Device In-App Awareness:** Powered by authenticated Socket.IO rooms for instantaneous delivery.
- **Zero Ongoing Licensing Costs:** Utilizes standard open-source technologies and free SMTP rather than expensive third-party notification APIs.

---

## 8. Objectives

1. Develop a web-based, mobile-responsive visitor management system for residential cooperative societies.
2. Provide secure role-based access control for Administrators, Residents, and Security Guards using HTTP-only cookies and CSRF double-submit protection.
3. Enforce cryptographic 6-digit PIN generation (`crypto.randomInt()`) and HMAC-SHA256 verification.
4. Eliminate physical logbooks and intercom bottleneck delays.
5. Support a complete walk-in approval lifecycle with 15-minute auto-expiration.
6. Implement recurring domestic staff pass tracking with guard check-in verification.
7. Provide an emergency SOS alerting pipeline with guard acknowledgement and resolution audit logs.
8. Deliver real-time notifications via Socket.IO and transactional email via Nodemailer SMTP.
9. Satisfy all academic requirements of the 5-phase software development lifecycle.

---

## 9. Project Scope

### In-Scope
- User authentication and role-based authorization (ADMIN, RESIDENT, GUARD).
- Society configuration: Wings, Flats, and Security Gates CRUD.
- Account provisioning and soft-deactivation session invalidation.
- Pre-approved visitor pass generation, revocation, and atomic PIN verification.
- Walk-in visitor registration, resident push notifications, and resident approval/rejection.
- Daily recurring staff pass management and gate check-in logging.
- Check-in and check-out visitor timestamp recording.
- Emergency SOS trigger, guard acknowledgement, resolution, and admin incident history.
- Real-time in-app Socket.IO push communication across server-controlled rooms.
- Free transactional email notifications via Nodemailer SMTP.
- Administrative analytics, Recharts visualization, and CSV report export.

### Out-of-Scope (Future Enhancements)
- Automated Automated License Plate Recognition (ALPR) cameras.
- Facial recognition biometric checkpoints.
- Society accounting and monthly maintenance billing modules.

---

## 10. Feasibility Study

### 10.1 Technical Feasibility
- **Frontend:** React 18, TypeScript 5.5, Tailwind CSS 3.4, and Vite 5 provide ultra-fast compilation, strict type safety, and zero-lag rendering.
- **Backend:** Node.js 20+ and Express.js 4.19 offer an asynchronous, event-driven runtime ideal for I/O-intensive REST APIs and WebSocket traffic.
- **Database:** MongoDB Atlas (Mongoose 8/9) provides a schematized, indexed NoSQL document database supporting flexible nested entities, atomic updates (`findOneAndUpdate`), and aggregation pipelines.
- **Real-Time:** Socket.IO enables WebSocket-based bi-directional communication with automated HTTP long-polling fallbacks.
- **Email:** Nodemailer integrates standard SMTP protocols without proprietary SDK lock-in.
- **Verdict:** Highly technically feasible using established, industry-standard modern web technologies.

### 10.2 Operational Feasibility
- **User Personas:**
  - *Residents* interact with an intuitive interface with simple buttons ("Generate Pass", "Approve", "SOS").
  - *Guards* use a simplified large-button keypad designed for tablet/mobile touchscreens requiring minimal computer literacy.
  - *Admins* access a standard management dashboard with visual charts and tabular lists.
- **Operational Fit:** Seamlessly replaces paper logbooks without disrupting the physical entry flow at society gates.
- **Verdict:** Highly operationally feasible with minimal user training required.

### 10.3 Economic Feasibility
- **Development Cost:** ₹0 (Built using open-source frameworks and tools: Node.js, React, Express, MongoDB Community/Atlas free tier).
- **Hosting & Infrastructure:** Capable of running on free-tier cloud platforms (Vercel/Render/Fly.io) or an inexpensive Raspberry Pi server on society premises.
- **Notification Cost Elimination:** Paid SMS (Twilio/AWS SNS) costs ₹0.20–₹1.50 per SMS, which would cost a 500-flat society ₹3,000–₹10,000 monthly. ATITHI completely eliminates this cost by using **Socket.IO in-app push notifications** and **free SMTP email (Gmail App Password)**.
- **Verdict:** Extremely economically feasible with zero recurring software licensing costs.

### 10.4 Legal & Safety Feasibility
- **Data Privacy:** Eliminates public paper registers, preventing unauthorized exposure of visitor phone numbers and resident addresses.
- **Regulatory Compliance:** Adheres to digital privacy principles: passwords hashed with bcrypt, PINs hashed with HMAC-SHA256, session tokens stored in secure HTTP-only cookies.
- **Verdict:** Legally and safety compliant.

### 10.5 Schedule Feasibility & Project Timeline
The project was structured across five sequential academic engineering phases:

| Phase | Milestone / Objective | Duration | Status |
|---|---|---|---|
| **Phase I** | Preliminary Investigation, Synopsis & Feasibility Analysis | 1 Week | **Complete** |
| **Phase II** | System Analysis, Use Case Modeling, ER & UML Diagramming | 2 Weeks | **Complete** |
| **Phase III** | System Design, Architectural Specification & Component Mapping | 2 Weeks | **Complete** |
| **Phase IV** | Backend Implementation, REST API Development & Security Controls | 3 Weeks | **Complete** |
| **Phase V** | Integration Testing, Multi-Client Socket Validation & User Manuals | 2 Weeks | **Complete** |
