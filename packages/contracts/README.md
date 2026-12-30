# API Contracts

This directory is the shared boundary for HTTP request/response contracts.
It must not depend on `src/`, `server/`, React, or runtime application code.

The OpenAPI 3.1 document is `openapi.json`; `http.ts` holds shared transport
types. Keep this layer free of customer data, KYC samples, credentials, and
provider-specific secrets. `npm run check:openapi` validates references and
keeps documented HTTP methods/paths in sync with `server/**`.

Shared domain types, pure workflow/pricing engines, and fail-closed compliance
rules (`compliance.ts`, `types/*`, `orderWorkflow.ts`, `carteGriseWorkflow.ts`,
`partnerNetworkEngine.ts`, `placesService.ts`, `pricingEngine.ts`) now live
directly in this package. The legacy `server/** -> src/**` allowlist in
`scripts/check-architecture-boundaries.mjs` is empty (closed in `#10`, commit
`47918cd`).
