# ATITHI — Render Deployment & Production Guide

This guide details the exact steps to deploy the **ATITHI — THE GATEKEEPER** Express backend and Socket.IO real-time server to **Render**, configure **MongoDB Atlas**, set up **Nodemailer SMTP**, and build the **production Android APK**.

---

## 1. Architectural Overview on Render

```text
┌────────────────────────────────────────────────────────┐
│                   Render Infrastructure                │
│                                                        │
│   ┌────────────────────────────────────────────────┐   │
│   │         Render Edge Reverse Proxy / TLS        │   │
│   │  - Terminates HTTPS (Valid CA SSL Certificate) │   │
│   │  - Injects X-Forwarded-Proto: https            │   │
│   │  - Passes client IP via X-Forwarded-For        │   │
│   └───────────────────────┬────────────────────────┘   │
│                           │ Internal HTTP              │
│   ┌───────────────────────▼────────────────────────┐   │
│   │      Node.js Express + Socket.IO Server        │   │
│   │  - app.set('trust proxy', 1)                   │   │
│   │  - Single Server on PORT (default 10000)       │   │
│   │  - Secure HTTP-only Cookie Authentication       │   │
│   │  - Double-Submit CSRF Protection               │   │
│   │  - Graceful Shutdown on SIGTERM                │   │
│   └───────────────┬────────────────────────┬───────┘   │
└───────────────────┼────────────────────────┼───────────┘
                    │                        │
         MongoDB    │             SMTP       │
         Wire 27017 │             Port 587   │
                    ▼                        ▼
        ┌───────────────────────┐ ┌──────────────────────┐
        │  MongoDB Atlas Cluster│ │   SMTP Mail Server   │
        │  - Network: 0.0.0.0/0 │ │  - Nodemailer Client │
        └───────────────────────┘ └──────────────────────┘
```

---

## 2. Render Web Service Specifications

| Parameter | Recommended Value | Notes |
| :--- | :--- | :--- |
| **Service Type** | Web Service | Hosts both Express REST APIs and WebSocket traffic. |
| **Runtime** | `Node` | Tested on Node.js 20+ and 22+. |
| **Plan** | `Free` | Sufficient for college demonstration. |
| **Region** | `Oregon (US West)` or nearest | Choose closest region to users and MongoDB Atlas. |
| **Branch** | `master` (or deployment branch) | Triggered via automated Git pushes or manual deploy. |
| **Root Directory** | *Leave blank (Repository Root)* | Uses top-level `package.json`. |
| **Build Command** | `npm install` | Installs dependencies including prebuilt native `bcrypt`. |
| **Start Command** | `npm start` | Executes `node server/index.js`. |
| **Health Check Path**| `/health` | Responds with `200 OK` without requiring database connectivity. |
| **Auto-Deploy** | `Yes` (optional) | Deploys on push to the specified branch. |

---

## 3. Environment Variables (Render Dashboard)

Configure these key-value pairs in **Render Dashboard $\rightarrow$ Your Service $\rightarrow$ Environment**:

### Critical Secrets (Never commit into Git)
| Variable | Value / Format | Purpose |
| :--- | :--- | :--- |
| `MONGODB_URI` | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/` | MongoDB Atlas connection string. |
| `JWT_SECRET` | 64-character hex string (`openssl rand -hex 32`) | Signs and verifies session JWTs. |
| `PIN_HASH_SECRET` | 64-character hex string (`openssl rand -hex 32`) | Hashes resident visitor PINs with HMAC-SHA256. |

### Application & Security Configuration
| Variable | Value | Purpose |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enforces production optimizations and security rules. |
| `TRUST_PROXY` | `true` | Allows Express to trust Render's HTTPS reverse proxy. |
| `COOKIE_SAME_SITE`| `none` | Allows cross-site cookie transmission to Android WebView (`https://localhost`). |
| `CORS_ORIGIN` | `https://localhost,capacitor://localhost,https://<your-service>.onrender.com` | Allowed CORS origins for browser/WebView requests. |
| `FRONTEND_ORIGINS`| `https://localhost,capacitor://localhost,https://<your-service>.onrender.com` | Allowed origins for CSRF validation and state-changing calls. |
| `MONGODB_DB_NAME` | `atithi` | Target database name in MongoDB Atlas. |
| `AUTH_COOKIE_NAME`| `atithi_session` | Name of the authentication session cookie. |
| `SESSION_TTL_SECONDS` | `86400` | Session validity duration (24 hours). |
| `BCRYPT_ROUNDS` | `12` | Password hashing complexity. |
| `LOGIN_RATE_WINDOW_MS` | `900000` | Login attempt rate-limiting window (15 minutes). |
| `LOGIN_RATE_MAX` | `10` | Maximum login attempts per window per IP. |

### Email Notifications (Optional / Nodemailer SMTP)
| Variable | Value / Example | Notes |
| :--- | :--- | :--- |
| `SMTP_HOST` | `smtp.gmail.com` | SMTP host for visitor notifications and SOS alerts. |
| `SMTP_PORT` | `587` | Standard submission port with STARTTLS. |
| `SMTP_SECURE` | `false` | `false` for port 587 (opportunistic TLS); `true` for 465. |
| `SMTP_USER` | `society.gatekeeper@gmail.com` | SMTP login username. |
| `SMTP_PASS` | `abcd efgh ijkl mnop` | Gmail App Password (16 characters, no spaces). |
| `MAIL_FROM` | `"ATITHI Security" <noreply@atithi.local>` | From display header. |

---

## 4. MongoDB Atlas Configuration

Because Render Free tier instances do not use static IP addresses:
1. Log in to [MongoDB Atlas](https://cloud.mongodb.com/).
2. Navigate to **Security $\rightarrow$ Network Access**.
3. Click **Add IP Address**.
4. Select **Allow Access From Anywhere** (`0.0.0.0/0`).
5. Ensure database user credentials in **Database Access** have `readWrite` access to the `atithi` database.

---

## 5. Render Free Tier Limitations & Operational Notes

1. **Spin-down on Inactivity:**
   - Free instances spin down after 15 minutes without incoming HTTP traffic.
   - The first request after spin-down incurs a **cold-start delay of 30 to 50 seconds**.
   - The ATITHI mobile client and frontend feature automated retry and timeout resilience.
2. **WebSocket Lifecycle during Sleep:**
   - When Render sleeps the container, active WebSocket connections disconnect.
   - When woken by an incoming HTTP request, `@capacitor/app` and `socketClient.ts` automatically re-establish the connection (`reconnectionAttempts: Infinity`).
3. **Monthly Outbound Bandwidth:**
   - Render Free tier includes 100 GB/month outbound bandwidth, more than sufficient for college demonstration usage.

---

## 6. Production Android APK Build Instructions

To build the native Android application pointing to your deployed Render service:

### Step 1: Compile Web Assets with Render HTTPS Endpoint
```bash
NODE_ENV=production \
VITE_API_BASE_URL="https://YOUR-RENDER-SERVICE.onrender.com" \
VITE_SOCKET_URL="https://YOUR-RENDER-SERVICE.onrender.com" \
npm run build
```

### Step 2: Synchronize with Capacitor
```bash
NODE_ENV=production \
VITE_API_BASE_URL="https://YOUR-RENDER-SERVICE.onrender.com" \
npx cap sync android
```
*(In production mode, `capacitor.config.ts` automatically disallows cleartext, mixed-content, and WebView debugging).*

### Step 3: Assemble Production Release APK
```bash
npm run android:build:release
```
The compiled release APK will be located at:
```text
android/app/build/outputs/apk/release/app-release-unsigned.apk
```

### Step 4 (Optional): Assemble Debug APK with Production Backend
If you wish to test the Render backend immediately on a physical device via ADB without setting up a release keystore:
```bash
npm run android:build:debug
adb install --user 0 -r android/app/build/outputs/apk/debug/app-debug.apk
```
