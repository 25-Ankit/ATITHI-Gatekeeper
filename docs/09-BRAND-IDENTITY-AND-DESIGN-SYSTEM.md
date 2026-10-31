# ATITHI — THE GATEKEEPER
## Official Brand Identity & Design System Specification (Minimal White Theme)

---

## 1. Executive Summary & Brand Positioning

### Official Product Name
**ATITHI — THE GATEKEEPER**

### Official Brand Tagline
> **"Your Society. Your Security. Your Control."**

### Official Brand Description
"**ATITHI — THE GATEKEEPER** is an intelligent residential society gate-management platform that connects residents, security guards and administrators through secure visitor authorization, digital access management and real-time security notifications."

### Design Philosophy
The application follows a minimal, restrained, enterprise white-themed design philosophy inspired by Apple, Linear's clean layouts, Stripe's typography discipline, and Swiss modernist design. Rather than marketing landing pages, the application opens with an animated architectural brand intro that transitions directly into an intuitive role selection experience.

---

## 2. Colour System

ATITHI utilizes a restrained, high-contrast white colour palette with brand green as an intentional accent.

| Token | Hex Value | Role / Usage |
|---|---|---|
| Main Background | `#FFFFFF` | Dominant application canvas |
| Secondary Background | `#F8FAF9` | Icon badges, inner contours |
| Primary Text | `#17212B` | Editorial titles, headlines, inputs |
| Secondary Text | `#667085` | Descriptions, subtitles, metadata |
| Border | `#E5E7EB` | Subtle card outlines and dividers |
| Brand Green | `#18865C` | Primary brand accent, action buttons, active states |
| Hover Background | `#F1F7F3` | Interactive role card and button hover state |
| Disabled Text | `#98A2B3` | Disabled buttons, hints, secondary labels |

---

## 2.1 Global Button Colour System (Black & Dark-Blue Identity)

While retaining the clean, enterprise-grade white theme across pages, cards, sidebars, tables, and dashboards, all button styles across ATITHI have been updated to a unified black and dark-blue colour palette:

| Variant | Background | Text | Border | Hover State | Active State | Disabled State |
|---|---|---|---|---|---|---|
| **Primary** (`btn-primary`) | `#111827` (Near-Black) | `#FFFFFF` | None | `#1F2937` | `#0B1220` | `#D1D5DB` / text `#6B7280` |
| **Secondary** (`btn-secondary`) | `#1E3A5F` (Dark Blue) | `#FFFFFF` | None | `#274C77` | `#172E4D` | `#D1D5DB` / text `#6B7280` |
| **Outlined** (`btn-outline`) | `#FFFFFF` (White) | `#17212B` | `1px solid #1E3A5F` | `#F1F5F9` | `#E2E8F0` | `#D1D5DB` / border `transparent` / text `#6B7280` |
| **Subtle** (`btn-subtle`) | `#F3F4F6` (Light Gray) | `#17212B` | None | `#E5E7EB` | `#D1D5DB` | `#D1D5DB` / text `#6B7280` |

### Application Rules:
1. **Preserve White Theme:** Dashboards, modals, cards, sidebars, data tables, and forms remain clean white or light backgrounds. Only button-related elements use the dark button system.
2. **Accessible Semantics:** Emergency and destructive operations (e.g. SOS alerts, declines) retain clear warning icons, text, and accessible semantics while harmonizing with the dark palette.
3. **Informational Badges:** Status badges (`Approved`, `Active`, `Real-Time Sync`) maintain standard informational green and status colors for immediate comprehension.

---

## 3. Logo System & Variants

The logo mark unites an architectural entrance portal forming a bold 'A' silhouette enclosed within a contoured security shield with a central keystone diamond.

| Asset File | Format | Usage Context |
|---|---|---|
| `/assets/brand/atithi-logo.svg` | Scaled SVG | Primary brand lockup on clean background with `#17212B` wordmark and `#18865C` descriptor |
| `/assets/brand/atithi-logo-dark.svg` | Scaled SVG | Dark background showcase lockup container |
| `/assets/brand/atithi-logo-light.svg` | Scaled SVG | Light background lockup |
| `/assets/brand/atithi-logo-mono.svg` | Scaled SVG | Pure 1-color vector for physical badges, embroidery, stencils |
| `/assets/brand/atithi-icon.svg` | Vector SVG | Icon-only brand mark |
| `/assets/brand/atithi-app-icon.svg` | 512x512 SVG | High-res squircle mobile app & PWA icon |
| `/assets/brand/favicon.svg` | Vector SVG | Browser tab icon |

---

## 4. Application Flow & Screen Specifications

### Screen One: Animated Brand Intro
- **Visuals:** Full-screen pure white background (`#FFFFFF`), central ATITHI logo, delicate architectural orbit ring (`#E5E7EB`).
- **Animation:** The shield/gateway emblem rotates smoothly around its vertical Y-axis (`animate-turn-y-smooth`, 10s cycle) using smooth cubic-bezier easing.
- **Interaction:** Instant activation on click, `Enter` key, or `Space` key. Smooth fade transition (380ms) to Screen Two. Respects `prefers-reduced-motion`.

### Screen Two: Role Selection
- **Heading:** "Welcome to ATITHI"
- **Subtitle:** "Select your role to continue."
- **Three Core Roles:**
  1. **Society Admin:** Building icon, "Manage society operations, residents, security guards and visitor records.", "Continue as Admin".
  2. **Resident:** Home icon, "Pre-approve visitors, manage staff passes and stay connected with your society.", "Continue as Resident".
  3. **Security Guard:** ShieldCheck icon, "Verify visitor passes, manage gate entries and respond to emergency alerts.", "Continue as Security Guard".
- **Responsive Layout:** 3-column row on desktop, 2-column on tablet, single column on mobile.

### Screen Three: Minimal Sign In
- Clean white card layout preserving strict backend authentication:
  - `POST /api/auth/login`
  - `GET /api/auth/me`
  - `POST /api/auth/logout`
  - `GET /api/csrf-token`
  - HTTP-only cookie session handling
- Includes password visibility toggle, accessible labels, loading spinner, and server error handling.

---

## 5. Accessibility & Motion Guidelines

- **Reduced Motion:** When `prefers-reduced-motion: reduce` is active, animations collapse to `0.01ms`.
- **Contrast Ratios:** Text `#17212B` on `#FFFFFF` provides a 15.3:1 contrast ratio (AAA compliant). Secondary `#667085` provides a 4.6:1 contrast ratio (AA compliant).
- **Keyboard Navigation:** Full tab order, Enter/Space activation, and visible focus rings (`focus:ring-2 focus:ring-[#18865C]`).
