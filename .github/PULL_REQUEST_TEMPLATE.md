## Summary

<!-- One paragraph: what changed and why. -->

## Type of change

- [ ] Bug fix
- [ ] New feature
- [ ] Refactor (no behavior change)
- [ ] Docs / chore

## Checklist

- [ ] `npm run lint` passes (0 errors — architecture boundaries, OpenAPI parity, TypeScript, ESLint, suppression guardrails, orphan docs).
- [ ] `npm test` passes (all tests green).
- [ ] `npm run build` succeeds; main JS chunk stays under 500 kB.
- [ ] No new `@ts-ignore` / `@ts-expect-error` without a linked issue in the comment.
- [ ] No new bare `any` in `src/` or `server/`.
- [ ] No new `TODO` / `FIXME` without a linked issue.
- [ ] No real customer PII/KYC data or unauthorized NARSA claims introduced.
- [ ] Relevant docs updated (if the change affects setup steps, architecture, or API surface).

## Testing notes

<!-- Describe how the change was tested. Reference any new tests added. -->
