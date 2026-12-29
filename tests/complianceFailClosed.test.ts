import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  COMPLIANCE_NON_AFFILIATION_NOTICE,
  combineComplianceStates,
  evaluateCatalogProductCompliance,
  evaluateComplianceRule,
  evaluateNarsaAccessPolicy,
  evaluatePlateCompliance,
  evaluateProductionComplianceGate,
  evaluateRetentionCompliance,
  normalizeVerificationState,
} from '../packages/contracts/compliance.ts';
import { validatePlateConfig } from '../src/data/plateValidation.ts';
import { createBlaktyApp } from '../server/createApp.ts';

test('normalizeVerificationState and combineComplianceStates are strictly fail-closed', () => {
  assert.equal(normalizeVerificationState('verified'), 'verified');
  assert.equal(normalizeVerificationState('verified_public_source'), 'verified');

  assert.equal(normalizeVerificationState('unverified'), 'TODO_VERIFY');
  assert.equal(normalizeVerificationState('partially_verified'), 'TODO_VERIFY');
  assert.equal(normalizeVerificationState('unverified_annex_required'), 'TODO_VERIFY');
  assert.equal(normalizeVerificationState('TODO_VERIFY'), 'TODO_VERIFY');
  assert.equal(normalizeVerificationState('TODO_LEGAL'), 'TODO_VERIFY');

  // Unknown, empty, null, undefined -> blocked
  assert.equal(normalizeVerificationState('blocked'), 'blocked');
  assert.equal(normalizeVerificationState(''), 'blocked');
  assert.equal(normalizeVerificationState(null), 'blocked');
  assert.equal(normalizeVerificationState(undefined), 'blocked');
  assert.equal(normalizeVerificationState('approved_by_guess'), 'blocked');
  assert.equal(normalizeVerificationState(123), 'blocked');

  // Precedence: blocked > TODO_VERIFY > verified
  assert.equal(combineComplianceStates([]), 'blocked');
  assert.equal(combineComplianceStates(['verified', 'verified']), 'verified');
  assert.equal(combineComplianceStates(['verified', 'TODO_VERIFY']), 'TODO_VERIFY');
  assert.equal(combineComplianceStates(['verified', 'TODO_VERIFY', 'blocked']), 'blocked');
});

test('evaluateComplianceRule blocks uncertain and unknown rules by default', () => {
  const ok = evaluateComplianceRule({ ruleId: 'TEST_OK', status: 'verified' });
  assert.equal(ok.state, 'verified');
  assert.equal(ok.allowed, true);
  assert.equal(ok.requiresHumanReview, false);

  const uncertain = evaluateComplianceRule({ ruleId: 'TEST_TODO', status: 'unverified' });
  assert.equal(uncertain.state, 'TODO_VERIFY');
  assert.equal(uncertain.allowed, false);
  assert.equal(uncertain.requiresHumanReview, true);

  const unknown = evaluateComplianceRule({ ruleId: 'TEST_UNKNOWN', status: undefined });
  assert.equal(unknown.state, 'blocked');
  assert.equal(unknown.allowed, false);
  assert.equal(unknown.requiresHumanReview, true);
});

test('evaluatePlateCompliance enforces verified vs TODO_VERIFY vs blocked fail-closed', () => {
  const verified = evaluatePlateCompliance({
    format: 'car-front',
    specialKind: 'remorque',
    quantityMode: 'pair',
    number: '48120',
    letterVerificationStatus: 'verified',
    prefectureVerificationStatus: 'verified',
  });
  assert.equal(verified.state, 'verified');
  assert.equal(verified.validForDraft, true);
  assert.equal(verified.productionAllowed, true);

  const todoVerifyW18 = evaluatePlateCompliance({
    format: 'special',
    specialKind: 'w18',
    quantityMode: 'unit',
    number: '1024',
    letterVerificationStatus: 'verified',
    prefectureVerificationStatus: 'verified',
  });
  assert.equal(todoVerifyW18.state, 'TODO_VERIFY');
  assert.equal(todoVerifyW18.validForDraft, true);
  assert.equal(todoVerifyW18.productionAllowed, false);

  const todoVerifyPref = evaluatePlateCompliance({
    format: 'car-front',
    quantityMode: 'unit',
    number: '500',
    letterVerificationStatus: 'unverified',
    prefectureVerificationStatus: 'unverified',
  });
  assert.equal(todoVerifyPref.state, 'TODO_VERIFY');
  assert.equal(todoVerifyPref.productionAllowed, false);

  const blockedCollection = evaluatePlateCompliance({
    format: 'special',
    specialKind: 'collection',
    quantityMode: 'unit',
    number: '500',
    letterVerificationStatus: 'verified',
    prefectureVerificationStatus: 'verified',
  });
  assert.equal(blockedCollection.state, 'blocked');
  assert.equal(blockedCollection.validForDraft, false);
  assert.equal(blockedCollection.productionAllowed, false);

  const blockedUnknownFormat = evaluatePlateCompliance({
    format: 'invalid-format',
    quantityMode: 'unit',
    number: '123',
    letterVerificationStatus: 'verified',
    prefectureVerificationStatus: 'verified',
  });
  assert.equal(blockedUnknownFormat.state, 'blocked');
  assert.equal(blockedUnknownFormat.productionAllowed, false);

  // validatePlateConfig exposes centralized complianceStatus & productionAllowed
  const validated = validatePlateConfig({
    format: 'special',
    specialKind: 'w18',
    number: '1234',
    arabicLetter: 'أ',
    prefectureCode: 48,
    internationalBand: true,
    showRivets: false,
    quantityMode: 'unit',
    extraPairs: 0,
  });
  assert.equal(validated.complianceStatus, 'TODO_VERIFY');
  assert.equal(validated.productionAllowed, false);
});

test('evaluateCatalogProductCompliance and evaluateProductionComplianceGate fail closed', () => {
  assert.equal(
    evaluateCatalogProductCompliance({ publicationStatus: 'published', regulatoryCompliant: true }).allowed,
    true
  );
  assert.equal(
    evaluateCatalogProductCompliance({ publicationStatus: 'published', regulatoryCompliant: false }).allowed,
    false
  );
  assert.equal(evaluateCatalogProductCompliance({}).allowed, false);

  // Missing kycRequired defaults to true -> blocks unverified docs
  assert.equal(
    evaluateProductionComplianceGate({ documentStatus: 'uploaded' }).allowed,
    false
  );
  assert.equal(
    evaluateProductionComplianceGate({ documentStatus: 'not_required' }).allowed,
    false
  );
  // Accessories with kycRequired: false + not_required -> allowed
  assert.equal(
    evaluateProductionComplianceGate({ kycRequired: false, documentStatus: 'not_required' }).allowed,
    true
  );
  // Uncertain plate compliance blocks production even if KYC is verified
  const blockedByPlate = evaluateProductionComplianceGate({
    kycRequired: true,
    documentStatus: 'verified',
    plateComplianceState: 'TODO_VERIFY',
  });
  assert.equal(blockedByPlate.allowed, false);
  assert.equal(blockedByPlate.state, 'TODO_VERIFY');

  // Failed payment blocks production
  assert.equal(
    evaluateProductionComplianceGate({
      kycRequired: true,
      documentStatus: 'verified',
      paymentStatus: 'failed',
      plateComplianceState: 'verified',
    }).allowed,
    false
  );
});

test('evaluateRetentionCompliance and evaluateNarsaAccessPolicy fail closed', () => {
  assert.equal(evaluateRetentionCompliance({ days: 0, legalStatus: 'TODO_LEGAL', isProduction: true }).state, 'blocked');
  assert.equal(evaluateRetentionCompliance({ days: 30, legalStatus: 'TODO_LEGAL', isProduction: true }).state, 'TODO_VERIFY');
  assert.equal(evaluateRetentionCompliance({ days: 30, legalStatus: 'TODO_LEGAL', isProduction: true }).allowed, false);
  assert.equal(evaluateRetentionCompliance({ days: 30, legalStatus: 'configured', isProduction: true }).allowed, true);

  const narsaDefault = evaluateNarsaAccessPolicy();
  assert.equal(narsaDefault.state, 'blocked');
  assert.equal(narsaDefault.allowed, false);
  assert.ok(narsaDefault.reason.includes(COMPLIANCE_NON_AFFILIATION_NOTICE));

  const narsaWithDoc = evaluateNarsaAccessPolicy({ hasDocumentedAuthorization: true });
  assert.equal(narsaWithDoc.state, 'TODO_VERIFY');
  assert.equal(narsaWithDoc.allowed, false);
});

test('POST /api/orders rejects blocked plate configurations fail-closed with 400', async () => {
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'ComplianceTestPass!2026',
    sessionSecret: 'sec-compliance-test-0123456789',
  });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const baseUrl = typeof addr === 'object' && addr ? `http://127.0.0.1:${addr.port}` : '';

  try {
    const badFormatRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { fullName: 'Client Démo', phone: '0600000001', city: 'Oujda' },
        plate: { format: 'unknown-format', number: '1234', arabicLetter: 'أ', prefectureCode: 48, quantityMode: 'unit' },
      }),
    });
    assert.equal(badFormatRes.status, 400);

    const badCollectionRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { fullName: 'Client Démo', phone: '0600000002', city: 'Oujda' },
        plate: { format: 'special', specialKind: 'collection', number: '1234', arabicLetter: 'أ', prefectureCode: 48, quantityMode: 'unit' },
      }),
    });
    assert.equal(badCollectionRes.status, 400);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('UI and catalog sources do not simulate official NARSA verification', () => {
  const root = process.cwd();
  const showcase = fs.readFileSync(path.join(root, 'src/components/ComponentShowcase.tsx'), 'utf8');
  const catalog = fs.readFileSync(path.join(root, 'src/data/catalog.ts'), 'utf8');

  assert.equal(showcase.includes('Vérification NARSA simulée'), false);
  assert.equal(showcase.includes('Validation NARSA confirmée'), false);
  assert.equal(catalog.includes('Vérification conformité NARSA complétée'), false);
});
