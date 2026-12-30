# Security Policy

## Supported Versions

This repository is a **Proof of Concept** and is not yet in production.
No versioned release has been made; there is no support window.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Report privately via GitHub's [Security Advisories](../../security/advisories/new) feature
(Repository → Security → Advisories → "Report a vulnerability").

Include:
- A description of the vulnerability and affected component(s).
- Steps to reproduce or a minimal proof of concept.
- Potential impact and any suggested mitigation.

We aim to acknowledge reports within **48 hours** and to provide a resolution timeline within **7 days** of confirmation.

## Scope Notes

- This POC intentionally uses local JSON-file persistence and browser `localStorage`.
  These are known limitations documented in [`README.md`](../README.md) and [`docs/POC_TO_MVP_GATES.md`](../docs/POC_TO_MVP_GATES.md).
- Real customer PII/KYC must never be loaded into this POC.
  See [`docs/regulatory/OPEN_REGULATORY_QUESTIONS.md`](../docs/regulatory/OPEN_REGULATORY_QUESTIONS.md) and [`docs/privacy/KYC_RETENTION.md`](../docs/privacy/KYC_RETENTION.md).
