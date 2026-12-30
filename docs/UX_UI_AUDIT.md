# BLAKTY — Mobile-First UX / UI Audit

> **Scope:** Grounded against actual live Chromium captures (`docs/quality/screenshots/v4_*.png`, `admin_*.png`), automated viewport checks (`tests/e2e/flagshipMapAcceptance.mjs`, `tests/e2e/adminSettingsVisualCheck.ts`), and source inspection as of **2026-12-28**.

---

## 1. Responsive Viewport Matrix (Verified Live)

| Viewport | Storefront (`/`) Overflow | Admin (`/admin/settings`) Overflow | Verified Status |
| --- | --- | --- | --- |
| `320px` | `0 px` | `0 px` | PASS (tight header/table inner scroll on Admin) |
| `360px` | `0 px` | `UNVERIFIED / TODO` (not sampled in admin script) | PASS on Storefront / TODO on Admin |
| `375px` | `0 px` | `UNVERIFIED / TODO` | PASS on Storefront / TODO on Admin |
| `390px` | `0 px` | `0 px` | PASS (checked visually: `v4_03_hero_mobile_390.png`, `admin_04_orders_mobile_390.png`) |
| `414px` | `0 px` | `UNVERIFIED / TODO` | PASS on Storefront / TODO on Admin |
| `768px` | `0 px` | `0 px` | PASS |
| `1024px` | `0 px` | `UNVERIFIED / TODO` | PASS on Storefront / TODO on Admin |
| `1280px` | `0 px` | `0 px` | PASS |
| `1440px` | `0 px` | `0 px` | PASS (checked visually: `v4_01_hero_above_fold_1440.png`, `admin_01–03_*_1440.png`) |

*Note:* Admin panel tables scroll horizontally **inside their bordered card wrapper** on `390px` (zero page overflow), though a card-stack mobile layout for order rows would meaningfully improve thumb ergonomics.

---

## 2. Heuristic & Domain-Specific Checks

### 2.1 Zero-Blue Brand Token Discipline
- **Verified:** `src/index.css` declares strict burgundy (`#7A1F2B`), terracotta (`#A85334`), brass (`#A68446` / `#7E622E`), ivory (`#F8F4EC`), sand (`#EFE8DA` / `#DDD2BC`), charcoal (`#231E1B`), walnut dark mode (`#1E1714` / `#2A201B`), and olive (`#3B5B40`).
- **Automated check:**
  - `grep` for Tailwind blue/sky/indigo/cyan utility classes in `src/`: **0 matches**.
  - Computed-style scan across `/admin/settings` (`tests/e2e/adminSettingsVisualCheck.ts`): **`blueCount: 0`**.
- **Risk / Gap:** Inline hex literals appear repeatedly across components (`bg-[#7A1F2B]`, `text-[#5A4F48]`, etc.) instead of semantic CSS variables/Tailwind theme tokens (`bg-burgundy`, `text-stone`). Maintainability risk (`P1`).

### 2.2 Contrast & Hero Readability
- **Verified (`v4_01_hero_above_fold_1440.png`, `v4_03_hero_mobile_390.png`):**
  - Left-positioned brushed-aluminum license-plate collage fades smoothly via `bg-gradient-to-l` with a translucent local wash behind the H1, slogan, and CTA buttons.
  - Header-to-hero top gap verified at **`0px`**.
- **Action needed (`UNVERIFIED / TODO`):** Automated WCAG AA contrast ratio check (axe-core / Lighthouse) has not yet been run across all muted secondary labels (e.g., `#7E622E` brass text on `#EFE8DA` sand, `#5A4F48` stone on hero wash, and dark-mode muted text `#CFC3B5` on `#2A201B`).

### 2.3 Touch Targets (Mobile `320px–414px`)
- **Good:** Header buttons in `src/App.tsx` enforce `min-h-[40px]` (40×40px–44×44px). Primary CTAs are generous full-tap buttons.
- **Needs polish (`P1`):**
  - Hero secondary link (`Voir les accessoires`) and some footer/table links use compact text line-height (< 44px hit box).
  - Map region `<path>` polygons and small prefecture callout targets on `390px` require fine finger precision; users benefit from keeping the 3-step dropdown stepper directly below (already implemented).

### 2.4 Arabic / RTL Rendering & Plate Typography Legibility
- **Verified:**
  - `src/App.tsx:163` dynamically toggles `document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'`.
  - Plate renderer (`src/components/PlateSvgRenderer.tsx`) pairs `Barlow Condensed` / `DIN 1451 Engschrift` / `FE-Schrift` fallbacks (`.font-plate`, tabular lining numerals) with `Cairo` / `Noto Sans Arabic` (`.font-arabic-plate`).
  - Arabic bidi isolation (`<bdi>`) was previously applied in `TrackingPortalSection.tsx`.
- **Gaps (`P1` — real findings):**
  1. **Incomplete Arabic localization:** `src/components/admin/*`, `src/components/TrackingPortalSection.tsx`, `src/components/InfoLegalModal.tsx`, and `src/components/HeaderModals.tsx` are predominantly **French-only**, creating mixed-language screens when `lang === 'ar'` sets `dir="rtl"`.
  2. **Unverified font loading fallback:** Google Fonts (`index.html`) loads `Barlow Condensed`, `Cairo`, `Inter`, `JetBrains Mono`, `Noto Sans Arabic`, `Plus Jakarta Sans` — **zero local/self-hosted `.woff2` fallback** (`DIN 1451` / `FE-Schrift` are not shipped as font files). Risk of font swap CLS and regulatory glyph drift.
  3. **RTL automated screenshot sweep:** `tests/e2e/flagshipMapAcceptance.mjs` and `tests/e2e/adminSettingsVisualCheck.ts` do not currently assert RTL (`lang === 'ar'`) screenshots across `320px–1440px` (`UNVERIFIED / TODO`).

### 2.5 Configurator Cognitive Load & Journey Clarity
- **Strengths:**
  - Single authoritative `<MoroccoInteractiveMap />` inside flagship hero; no duplicate map.
  - Clear 2-option radio split (`Vérifier mon éligibilité` requiring carte grise vs `Commander une plaque` skipping upload/eligibility).
  - Compact 3-step geo selector (`Région administrative → Préfecture / Province → Code plaque`) directly below hero.
- **Friction points (`P0`/`P1`):**
  - Users can interact with the **hero geo stepper**, the **map**, AND the **4-step `GuidedOrderJourney`** right below — on desktop the transition between hero selection and scrolling into `GuidedOrderJourney` can feel slightly redundant for first-time low-digital-literacy users.
  - On `StepVehicle.tsx`, because OCR is **not active**, users must upload a file *and* manually fill fields — clearly communicated honestly, but adding a visual diagram highlighting *where* to find the code/series letter on a Moroccan carte grise would sharply reduce drop-off (`P1`).

### 2.6 KYC Upload Clarity & Trust
- **Good:** Honest messaging in `StepVehicle.tsx:435` explains files remain local in the preview, and `AdminOrderOpsPanel.tsx` uses clear KYC statuses (`none`, `uploaded`, `verified`, `rejected`, `purged`) with mandatory rejection reasons.
- **Gaps (`P0`):**
  - Customer-facing storefront **does not actually transmit** KYC files to the private server vault yet — trust copy must stay honest until wired to real R2/S3 storage.
  - Missing explicit inline file validation UX summary before upload (max 10 MB, JPG/PNG/PDF, blur/glare tips, and instant preview crop/rotate).

### 2.7 Loading, Empty & Error States
- **Admin (`AdminSettingsPage.tsx` / `AdminOrderOpsPanel.tsx`):** Explicit loading & API error banners exist; empty states for missing KYC docs are clear.
- **Storefront (`App.tsx`, `EshopSection.tsx`, `TrackingPortalSection.tsx`):**
  - No API loading skeletons exist yet because data is hardcoded/`localStorage`. Once connected to `/api/pricing/public` and `/api/orders`, loading, retry, and offline states must be added (`P0`).
  - **Missing React `ErrorBoundary`** (`src/main.tsx`): any runtime exception blanks the entire viewport (`P0`).

### 2.8 Core Web Vitals (LCP / CLS / Bundle Bottlenecks)
*Measured directly from `vite build` output — live field CWV / Lighthouse scores are `UNVERIFIED / TODO`.*

| Metric / Artifact | Measured Value | Target (MVP) | Root Cause / Impact |
| --- | --- | --- | --- |
| Total `dist/` size | **12 MB** | < 3 MB | `vite.config.ts` copies all 9.8 MB of `src/assets/images/` raw into `dist/src/assets` |
| Main JS bundle (`dist/assets/index-*.js`) | **1.1 MB** (uncompressed) | < 350 KB (route-split) | No `React.lazy()` code splitting for `/admin/settings`, legacy data bundled eagerly |
| CSS bundle (`dist/assets/index-*.css`) | **81 KB** | < 60 KB | Clean, minor savings after pruning dead components |
| Hero LCP image (`morocco_plates_hero_bg_*.jpg`) | **691 KB** JPEG | ≤ 150 KB WebP/AVIF | Uncompressed JPEG duplicated in `dist/assets/` AND `dist/src/assets/images/` |
| E-shop product images (13 JPEGs) | **598 KB – 859 KB each** (~9.1 MB total) | ≤ 80 KB WebP each | No responsive `srcset`, no WebP/AVIF compression |
| Google Fonts render path | External CSS (`index.html`) | Self-hosted subset `.woff2` + `font-display: swap` | 6 font families loaded from Google CDN (`CLS` / slow 3G mobile Morocco risk) |
| CLS reservations | `UNVERIFIED / TODO` | `CLS < 0.1` | Verify explicit `aspect-ratio` on all e-shop cards & hero image container |
