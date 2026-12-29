# Open Regulatory Questions — Carte-Grise-First Workflow

Status: **Draft for Legal Review (Pilot Gate)**
Feature flag default: `ALLOW_REGULATORY_OVERRIDE = false`

Before activating any regulatory override or automated compliance decision in production, the following points require written legal confirmation (counsel / competent Moroccan authorities):

## 1. Region / Prefecture Code Override Eligibility
- **Question:** Under what exact administrative circumstances (e.g., pending change of address, recent *mutation*, *duplicata*, corporate fleet registration across regions, or temporary diplomatic/transit series) may a vehicle legally receive a plate displaying a prefecture/province code different from the code extracted from the current *carte grise*?
- **Current POC Behavior:** Blocked by default (`ALLOW_REGULATORY_OVERRIDE = false`). Any mismatch between the Morocco Map selection and the extracted prefecture code blocks Step 3 progression.
- **Holder Street Address:** BLAKTY **never** derives a legally binding plate code from the holder's postal address.

## 2. Requester ≠ Registered Holder (*Demandeur* vs. *Titulaire*)
- **Question:** When the person placing an order (`demandeur`) is not the registered owner (`titulaire`) listed on the *carte grise* (family member, fleet manager, leasing company, garage, authorized proxy), what supporting proof is legally mandatory before engraving (e.g., signed *procuration*, CNI copy of requester, RC/mandate for B2B)?
- **Current POC Behavior:** Orders are **not** automatically blocked solely because `requester !== holder`. Both entities (plus optional `recipient`) are stored separately and surfaced clearly to operators in `/admin` → **Documents du véhicule**.

## 3. Private KYC Storage, Retention & Purge (Loi n° 09-08 / CNDP)
- **Question:** Confirm the mandatory retention window after delivery/cancellation (currently defaulted to `90` days in POC config), CNDP declaration/authorization references (e.g., F211/F112 and F118 if hosted outside Morocco), and whether physical *carte grise* images must be purged immediately upon completion vs. archived for audit.
- **Current POC Behavior:** Private vault storage outside public directories, short-lived signed access tokens (`120s` TTL, `Cache-Control: private, no-store`), and an Admin-only retention purge hook.

## 4. OCR / Automated Extraction Disclaimers
- **Question:** Confirm acceptable human-in-the-loop verification checklists before any *carte grise* can transition from `REVIEW_REQUIRED` to `VERIFIED` and unlock production.
- **Current POC Behavior:** No server OCR engine is claimed as active; unread/missing fields are explicitly flagged `MISSING / UNREADABLE`, and production always requires explicit human verification.

## 5. Unverified Administrative Region & Plate Codes (Dataset `2026-12-28`)
The informative Morocco Reference Explorer (`MoroccoReferenceExplorer`) and the Step 3 KYC consistency guard share a single versioned dataset (`src/data/moroccoRegionsHierarchy.ts`, `81` entries across `12` regions, last reviewed `2026-12-28`). No code is ever invented; entries with secondary-source divergence remain explicitly flagged `unverified` (`*` on the map, `"À confirmer"` badge in the inspector) pending official BO / NARSA annex confirmation:

- **Unverified Regions (2):** `draa-tafilalet`, `guelmim-oued-noun`
- **Unverified Prefecture / Province Codes (14):**
  - `3` — Salé-Jdida (*Rabat-Salé-Kénitra* · Divergence tables secondaires)
  - `12` — Méchouar Casablanca (*Casablanca-Settat* · À valider annexe NARSA)
  - `21` — Meknès (Al Ismaïlia) (*Fès-Meknès* · À valider annexe NARSA)
  - `25` — Errachidia (*Drâa-Tafilalet* · À valider BO / NARSA)
  - `57` — Khouribga / Sidi Bennour (*Béni Mellal-Khénifra* · Divergence tables secondaires)
  - `58` — Benslimane / Youssoufia (*Casablanca-Settat* · Divergence tables secondaires)
  - `59` — Kénitra (vérif. Rehamna) (*Rabat-Salé-Kénitra* · Divergence tables secondaires)
  - `64` — Guelmim (*Guelmim-Oued Noun* · À valider BO / NARSA)
  - `77` — Guercif (*L’Oriental* · Divergence tables secondaires)
  - `81` — Berrechid (*Casablanca-Settat* · À valider annexe NARSA)
  - `82` — Sidi Slimane (*Rabat-Salé-Kénitra* · À valider annexe NARSA)
  - `83` — Midelt (*Drâa-Tafilalet* · À valider annexe NARSA)
  - `85` — Tinghir (*Drâa-Tafilalet* · À valider annexe NARSA)
  - `86` — Ouezzane (*Tanger-Tétouan-Al Hoceïma* · À valider annexe NARSA)
- **Omitted Numeric Gaps (`1..86`, strictly not invented):** `60`, `78`, `79`, `80`, `84` (confirm official assignment or reservation status before exposing them).

