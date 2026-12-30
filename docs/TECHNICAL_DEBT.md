# Technical Debt Register (TODO / FIXME)

Consolidated inventory of all `TODO` and `FIXME` occurrences across `src/`, `server/`, `packages/`, and `tests/` (Phase 2 — T7). No source files were modified at that time.

> **Note:** Line numbers marked `[VERIFY]` were recorded against the pre-Phase-3/4 sources. `AdminSettingsPage.tsx` was split into `admin/sections/` in Phase 4; exact line numbers in the shell file and its sections will differ. All occurrences remain present — only their locations have shifted.

Total occurrences at Phase 2 baseline: **57**

| Location | Comment / Context | Proposal |
| --- | --- | --- |
| `src/components/admin/sections/SettingsSection.tsx` `[VERIFY line]` | `placeholder="RETENTION_KYC_DAYS (TODO_LEGAL)"` | defer — blocked on legal/CNDP ruling |
| `src/components/admin/sections/SettingsSection.tsx` `[VERIFY line]` | `TODO_LEGAL : définir RETENTION_KYC_DAYS (7 à 365 j) après validation CNDP / Loi n° 09-08.` | defer — blocked on legal/CNDP ruling |
| `server/security.ts:89` | `legalStatus: 'configured' \| 'TODO_LEGAL';` | defer — blocked on legal/CNDP ruling |
| `server/security.ts:101` | `return { days: parsed, source: 'env', legalStatus: 'TODO_LEGAL' };` | defer — blocked on legal/CNDP ruling |
| `server/security.ts:105` | `'TODO_LEGAL: RETENTION_KYC_DAYS est obligatoire en production (aucune valeur par défaut implicite tant que la durée légale CNDP n’est pas tr` | defer — blocked on legal/CNDP ruling |
| `server/security.ts:108` | `return { days: 0, source: 'todo_legal_dev_unset', legalStatus: 'TODO_LEGAL' };` | defer — blocked on legal/CNDP ruling |
| `server/createApp.ts:347` | `? { days: options.retentionKycDays, source: 'env' as const, legalStatus: 'TODO_LEGAL' as const }` | defer — blocked on legal/CNDP ruling |
| `server/createApp.ts:350` | `logger.warn('RETENTION_KYC_DAYS non défini (TODO_LEGAL) — requis en production.');` | defer — blocked on legal/CNDP ruling |
| `packages/contracts/carteGriseWorkflow.ts:33` | `* Read from server RETENTION_KYC_DAYS env var (TODO_LEGAL pending counsel confirmation).` | defer — blocked on legal/CNDP ruling |
| `packages/contracts/carteGriseWorkflow.ts:37` | `export const RETENTION_LEGAL_STATUS = 'TODO_LEGAL' as const;` | defer — blocked on legal/CNDP ruling |
| `packages/contracts/compliance.ts:5` | `* - Three canonical states: 'verified' \| 'TODO_VERIFY' \| 'blocked'.` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:11` | `export type ComplianceVerificationState = 'verified' \| 'TODO_VERIFY' \| 'blocked';` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:25` | `const KNOWN_TODO_VERIFY_STATES = new Set([` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:29` | `'TODO_VERIFY',` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:30` | `'TODO_LEGAL',` | defer — blocked on legal/CNDP ruling |
| `packages/contracts/compliance.ts:41` | `if (KNOWN_TODO_VERIFY_STATES.has(normalized)) return 'TODO_VERIFY';` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:47` | `* blocked > TODO_VERIFY > verified.` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:54` | `if (states.includes('TODO_VERIFY')) return 'TODO_VERIFY';` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:60` | `* By default, 'TODO_VERIFY' is NOT allowed for automated execution.` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:78` | `if (state === 'TODO_VERIFY') {` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:81` | `state: 'TODO_VERIFY',` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:87` | `'Règle « ${input.ruleId} » en attente de vérification officielle (TODO_VERIFY).',` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:112` | `/** True when configuration syntax is valid for preview/draft (even if TODO_VERIFY). */` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:144` | `formatState = 'TODO_VERIFY';` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:158` | `specialKindState = 'TODO_VERIFY';` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:206` | `} else if (letterState === 'TODO_VERIFY') {` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:208` | `'Correspondance lettre arabe/latine non confirmée sur l’annexe PDF officielle (TODO_VERIFY).'` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:216` | `} else if (prefectureState === 'TODO_VERIFY') {` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:217` | `warnings.push('Code préfecture/province marqué [NON VÉRIFIÉ / À VALIDER] (TODO_VERIFY).');` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:282` | `* - Blocks any uncertain ('TODO_VERIFY') or 'blocked' plate compliance state.` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:333` | `input.plateComplianceState === 'TODO_VERIFY'` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:334` | `? 'Production bloquée : règle plaque en attente de vérification officielle (TODO_VERIFY).'` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:364` | `state: input.isProduction ? 'blocked' : 'TODO_VERIFY',` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:375` | `state: 'TODO_VERIFY',` | defer — requires official BO/NARSA primary source verification |
| `packages/contracts/compliance.ts:379` | `reason: 'Durée configurée techniquement, mais validation juridique CNDP (TODO_LEGAL) requise.',` | defer — blocked on legal/CNDP ruling |
| `packages/contracts/compliance.ts:401` | `state: 'TODO_VERIFY',` | defer — requires official BO/NARSA primary source verification |
| `tests/p0Security.test.ts:204` | `assert.equal(resolveRetentionKycDays({ NODE_ENV: 'development' }).legalStatus, 'TODO_LEGAL');` | defer — blocked on legal/CNDP ruling |
| `tests/complianceFailClosed.test.ts:23` | `assert.equal(normalizeVerificationState('unverified'), 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:24` | `assert.equal(normalizeVerificationState('partially_verified'), 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:25` | `assert.equal(normalizeVerificationState('unverified_annex_required'), 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:26` | `assert.equal(normalizeVerificationState('TODO_VERIFY'), 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:27` | `assert.equal(normalizeVerificationState('TODO_LEGAL'), 'TODO_VERIFY');` | defer — blocked on legal/CNDP ruling |
| `tests/complianceFailClosed.test.ts:37` | `// Precedence: blocked > TODO_VERIFY > verified` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:40` | `assert.equal(combineComplianceStates(['verified', 'TODO_VERIFY']), 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:41` | `assert.equal(combineComplianceStates(['verified', 'TODO_VERIFY', 'blocked']), 'blocked');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:50` | `const uncertain = evaluateComplianceRule({ ruleId: 'TEST_TODO', status: 'unverified' });` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:51` | `assert.equal(uncertain.state, 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:61` | `test('evaluatePlateCompliance enforces verified vs TODO_VERIFY vs blocked fail-closed', () => {` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:82` | `assert.equal(todoVerifyW18.state, 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:93` | `assert.equal(todoVerifyPref.state, 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:130` | `assert.equal(validated.complianceStatus, 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:163` | `plateComplianceState: 'TODO_VERIFY',` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:166` | `assert.equal(blockedByPlate.state, 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
| `tests/complianceFailClosed.test.ts:181` | `assert.equal(evaluateRetentionCompliance({ days: 0, legalStatus: 'TODO_LEGAL', isProduction: true }).state, 'blocked');` | defer — blocked on legal/CNDP ruling |
| `tests/complianceFailClosed.test.ts:182` | `assert.equal(evaluateRetentionCompliance({ days: 30, legalStatus: 'TODO_LEGAL', isProduction: true }).state, 'TODO_VERIFY');` | defer — blocked on legal/CNDP ruling |
| `tests/complianceFailClosed.test.ts:183` | `assert.equal(evaluateRetentionCompliance({ days: 30, legalStatus: 'TODO_LEGAL', isProduction: true }).allowed, false);` | defer — blocked on legal/CNDP ruling |
| `tests/complianceFailClosed.test.ts:192` | `assert.equal(narsaWithDoc.state, 'TODO_VERIFY');` | defer — keep as compliance/guard test assertion |
