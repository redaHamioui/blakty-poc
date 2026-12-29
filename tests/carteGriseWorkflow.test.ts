import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createBlaktyApp } from '../server/createApp.ts';
import {
  ALLOW_REGULATORY_OVERRIDE,
  buildSeparatedOrderParties,
  computeManualFieldDiffs,
  derivePlateConfigFromDossier,
  evaluateRegionConsistency,
  fieldsFromExtraction,
  runCarteGriseExtraction,
} from '../src/lib/carteGriseWorkflow.ts';
import type { CarteGriseDossier } from '../src/types/carteGrise.ts';

// Minimal valid 1x1 PNG bytes (passes PNG magic-byte check)
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function startServer(app: http.RequestListener) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
  return {
    baseUrl,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      ),
  };
}

test('OCR extraction never fabricates missing fields and marks them MISSING / UNREADABLE', () => {
  const ext = runCarteGriseExtraction({
    rectoFileName: 'scan-carte-grise.png',
    versoFileName: 'scan-verso.png',
  });

  assert.equal(ext.ocrAvailable, false);
  assert.equal(ext.status, 'manual_required');
  assert.ok(ext.noticeFr.includes('MISSING / UNREADABLE'));

  const neverFabricatedKeys = [
    'registrationNumber',
    'arabicLetter',
    'prefectureCode',
    'make',
    'modelType',
    'vin',
    'firstRegistrationDate',
    'holderFullName',
    'holderAddress',
    'administrativeRegionId',
  ] as const;

  for (const key of neverFabricatedKeys) {
    assert.equal(ext.fields[key].value, null, `${key} must not be invented`);
    assert.equal(ext.fields[key].source, 'missing', `${key} source must be missing`);
    assert.equal(ext.fields[key].confidence, 'missing', `${key} confidence must be missing`);
    assert.ok(ext.fields[key].missingReason, `${key} must include missingReason`);
  }

  // Explicit filename numeric hint only populates number + prefectureCode with low confidence
  const hinted = runCarteGriseExtraction({
    rectoFileName: 'carte-grise-48120-48.pdf',
  });
  assert.equal(hinted.status, 'partial');
  assert.equal(hinted.fields.registrationNumber.value, '48120');
  assert.equal(hinted.fields.registrationNumber.confidence, 'low');
  assert.equal(hinted.fields.prefectureCode.value, 48);
  assert.equal(hinted.fields.prefectureCode.confidence, 'low');
  assert.equal(hinted.fields.administrativeRegionId.value, 'oriental');
  // Still MUST NOT invent VIN, holder, make, model, or firstRegistrationDate
  assert.equal(hinted.fields.vin.value, null);
  assert.equal(hinted.fields.holderFullName.value, null);
  assert.equal(hinted.fields.make.value, null);
  assert.equal(hinted.fields.modelType.value, null);
});

test('Holder, requester, and recipient stay strictly separated without overwriting holder or auto-blocking', () => {
  const ext = runCarteGriseExtraction({
    rectoFileName: 'specimen.png',
    explicitSpecimenPayload: {
      registrationNumber: '48120',
      arabicLetter: 'أ',
      prefectureCode: 48,
      holderFullName: 'MOHAMED EL AMRANI',
      holderAddress: 'Quartier Lazaret, Oujda',
      vin: 'UU1B5220X0000000?',
    },
  });

  const reviewed = {
    ...fieldsFromExtraction(ext),
    vin: 'UU1B5220X00000009',
  };

  const diffs = computeManualFieldDiffs(ext, reviewed, 'customer');
  assert.equal(diffs.length, 1);
  assert.equal(diffs[0].field, 'vin');
  assert.equal(diffs[0].ocrValue, 'UU1B5220X0000000?');
  assert.equal(diffs[0].correctedValue, 'UU1B5220X00000009');

  const parties = buildSeparatedOrderParties({
    reviewedFields: reviewed,
    requesterInput: {
      isDifferentFromHolder: true,
      fullName: 'Youssef El Amrani',
      phone: '+212600001122',
      email: 'youssef@example.test',
      relationship: 'Fils / Mandataire',
    },
    recipientInput: {
      isDifferentFromRequester: true,
      fullName: 'Garage Al-Qods',
      phone: '+212536000099',
      city: 'Oujda',
      address: 'Bd Allal El Fassi',
    },
  });

  // Holder MUST remain untouched from carte grise
  assert.equal(parties.vehicleHolder.fullName, 'MOHAMED EL AMRANI');
  assert.equal(parties.vehicleHolder.source, 'carte_grise');
  // Requester is preserved separately
  assert.equal(parties.requester.isDifferentFromHolder, true);
  assert.equal(parties.requester.fullName, 'Youssef El Amrani');
  // Recipient is preserved separately
  assert.equal(parties.recipient?.isDifferentFromRequester, true);
  assert.equal(parties.recipient?.fullName, 'Garage Al-Qods');
});

test('Region map mismatch blocks progression by default (ALLOW_REGULATORY_OVERRIDE = false) and never uses holder address', () => {
  assert.equal(ALLOW_REGULATORY_OVERRIDE, false);

  // Code 48 belongs to Oriental, selecting Casablanca-Settat (code 6) MUST mismatch and block
  const blocked = evaluateRegionConsistency({
    derivedPrefectureCode: 48,
    selectedRegionId: 'casablanca-settat',
    selectedPrefectureCode: 6,
  });
  assert.equal(blocked.status, 'mismatch');
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.overrideAllowed, false);
  assert.equal(
    blocked.messageFr,
    '⚠️ La région sélectionnée ne correspond pas aux informations détectées sur votre carte grise. Vérifiez votre choix avant de continuer.'
  );

  // Matching code 48 in Oriental passes
  const ok = evaluateRegionConsistency({
    derivedPrefectureCode: 48,
    selectedRegionId: 'oriental',
    selectedPrefectureCode: 48,
  });
  assert.equal(ok.status, 'match');
  assert.equal(ok.blocked, false);

  // Config-gated override requires BOTH flag=true AND reason length >= 6
  const overrideNoReason = evaluateRegionConsistency({
    derivedPrefectureCode: 48,
    selectedRegionId: 'casablanca-settat',
    selectedPrefectureCode: 6,
    allowRegulatoryOverride: true,
    overrideReason: 'ok',
  });
  assert.equal(overrideNoReason.blocked, true);
  assert.equal(overrideNoReason.overrideApplied, false);

  const overrideWithReason = evaluateRegionConsistency({
    derivedPrefectureCode: 48,
    selectedRegionId: 'casablanca-settat',
    selectedPrefectureCode: 6,
    allowRegulatoryOverride: true,
    overrideReason: 'Dérogation juridique vérifiée réf. 2026-01',
  });
  assert.equal(overrideWithReason.blocked, false);
  assert.equal(overrideWithReason.overrideApplied, true);

  // Derived plate preview stays indeterminate when code is absent
  const derivedIndet = derivePlateConfigFromDossier({
    dossierId: 'CG-TEST',
    fields: {
      registrationNumber: null,
      arabicLetter: null,
      prefectureCode: null,
      make: null,
      modelType: null,
      vin: null,
      firstRegistrationDate: null,
      vehicleCategory: 'normal_car',
      holderFullName: null,
      holderAddress: 'Rue de Casablanca', // must NOT override prefectureCode
      administrativeRegionId: null,
      plateFormatHint: null,
    },
    regionCheck: evaluateRegionConsistency({
      derivedPrefectureCode: null,
      selectedRegionId: 'oriental',
      selectedPrefectureCode: null,
    }),
    baseConfig: {
      format: 'car-front',
      specialKind: 'remorque',
      number: '48120',
      arabicLetter: 'أ',
      prefectureCode: 48,
      internationalBand: true,
      showRivets: true,
      quantityMode: 'pair',
      extraPairs: 0,
    },
  });
  assert.equal(derivedIndet.spec.needsHumanVerification, true);
  assert.equal(derivedIndet.plateConfig.prefectureCode, 48);
});

test('Server API enforces private access control, 422 mismatch block, REPLACED history, signed URLs, mandatory rejection reason and purge', async () => {
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'blakty-cg-test-pass',
    sessionSecret: 'cg-test-secret-0123456789abcdef',
  });
  const { baseUrl, close } = await startServer(app);

  try {
    // 1. Admin documents endpoint requires auth
    const unauthList = await fetch(`${baseUrl}/api/admin/vehicle-documents`);
    assert.equal(unauthList.status, 401);

    // 2. Reject spoofed MIME/magic bytes
    const badMimeRes = await fetch(`${baseUrl}/api/carte-grise/dossiers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recto: {
          fileName: 'fake.png',
          mimeType: 'image/png',
          contentBase64: Buffer.from('not-a-real-png').toString('base64'),
        },
      }),
    });
    assert.equal(badMimeRes.status, 400);

    // 3. Create valid private dossier (demo specimen so code 48 is present)
    const createRes = await fetch(`${baseUrl}/api/carte-grise/dossiers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recto: {
          fileName: 'cg-recto-v1.png',
          mimeType: 'image/png',
          contentBase64: TINY_PNG_BASE64,
        },
        useDemoSpecimen: true,
      }),
    });
    assert.equal(createRes.status, 201);
    const { dossier, dossierToken } = (await createRes.json()) as {
      dossier: CarteGriseDossier;
      dossierToken: string;
    };
    assert.equal(dossier.status, 'REVIEW_REQUIRED');
    assert.equal(dossier.rectoFile?.version, 1);
    assert.equal(dossier.dataOrigin, 'MOCK_PILOT_DATA');
    const initialFileId = dossier.rectoFile!.id;

    // 4. Private GET blocked without token or with wrong token
    const noTokGet = await fetch(`${baseUrl}/api/carte-grise/dossiers/${dossier.id}`);
    assert.equal(noTokGet.status, 403);
    const badTokGet = await fetch(`${baseUrl}/api/carte-grise/dossiers/${dossier.id}`, {
      headers: { 'x-dossier-token': 'invalid-token' },
    });
    assert.equal(badTokGet.status, 403);
    const okTokGet = await fetch(`${baseUrl}/api/carte-grise/dossiers/${dossier.id}`, {
      headers: { 'x-dossier-token': dossierToken },
    });
    assert.equal(okTokGet.status, 200);
    assert.equal(okTokGet.headers.get('cache-control'), 'private, no-store');

    // 5. Server enforces 422 on blocked region mismatch when enforceRegionCheck = true
    const mismatchRes = await fetch(`${baseUrl}/api/carte-grise/dossiers/${dossier.id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-dossier-token': dossierToken },
      body: JSON.stringify({
        reviewedFields: dossier.reviewedFields,
        selectedRegionId: 'casablanca-settat',
        selectedPrefectureCode: 6,
        enforceRegionCheck: true,
      }),
    });
    assert.equal(mismatchRes.status, 422);

    // 6. Replace recto preserves v1 in fileHistory with status REPLACED
    const replaceRes = await fetch(`${baseUrl}/api/carte-grise/dossiers/${dossier.id}/replace`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-dossier-token': dossierToken },
      body: JSON.stringify({
        side: 'recto',
        file: {
          fileName: 'cg-recto-v2.png',
          mimeType: 'image/png',
          contentBase64: TINY_PNG_BASE64,
        },
      }),
    });
    assert.equal(replaceRes.status, 200);
    const { dossier: replacedDossier } = (await replaceRes.json()) as { dossier: CarteGriseDossier };
    assert.equal(replacedDossier.rectoFile?.version, 2);
    assert.equal(replacedDossier.fileHistory.length, 1);
    assert.equal(replacedDossier.fileHistory[0].id, initialFileId);
    assert.equal(replacedDossier.fileHistory[0].status, 'REPLACED');
    assert.equal(replacedDossier.fileHistory[0].replacedByFileId, replacedDossier.rectoFile?.id);
    assert.ok(replacedDossier.auditTrail.some((a) => a.diffSummary.includes('REPLACED')));

    // 7. Admin login & RBAC checks
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@blakty.com', password: 'blakty-cg-test-pass' }),
    });
    const { token: adminToken } = (await adminLogin.json()) as { token: string };

    const roLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'audit@blakty.com', password: 'blakty-cg-test-pass' }),
    });
    const { token: roToken } = (await roLogin.json()) as { token: string };

    // Readonly can list dossiers but CANNOT issue signed URLs or purge
    const roList = await fetch(`${baseUrl}/api/admin/vehicle-documents`, {
      headers: { Authorization: `Bearer ${roToken}` },
    });
    assert.equal(roList.status, 200);
    const roSigned = await fetch(`${baseUrl}/api/admin/vehicle-documents/${dossier.id}/signed-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${roToken}` },
      body: JSON.stringify({ fileId: replacedDossier.rectoFile?.id }),
    });
    assert.equal(roSigned.status, 403);

    // 8. Admin issues 120s signed URL and fetches with private, no-store cache header
    const signedRes = await fetch(`${baseUrl}/api/admin/vehicle-documents/${dossier.id}/signed-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ fileId: replacedDossier.rectoFile?.id }),
    });
    assert.equal(signedRes.status, 200);
    const signedData = (await signedRes.json()) as { url: string; ttlSeconds: number };
    assert.equal(signedData.ttlSeconds, 120);

    const fileFetch = await fetch(`${baseUrl}${signedData.url}`);
    assert.equal(fileFetch.status, 200);
    assert.equal(fileFetch.headers.get('cache-control'), 'private, no-store');

    // 9. Rejection transition requires mandatory reason >= 4 chars
    const badReject = await fetch(`${baseUrl}/api/admin/vehicle-documents/${dossier.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'REJECTED', reason: 'no' }),
    });
    assert.equal(badReject.status, 400);

    const okReject = await fetch(`${baseUrl}/api/admin/vehicle-documents/${dossier.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'REJECTED', reason: 'Image floue sur le VIN' }),
    });
    assert.equal(okReject.status, 200);

    // 10. Purge blocks subsequent signed URL fetch with 404 (and readonly cannot purge)
    const roPurge = await fetch(`${baseUrl}/api/admin/vehicle-documents/${dossier.id}/purge`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${roToken}` },
    });
    assert.equal(roPurge.status, 403);

    const purgeRes = await fetch(`${baseUrl}/api/admin/vehicle-documents/${dossier.id}/purge`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(purgeRes.status, 200);

    const afterPurge = await fetch(`${baseUrl}${signedData.url}`);
    assert.equal(afterPurge.status, 404);
  } finally {
    await close();
  }
});
