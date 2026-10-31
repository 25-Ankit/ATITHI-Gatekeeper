# ATITHI — THE GATEKEEPER

> **Your Society. Your Security. Your Control.**

---

## Overview

**ATITHI — THE GATEKEEPER** is an intelligent residential society gate-management platform that connects residents, security guards and administrators through secure visitor authorization, digital access management and real-time security notifications.

Designed with a premium dark technology aesthetic, the platform eliminates insecure paper logbooks and manual intercom delays by introducing cryptographically signed one-time PINs, instant WebSocket push notifications, and tamper-resistant digital audit trails.

---

## Key Capabilities

- **Digital Visitor Passes:** Residents issue encrypted 6-digit one-time access PINs with configurable expiration and instant revocation.
- **Smart Gate Management:** On-duty security personnel verify passes in under 500ms via assigned gate terminals with atomic check-in/check-out recording.
- **Resident Portal:** Pre-approve visitors, manage daily domestic staff (maids, drivers, cooks), and approve or reject walk-in visitors in real time.
- **Emergency SOS Dispatch:** One-tap resident emergency trigger broadcasting audible high-priority alerts to all guard posts with acknowledgement tracking.
- **Society Administration:** Full oversight of flats, wings, gates, user roles, aggregated traffic analytics, and CSV exportable compliance audits.
- **Enterprise Security:** bcrypt password salting, strict HTTP-only session cookies, signed JWTs, double-submitted CSRF mitigation, and HMAC-SHA256 hashed PIN digests.

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, Socket.IO Client.
- **Backend:** Node.js, Express, MongoDB (Mongoose), Socket.IO Server, JWT (`jsonwebtoken`), CSRF (`csrf-csrf`), bcrypt.
- **Testing:** Vitest, Supertest, MongoDB Memory Server.

---

## Brand Identity & Design System

The official brand documentation is detailed in [`docs/09-BRAND-IDENTITY-AND-DESIGN-SYSTEM.md`](docs/09-BRAND-IDENTITY-AND-DESIGN-SYSTEM.md).

- **Official Title:** `ATITHI — THE GATEKEEPER`
- **Tagline:** *"Your Society. Your Security. Your Control."*
- **Main Background:** `#FFFFFF` (White Minimal Theme)
- **Primary Text:** `#17212B` (High-contrast slate)
- **Brand Green:** `#18865C` (Restrained security accent)
- **Border:** `#E5E7EB` (Subtle boundary line)
- **Brand Assets:** Available in `public/assets/brand/` as scalable SVGs.

---

## Quick Start

### 1. Installation
```bash
npm install
```

### 2. Run Tests & Verification
```bash
# Typecheck TypeScript
npm run typecheck

# Run backend and integration tests (155 passing tests)
npm test

# Production build
npm run build
```

### 3. Bootstrap Admin Account
```bash
npm run bootstrap:admin
```

### 4. Start Development Server
```bash
npm run dev
```

---

## Android Mobile Application (Capacitor)

The mobile edition packages the full ATITHI React frontend inside a native Android shell (`com.atithi.thegatekeeper`) using Capacitor 8.

### Android Build Commands:
```bash
# 1. Compile web assets
npm run build:web

# 2. Sync web assets to Android
npm run cap:sync

# 3. Assemble Debug APK
npm run android:build:debug
```

### Artifact Output:
- **Debug APK:** `artifacts/atithi-gatekeeper-debug.apk` (or `android/app/build/outputs/apk/debug/app-debug.apk`)
- **Size:** ~4.0 MB
- **Package ID:** `com.atithi.thegatekeeper`

### Install on Connected Android Device:
```bash
# Forward backend API port to phone over USB
adb reverse tcp:3001 tcp:3001

# Install APK onto phone
adb install -r artifacts/atithi-gatekeeper-debug.apk
```

For complete Android architecture, API connectivity, and release signing details, see [`docs/10-ANDROID-APPLICATION.md`](docs/10-ANDROID-APPLICATION.md).

---

## License & Copyright

© 2026 **ATITHI — THE GATEKEEPER**. All rights reserved.
