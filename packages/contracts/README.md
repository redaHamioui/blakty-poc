# API Contracts

This directory is the shared boundary for HTTP request/response contracts.
It must not depend on `src/`, `server/`, React, or runtime application code.

The OpenAPI 3.1 document is `openapi.json`; `http.ts` holds shared transport
types. Keep this layer free of customer data, KYC samples, credentials, and
provider-specific secrets. `npm run check:openapi` validates references and
keeps documented HTTP methods/paths in sync with `server/**`.

The current API still imports a fixed set of pure domain/type modules from
`src/`. Those legacy imports are recorded in
`scripts/check-architecture-boundaries.mjs`; they are not permission to add
new API-to-frontend dependencies. Issue #10 remains open until the legacy
dependencies are moved behind an explicit shared domain/contracts boundary.
