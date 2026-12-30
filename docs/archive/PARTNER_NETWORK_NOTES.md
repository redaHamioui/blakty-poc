> ARCHIVED: This document reflects an earlier point in the project. See docs/POC_AUDIT_AND_ARCHITECTURE.md for the current architecture.

# BLAKTY Local Network — Architecture Notes & Open Decisions

> Extends the existing BLAKTY Google AI Studio POC with **3-way customer order routing**, **mobile-first Espace Graveur**, **dispatch offer cascading**, **Admin partner verification**, and an **immutable commission ledger**.
> All seeded partner workshops and pilot orders carry `dataOrigin: 'MOCK_PILOT_DATA'`. Zero partners are labeled "NARSA-certified" or state-approved.

## Implemented Modules

- **Schema & migration:** `src/types/partnerNetwork.ts`, `server/migrations/001_partner_network.sql` (reference SQL schema for D1/Postgres; **not** executed by the POC JSON store).
- **Pure domain engine:** `src/lib/partnerNetworkEngine.ts` (Haversine distance, availability, Smart Match ranking, state-transition validator, frozen commission snapshot calculator, CSV export with formula neutralization, `MOCK_PILOT_DATA` fixtures).
- **Backend API & RBAC:** `server/partnerNetworkRoutes.ts` mounted by `server/createApp.ts` (public partner browse with **no carte grise required**, self-serve onboarding to `REGISTERED`, `customer`/`partner`/`admin` Bearer HMAC tokens, strict partner isolation, offer TTL expiry & cascading, idempotent `COMPLETED` → ledger write, private verification doc vault).
- **UI modules (zero blue, mobile-first, FR/AR RTL):**
  - `src/components/network/PartnerNetworkMap.tsx` (strictly separate from `MoroccoInteractiveMap`)
  - `src/components/network/PartnerRoutingSelector.tsx` (Options A / B / C)
  - `src/components/network/PartnerOnboardingForm.tsx` (`/partenaires`)
  - `src/components/network/PartnerPortalPage.tsx` (`/graveur`)
  - `src/components/admin/AdminPartnerNetworkPanel.tsx` (tab `Réseau & Litiges` inside `/admin/settings`)

## Open Anti-Bypass (COD & Disintermediation) Decisions

1. **Cash-on-Delivery (COD) fee leakage:** When a customer pays cash directly at pickup or local delivery, the platform cannot auto-deduct its commission. Decide between:
   - *Option 1:* Prepaid partner credit wallet / refundable deposit deducted at `ACCEPTED`.
   - *Option 2:* Weekly settlement invoicing with automatic `dispatchPaused = true` after unpaid balance exceeds threshold (e.g., 500 DH) or overdue > 7 days.
   - *Option 3:* Online card/deposit collection for the BLAKTY commission share once a Moroccan PSP (CMI/Payzone) contract is live.
2. **Phone/WhatsApp masking before acceptance:** Currently full customer phone/address are withheld on pending `dispatch_offers` (`GET /api/partner/offers` exposes city/format/service only). Keep full contact details hidden until `ACCEPTED`, and evaluate masked relay numbers / in-app messaging post-MVP.
3. **Off-platform repeat-order incentives:** Tie warranty, dispute protection, verified reviews, and loyalty discounts strictly to orders completed via BLAKTY (tracked by `handoffPin` + immutable snapshot).
4. **Handoff PIN enforcement:** Optional by default in POC (`requirePinOnHandoff: false`); evaluate enabling by default once SMS/WhatsApp OTP delivery is contracted so partners cannot mark orders `COMPLETED` falsely (or vice versa).
5. **Cancellation & fake-decline gaming:** Track acceptance rate and auto-throttle/pause partners with repeated timeouts/declines during peak windows.

## Remaining POC-to-MVP Blockers

- **Persistence:** `.blakty-data/network-store.json` is single-process synchronous JSON (`fs.writeFileSync`); execute `server/migrations/001_partner_network.sql` on managed Postgres or Cloudflare D1 before live pilot traffic.
- **Private object store & antivirus:** Move business verification docs and order KYC docs from local disk to encrypted private R2/S3 with malware scanning and automated retention purge (`Loi n° 09-08` / CNDP `F211`, `F112`, `F118`).
- **Real geocoding & map tiles:** POC uses an equirectangular SVG pin map (zero external API keys) + Google Maps directions links. Add server-side geocoding or consented browser geolocation (`navigator.geolocation`) and verify whether full interactive map tiles (e.g., MapLibre / Google Maps) are needed.
- **Background offer-expiry timer:** Expiry cascading currently runs lazily on API reads/actions (`sweepExpiredOffers()`). Move to a durable scheduled job / queue worker (Cloudflare Cron / BullMQ) in production.
- **Disable pilot demo login:** `allowPilotDemoAuth` is automatically `false` when `NODE_ENV=production` unless `allowInMemoryOnly` is set — double-check in deployment verification.
- **Legal/regulatory sign-off:** Verify exact partnership contracts, VAT invoicing rules on commissions, and official Moroccan regulations (Arrêté n° 640.26) with legal counsel before onboarding live workshops.
