# API Contracts

This directory is the shared boundary for HTTP request/response contracts.
It must not depend on `src/`, `server/`, React, or runtime application code.

OpenAPI schemas and DTOs belong here or under `docs/api/` once issue #11 is
implemented. Keep this layer free of customer data, KYC samples, credentials,
and provider-specific secrets.

The current API still imports a fixed set of pure domain/type modules from
`src/`. Those legacy imports are recorded in
`scripts/check-architecture-boundaries.mjs`; they are not permission to add
new API-to-frontend dependencies. Issue #10 remains open until the legacy
dependencies are moved behind an explicit shared domain/contracts boundary.
