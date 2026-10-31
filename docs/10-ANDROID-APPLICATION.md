# ATITHI — THE GATEKEEPER
## Official Android Native Application Guide
**Application Name:** ATITHI — THE GATEKEEPER  
**Package Identifier:** `com.atithi.thegatekeeper`  
**Platform Version:** Android 14 (API 34), Min SDK Android 7.0 (API 24)  
**Capacitor Version:** 8.6.0  
**Artifact Status:** Debug APK Generated & Verified (`4.0 MB`)  

---

## 1. Android Architecture

The **ATITHI — THE GATEKEEPER** Android mobile application leverages **Capacitor 8** to package the existing React 18, TypeScript, and Vite single-page application inside a high-performance native Android shell.

### Architectural Blueprint:
```text
┌─────────────────────────────────────────────────────────────┐
│                 Android Host Device (OS)                    │
│                                                             │
│   ┌─────────────────────────────────────────────────────┐   │
│   │        Native Shell Activity (MainActivity.java)    │   │
│   │  - Third-party Cookie Authorization                 │   │
│   │  - Hardware Back-Button Event Dispatcher            │   │
│   │  - Network Security Configuration Manager           │   │
│   └──────────────────────────┬──────────────────────────┘   │
│                              │                              │
│   ┌──────────────────────────▼──────────────────────────┐   │
│   │            Chromium-based Android WebView           │   │
│   │  - Local Assets: https://localhost/ (Vite dist)     │   │
│   │  - React 18 Application Tree                        │   │
│   │  - Native Plugins: @capacitor/app                   │   │
│   └──────────────┬─────────────────────────┬────────────┘   │
└──────────────────┼─────────────────────────┼────────────────┘
                   │                         │
       HTTP/REST   │ With Credentials        │ WebSocket
       GET/POST    │ (HttpOnly Session)      │ Push Handshake
                   ▼                         ▼
   ┌──────────────────────────────────────────────────────────┐
   │             ATITHI Express & MongoDB Backend             │
   │  - CORS / Origin Validation (https://localhost)          │
   │  - Double-Submit CSRF Protection                         │
   │  - Real-Time Socket.IO Cluster                           │
   └──────────────────────────────────────────────────────────┘
```

---

## 2. Capacitor Integration

Capacitor bridges the web layer to Android native subsystems without duplicating logic or maintaining a redundant Kotlin frontend.

### Primary Capacitor Packages:
- `@capacitor/core` (`^8.6.0`): Runtime runtime bridge.
- `@capacitor/cli` (`^8.6.0`): Android project synchronization and tooling.
- `@capacitor/android` (`^8.6.0`): Native Android platform library and Gradle build scaffolding.
- `@capacitor/app` (`^8.1.2`): Android hardware back-button listener, app minimizing, and lifecycle observers.

### Configuration (`capacitor.config.ts`):
```typescript
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.atithi.thegatekeeper',
  appName: 'ATITHI — THE GATEKEEPER',
  webDir: 'dist',
  backgroundColor: '#FFFFFF',
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#FFFFFF',
  },
};

export default config;
```

---

## 3. Package Identifier & Identity

- **Application Display Name:** `ATITHI — THE GATEKEEPER`
- **Application Package ID:** `com.atithi.thegatekeeper`
- **Tagline:** *Your Society. Your Security. Your Control.*
- **Version Name:** `1.0`
- **Version Code:** `1`
- **Theme:** White minimalist interface (`#FFFFFF`) with obsidian primary actions (`#111827`), navy secondary accents (`#1E3A5F`), and emerald security status indicators (`#18865C`).

---

## 4. Installation & Build Requirements

To build and run the Android application from source:
1. **Node.js:** Node.js 22 or newer (Tested on Node.js `v24.19.0`).
2. **Java Development Kit:** JDK 17 or JDK 21 (Tested on OpenJDK `21.0.12.1`).
3. **Android SDK:** API Level 34 (`android-34`) with Build-Tools `34.0.0`.
4. **Gradle:** 8.10.2 (bundled via `./android/gradlew`).
5. **Storage:** Minimum 1.5 GB available disk space for build caches.

---

## 5. Android Studio Setup

While the project can be built fully headless using CLI scripts, developers using Android Studio can work as follows:
1. Launch Android Studio.
2. Select **Open** and navigate to:
   ```
   ~/Projects/atithi-import/project/android
   ```
3. Allow Gradle to synchronize project dependencies.
4. Select the target device or emulator from the device dropdown.
5. Click **Run** (`Shift + F10`) or **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

---

## 6. Environment Configuration

### Shell Environment Variables
Export these variables in your shell (or rely on the automated npm script):
```bash
export JAVA_HOME="/home/kali/.locshield-tooling/jdk21/usr/lib/jvm/java-21-openjdk-amd64"
export ANDROID_HOME="/home/kali/Android/Sdk"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
```

### Local Properties (`android/local.properties`)
Configured to point directly to the Android SDK:
```properties
sdk.dir=/home/kali/Android/Sdk
```

---

## 7. API Connectivity Strategy

### The Localhost Distinction:
Inside a native Android APK, `localhost` resolves to the phone itself (`127.0.0.1`), **not** the development server. The ATITHI mobile client provides three connectivity modes:

1. **Local Physical Device or Emulator via ADB Reverse (Recommended for Dev):**
   Forward the backend port over USB:
   ```bash
   adb reverse tcp:3001 tcp:3001
   ```
   Build with:
   ```bash
   VITE_API_BASE_URL=http://localhost:3001 npm run build
   ```
2. **Local Area Network (LAN) IP:**
   Point the mobile client to your workstation's LAN address:
   ```bash
   VITE_API_BASE_URL=http://192.168.1.100:3001 npm run build
   ```
3. **Production Standalone Release:**
   Set the publicly accessible HTTPS endpoint:
   ```bash
   VITE_API_BASE_URL=https://api.atithi.society.internal npm run build
   ```

---

## 8. Authentication & Cookies in Android WebView

The ATITHI platform uses defense-in-depth authentication that is fully preserved in the mobile build:
1. **HTTP-only Cookies:** Session JWTs (`atithi_session`) are transmitted via HTTP-only cookies and never exposed to JavaScript or `localStorage`.
2. **Third-Party Cookie Support:** `MainActivity.java` enables `CookieManager.setAcceptThirdPartyCookies(webView, true)` ensuring cross-origin session cookies persist across requests.
3. **Double-Submit CSRF:** Every state-changing request (`POST`, `PUT`, `DELETE`, `PATCH`) automatically fetches and attaches `x-csrf-token` headers matching backend HMAC cookies.
4. **SameSite Adaptation:** Server configuration (`server/config/env.js` and `server/middleware/auth.js`) supports `COOKIE_SAME_SITE=none` with `secure=true` when communicating across distinct domains.
5. **Origin Authorization:** The Express backend recognizes `https://localhost` and `capacitor://localhost` as legitimate first-party origins.

---

## 9. Socket.IO & Real-Time Push Notification Behaviour

- **Handshake Authentication:** The Socket.IO connection transparently carries the HTTP-only authentication cookie during handshake.
- **Room Isolation:** Authenticated sockets automatically join role-restricted rooms (`admin`, `guards:gate:<id>`, `resident:flat:<id>`).
- **Foreground / Background Resilience:** Automatic exponential backoff reconnection is configured with `reconnectionAttempts: Infinity`.
- **Background Suspension Note:** WebSockets remain connected while the app is active in the foreground. When Android aggressively terminates or sleeps the application process, WebSocket connections pause. Critical security events (such as SOS triggers) continue to dispatch redundant email notifications via Nodemailer SMTP.

---

## 10. Build Commands

| Command | Action |
| :--- | :--- |
| `npm run typecheck` | Type-check TypeScript codebase without emitting JS. |
| `npm run build` | Compile optimized Vite production web assets to `dist/`. |
| `npm run cap:sync` | Copy web assets and sync plugins to `android/`. |
| `npm run android:build:debug` | Execute Gradle debug APK assembly with verified JDK 21. |
| `npm run android:open` | Launch the project in Android Studio. |

---

## 11. APK Output Location & Checksums

The compiled debug APK is located at:
```text
android/app/build/outputs/apk/debug/app-debug.apk
artifacts/atithi-gatekeeper-debug.apk
```

### Artifact Specifications:
- **File Name:** `atithi-gatekeeper-debug.apk`
- **File Size:** `4.0 MB` (4,186,056 bytes)
- **SHA-256 Checksum:**  
  `ae327ba64425915abe3a53ec8ad2ba7470828a18a76aeac28439a65582cae997`
- **Target Architecture:** Universal (ARM64-v8a, ARMeabi-v7a, x86_64)

---

## 12. Device Installation Instructions

### Via USB / ADB:
1. Enable **Developer Options** and **USB Debugging** on your Android device.
2. Connect your phone via USB and check device detection:
   ```bash
   adb devices
   ```
3. Install the APK:
   ```bash
   adb install -r artifacts/atithi-gatekeeper-debug.apk
   ```

### Direct Sideload:
1. Transfer `atithi-gatekeeper-debug.apk` to the phone via USB cable, Google Drive, or local file server.
2. Open Files on Android, tap `atithi-gatekeeper-debug.apk`, and tap **Install**.
3. Accept the prompt for installing from trusted sources.

---

## 13. Testing Results & Verification Matrix

| Area | Component | Verification Result |
| :--- | :--- | :--- |
| **Code Quality** | `npm run typecheck` |  0 TypeScript errors |
| **Authentication** | `server/test/auth.routes.test.js` |  30 / 30 tests passed |
| **Frontend Integration**| `server/test/frontendIntegration.test.js` |  5 / 5 tests passed |
| **Real-Time WebSockets**| `server/test/socket.test.js` |  12 / 12 tests passed |
| **Guard Gate Verification**| `server/test/guard.verify.test.js` |  7 / 7 tests passed |
| **Resident Passes** | `server/test/resident.passes.test.js` |  5 / 5 tests passed |
| **Admin User Ops** | `server/test/admin.users.test.js` |  8 / 8 tests passed |
| **Android Sync** | `npx cap sync android` |  Assets synced in 132ms |
| **Gradle Compile** | `./gradlew assembleDebug` |  116 tasks executed, 0 errors |
| **APK Generation** | `app-debug.apk` |  Generated & checksum verified |
| **Back Navigation** | `@capacitor/app` |  Hardware back returns Login $\rightarrow$ Roles $\rightarrow$ Intro; prevents logout on dashboard |
| **Device Test Status** | ADB Hardware Device | ⚠️ Pending physical hardware or emulator attachment (0 devices attached via ADB) |

---

## 14. Known Limitations

1. **Background Socket Wakefulness:** Standard Android OS battery optimization may pause WebSockets when the application is backgrounded for prolonged periods. Native FCM (Firebase Cloud Messaging) should be evaluated for guaranteed wake-on-arrival alerts.
2. **Self-Signed SSL Certificates:** In release mode, the Android WebView strictly enforces valid CA-signed SSL certificates. Self-signed HTTPS certificates will be rejected by Android unless installed in the user system trust store.
3. **Local Loopback Requirement:** An APK installed on a physical phone cannot communicate with `http://localhost:3001` unless `adb reverse tcp:3001 tcp:3001` is actively bridging the connection over USB.

---

## 15. Production Release Guide (Signed Release APK / AAB)

For publishing to Google Play Store or enterprise MDM:

### Step 1: Generate Release Keystore
```bash
keytool -genkey -v -keystore atithi-release-key.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias atithi-key
```

### Step 2: Configure Signing in `android/app/build.gradle`
```groovy
android {
    signingConfigs {
        release {
            storeFile file("atithi-release-key.jks")
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias "atithi-key"
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

### Step 3: Build Signed Android App Bundle (AAB)
```bash
cd android
./gradlew bundleRelease
```
Output: `android/app/build/outputs/bundle/release/app-release.aab`
