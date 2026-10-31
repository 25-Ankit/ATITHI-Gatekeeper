# ATITHI — THE GATEKEEPER
## Android Mobile Application Architecture & Integration Plan
**Document Identifier:** `docs/10-ANDROID-APPLICATION-PLAN.md`  
**Application ID:** `com.atithi.thegatekeeper`  
**Version:** 1.0.0  
**Capacitor Version:** 8.6.0  
**Target Android API:** API 34 (Android 14)  
**Minimum Android API:** API 22 (Android 5.1 Lollipop)  

---

## 1. Executive Summary & Objective

The objective of this engineering initiative is to package the existing, production-grade **ATITHI — THE GATEKEEPER** React + TypeScript + Vite web application into a fully installable, native Android application (APK) using **Capacitor 8**.

### Strict Architectural Principles:
1. **Frontend Preservation:** No Kotlin rewrite of the frontend. The complete React UI, routing, component trees, and state systems are packaged locally inside the Android application shell.
2. **Backend Preservation:** The Express.js + MongoDB Atlas backend, domain controllers, service layers, and validation rules remain unmodified in their logic and responsibility.
3. **Security Invariants:** Authentication continues to utilize HTTP-only session cookies, server-side session tracking (`AuthSession`), cryptographically verified JWT tokens, and double-submit CSRF protection (`csrf-csrf`). Tokens are **never** stored in `localStorage`.
4. **Zero Mocking:** All testing and operations interface with real API contracts and WebSocket protocols.
5. **No Regressions:** All three user roles (Administrator, Resident, Security Guard), along with SOS alerts, pass generation, walk-in workflows, and recurring staff verification, function seamlessly.

---

## 2. Environment Audit & Blocker Analysis

Prior to modifications, a system audit was executed across runtime tools, SDK components, and disk storage:

| Component | Detected Version / Path | Requirement | Status |
| :--- | :--- | :--- | :--- |
| **Node.js** | `v24.19.0` | Node.js >= 22 (Capacitor 8 requirement) |  Met |
| **npm** | `11.19.0` | npm >= 9 |  Met |
| **Java JDK** | OpenJDK `21.0.12.1` (`/home/kali/.locshield-tooling/jdk21/usr/lib/jvm/java-21-openjdk-amd64`) | Java 17 or 21 JDK with `javac` |  Met (Configured via `JAVA_HOME`) |
| **Android SDK** | `/home/kali/Android/Sdk` | Android SDK API 34 |  Met (Configured via `ANDROID_HOME`) |
| **Build Tools** | `34.0.0` (`~/Android/Sdk/build-tools/34.0.0`) | Build Tools 34.x+ |  Met |
| **Platforms** | `android-34` (`~/Android/Sdk/platforms/android-34`) | Platform SDK 34 |  Met |
| **ADB** | `1.0.41` (Version 37.0.1-15733141) | Android Platform Tools |  Met |
| **Gradle** | `8.10.2` cached distribution (`~/.gradle/wrapper/dists`) | Gradle 8.2+ |  Met |
| **Disk Space** | 2.8 GB available on root filesystem (`/dev/sda7`) | >= 1.5 GB free |  Caution: Strict space budget maintained |
| **Android Studio** | CLI/Headless SDK environment available | CLI SDK or Android Studio |  Met via CLI build tools & Gradle wrapper |
| **Connected Device** | `adb devices` returns 0 devices attached | Physical or Virtual Device |  Pending physical USB or emulator connection |

### Environment Configuration Strategy:
To guarantee predictable builds without requiring root privileges or external downloads:
```bash
export JAVA_HOME="/home/kali/.locshield-tooling/jdk21/usr/lib/jvm/java-21-openjdk-amd64"
export ANDROID_HOME="/home/kali/Android/Sdk"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
```

---

## 3. Capacitor Integration Architecture

### 3.1 Technology Selection
- `@capacitor/core`: `^8.6.0`
- `@capacitor/cli`: `^8.6.0`
- `@capacitor/android`: `^8.6.0`
- `@capacitor/app`: `^8.0.0` (for native Android hardware back button and app lifecycle events)
- `@capacitor/status-bar`: `^8.0.0` (for white theme status bar styling)

### 3.2 Capacitor Configuration (`capacitor.config.ts`)
```typescript
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.atithi.thegatekeeper',
  appName: 'ATITHI — THE GATEKEEPER',
  webDir: 'dist',
  backgroundColor: '#FFFFFF',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false, // Disabled in production builds
  },
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
    cleartext: false,
  },
  plugins: {
    App: {},
  },
};

export default config;
```

---

## 4. Official App Branding & Visual Assets

The visual identity is derived directly from the official SVG assets in `public/assets/brand/`:
- `atithi-app-icon.svg` & `atithi-icon.svg`
- `atithi-logo.svg`, `atithi-logo-dark.svg`, `atithi-logo-light.svg`

### Asset Generation Plan:
1. **Adaptive Icons (Android 8.0+ / API 26+):**
   - Background: Pure solid white `#FFFFFF` (`res/drawable/ic_launcher_background.xml`).
   - Foreground: Vector drawable and PNG renderings of the shield emblem with emerald lock motif (`ic_launcher_foreground.png`).
2. **Legacy Launcher Icons:**
   - Renderings across standard density buckets:
     - `mipmap-mdpi` (48x48)
     - `mipmap-hdpi` (72x72)
     - `mipmap-xhdpi` (96x96)
     - `mipmap-xxhdpi` (144x144)
     - `mipmap-xxxhdpi` (192x192)
3. **Native Launch / Splash Screen:**
   - Pure `#FFFFFF` background with centered ATITHI emblem, transitioning directly into the existing React `BrandIntro` animated sequence.

---

## 5. Mobile Application Experience & Native Controls

### 5.1 Android System Back Button Hierarchy
The Android back button must respect application context and never inadvertently sign out the user:
1. **Public View Hierarchy:**
   - `LoginScreen` $\rightarrow$ Back key transitions to `RoleSelector`.
   - `PrivacyPolicy` / `TermsAndConditions` $\rightarrow$ Back key transitions to `RoleSelector`.
   - `RoleSelector` $\rightarrow$ Back key transitions to `BrandIntro`.
   - `BrandIntro` $\rightarrow$ Back key minimizes/exits the application (`App.exitApp()`).
2. **Authenticated Dashboard Hierarchy:**
   - Modal dialogs, drawer panels, or active search views close on back press.
   - If in the default dashboard state, back press does **not** log out; it prompts or minimizes the app to prevent session disruption.
   - Explicit "Log Out" action remains the sole method of terminating a session.

### 5.2 Mobile Viewport & Ergonomics
- Viewport meta tags configured with `viewport-fit=cover`.
- Safe area inset padding applied for status bars and navigation notches.
- Soft keyboard resize handled gracefully via CSS calc / flex layouts.

---

## 6. API, Authentication & Connectivity Architecture

### 6.1 API Base URL Strategy
In the Vite web development workflow, requests to `/api` are handled by the Vite dev server reverse proxy (`http://localhost:3001`). In a native Android APK:
- The local origin is `https://localhost` (served by the Capacitor WebView).
- The phone's loopback (`127.0.0.1` / `localhost`) does **not** reach the development workstation.
- A configurable environment variable `VITE_API_BASE_URL` is utilized:
  - **Local Device Development:** Configured to the developer machine's LAN IP (e.g., `http://192.168.x.x:3001`) or forwarded through `adb reverse tcp:3001 tcp:3001` allowing `http://localhost:3001`.
  - **Production Release:** Configured to a verified HTTPS endpoint (e.g., `https://api.atithi.domain`).
  - No secrets or MongoDB connection strings are bundled into client code.

### 6.2 WebView Cookie & CSRF Resilience
- The backend `server/config/env.js` and `server/middleware/originCheck.js` explicitly authorize the Capacitor Android origin:
  - `https://localhost`
  - `capacitor://localhost`
  - `http://localhost`
- All `fetch` calls maintain `credentials: 'include'`.
- Android WebView `CookieManager` is configured in `MainActivity.java` with `setAcceptThirdPartyCookies(webView, true)` and `setAcceptCookie(true)` to ensure HTTP-only session cookies and CSRF cookies persist seamlessly across app restarts and API requests.

### 6.3 Real-Time WebSocket Infrastructure
- Socket.IO client in `src/realtime/socketClient.ts` reads `VITE_SOCKET_URL || VITE_API_BASE_URL || window.location.origin`.
- Cookie-based socket handshake authenticates incoming connections without token passing.
- Event listeners for `visitor:verified`, `walkin:requested`, `sos:triggered`, and `sos:acknowledged` maintain active connection with automatic exponential reconnects.

---

## 7. Permissions and Device Security Audit

| Permission | Justification | Inclusion |
| :--- | :--- | :--- |
| `android.permission.INTERNET` | Required for REST API and Socket.IO communication with backend |  Included |
| `android.permission.ACCESS_NETWORK_STATE` | Required for checking connectivity state and network loss handling |  Included |
| `CAMERA` | Not required by existing features | ❌ Excluded |
| `ACCESS_FINE_LOCATION` | Not required by existing features | ❌ Excluded |
| `READ_CONTACTS` | Not required by existing features | ❌ Excluded |
| `RECORD_AUDIO` | Not required by existing features | ❌ Excluded |
| `READ_EXTERNAL_STORAGE` | Not required by existing features | ❌ Excluded |

Cleartext traffic is disabled in production builds. Release WebView remote debugging is disabled.

---

## 8. Build & Verification Pipeline

```text
[Vite Build] npm run build 
       │ (Generates dist/ local assets)
       ▼
[Capacitor Sync] npx cap sync android
       │ (Copies dist/ to android/app/src/main/assets/public)
       ▼
[Gradle Assemble] ./gradlew assembleDebug
       │ (Compiles Java/Kotlin wrapper, merges resources)
       ▼
[Artifact Verification] android/app/build/outputs/apk/debug/app-debug.apk
       │ (Validates existence, file size, SHA-256 checksum)
       ▼
[Device / Emulation Test] adb install -r app-debug.apk
```

---

## 9. Execution Schedule

1. **Phase 1:** Install Capacitor 8 dependencies and create `capacitor.config.ts`.
2. **Phase 2:** Generate `android/` native platform and synchronize web assets.
3. **Phase 3:** Generate native icons, adaptive icons, and launch screens from ATITHI brand vectors.
4. **Phase 4:** Implement Android hardware back button and mobile UX handlers.
5. **Phase 5:** Audit and enhance API client, origin permissions, cookie handling, and WebView configuration.
6. **Phase 6 & 7:** Validate Socket.IO, permissions, and security hardening.
7. **Phase 8 & 9:** Build debug APK, calculate cryptographic checksums, test ADB installation.
8. **Phase 10 & 11:** Full test validation, documentation generation, and README update.
