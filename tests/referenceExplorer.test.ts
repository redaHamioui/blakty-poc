import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LAST_HIERARCHY_VERIFICATION_DATE,
  MOROCCO_PREFECTURES_HIERARCHY,
  MOROCCO_REGIONS_HIERARCHY,
} from '../src/data/moroccoRegionsHierarchy.ts';
import {
  ALLOW_REGULATORY_OVERRIDE,
  evaluateRegionConsistency,
} from '../src/lib/carteGriseWorkflow.ts';
import {
  filterRegionPrefectures,
  getUnverifiedCodesReport,
  searchMoroccoReference,
} from '../src/lib/moroccoReferenceSearch.ts';

function readProjectFile(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
}

test('searchMoroccoReference supports region, sub-region (FR/AR), and exact code lookup without inventing gaps', () => {
  // Exact numeric code lookup
  const oujdaCode = searchMoroccoReference('48');
  assert.ok(oujdaCode.length >= 1);
  assert.equal(oujdaCode[0].matchKind, 'code');
  assert.equal(oujdaCode[0].region.id, 'oriental');
  assert.equal(oujdaCode[0].prefecture?.code, 48);

  // Arabic region and sub-region lookup
  const orientalAr = searchMoroccoReference('الشرق');
  assert.ok(orientalAr.some((r) => r.region.id === 'oriental'));
  const berkaneAr = searchMoroccoReference('بركان');
  assert.ok(berkaneAr.some((r) => r.prefecture?.code === 49 && r.region.id === 'oriental'));

  // French sub-region lookup
  const guercifFr = searchMoroccoReference('guercif');
  assert.ok(guercifFr.some((r) => r.prefecture?.code === 77 && r.prefecture.verificationStatus === 'unverified'));

  // Missing numeric gaps must NEVER be invented
  for (const gap of ['60', '78', '79', '80', '84', '88', '89', '999']) {
    assert.deepEqual(
      searchMoroccoReference(gap),
      [],
      `Gap/unknown code ${gap} must return empty array`
    );
  }
});

test('filterRegionPrefectures scopes results strictly to the selected region', () => {
  const orientalAll = filterRegionPrefectures('oriental', '');
  assert.ok(orientalAll.length >= 6);
  assert.ok(orientalAll.every((p) => p.regionId === 'oriental'));

  // Searching "Casablanca" inside Oriental must return empty
  assert.deepEqual(filterRegionPrefectures('oriental', 'casablanca'), []);

  // Searching "48" inside Oriental matches Oujda-Angad only
  const oriental48 = filterRegionPrefectures('oriental', '48');
  assert.equal(oriental48.length, 1);
  assert.equal(oriental48[0].code, 48);

  // Searching "وجدة" in Arabic inside Oriental matches Oujda-Angad
  const orientalAr = filterRegionPrefectures('oriental', 'وجدة');
  assert.equal(orientalAr.length, 1);
  assert.equal(orientalAr[0].code, 48);
});

test('getUnverifiedCodesReport accurately flags unverified regions, unverified codes, and omitted gaps', () => {
  const report = getUnverifiedCodesReport();
  assert.equal(report.datasetVersionDate, LAST_HIERARCHY_VERIFICATION_DATE);
  assert.equal(report.totalRegions, 12);
  assert.equal(report.totalPrefectures, MOROCCO_PREFECTURES_HIERARCHY.length);

  assert.deepEqual(
    report.unverifiedRegions.map((r) => r.id).sort(),
    ['draa-tafilalet', 'guelmim-oued-noun']
  );

  const unverifiedCodes = report.unverifiedPrefectures.map((p) => p.code);
  assert.deepEqual(unverifiedCodes, [3, 12, 21, 25, 57, 58, 59, 64, 77, 81, 82, 83, 85, 86]);
  for (const pref of report.unverifiedPrefectures) {
    assert.ok(pref.sourceRef.length > 0, `Unverified code ${pref.code} must document sourceRef`);
  }

  assert.deepEqual(report.missingNumericGaps, [60, 78, 79, 80, 84]);
  assert.equal(MOROCCO_REGIONS_HIERARCHY.length, 12);
});

test('Informative MoroccoReferenceExplorer stays strictly isolated from Step 3 KYC guard and has zero blue UI classes', () => {
  const appSrc = readProjectFile('src/App.tsx');
  const explorerSrc = readProjectFile('src/components/MoroccoReferenceExplorer.tsx');
  const step3Src = readProjectFile('src/components/carteGrise/Step3MapConfirmation.tsx');
  const docSrc = readProjectFile('docs/regulatory/OPEN_REGULATORY_QUESTIONS.md');

  // Explorer mounted once inside Hero with zero state mutation props
  assert.equal((appSrc.match(/<MoroccoReferenceExplorer\b/g) ?? []).length, 1);
  const mountMatch = appSrc.match(/<MoroccoReferenceExplorer[\s\S]*?\/>/);
  assert.ok(mountMatch, 'MoroccoReferenceExplorer JSX mount must exist in App.tsx');
  assert.equal(mountMatch[0].includes('onSelectRegion'), false);
  assert.equal(mountMatch[0].includes('onPlateConfig'), false);
  assert.equal(mountMatch[0].includes('selectedRegionId'), false);

  // Pure map only: NO inputs, NO selects, NO forms
  assert.equal(/<(input|select|form|textarea)\b/.test(explorerSrc), false);

  // Distinct root markers & zero cross-imports
  assert.ok(explorerSrc.includes('data-blakty-map-root="informative-reference"'));
  assert.equal(/<MoroccoInteractiveMap\b/.test(explorerSrc), false);
  assert.equal(/\bevaluateRegionConsistency\b/.test(explorerSrc), false);
  assert.equal(/import\b[^;]*CarteGriseWizard|<CarteGriseWizard\b/.test(explorerSrc), false);
  assert.equal(/import\b[^;]*Step3MapConfirmation|<Step3MapConfirmation\b/.test(explorerSrc), false);

  // Non-contractual label present
  assert.ok(explorerSrc.includes('Informatif · non contractuel'));

  // Step 3 remains the sole authoritative map & blocks mismatch
  assert.equal((step3Src.match(/<MoroccoInteractiveMap\b/g) ?? []).length, 1);
  assert.equal(ALLOW_REGULATORY_OVERRIDE, false);
  const mismatch = evaluateRegionConsistency({
    derivedPrefectureCode: 48,
    selectedRegionId: 'casablanca-settat',
    selectedPrefectureCode: 6,
  });
  assert.equal(mismatch.status, 'mismatch');
  assert.equal(mismatch.blocked, true);

  // Zero blue Tailwind utility classes in explorer
  assert.equal(/\b(?:bg|text|border)-(?:blue|sky|indigo|cyan)-\d+/.test(explorerSrc), false);

  // OPEN_REGULATORY_QUESTIONS.md lists unverified codes and omitted gaps
  assert.ok(docSrc.includes('Unverified Administrative Region & Plate Codes'));
  for (const code of ['57', '58', '59', '77', '81', '82', '83', '85', '86']) {
    assert.ok(docSrc.includes(`\`${code}\``), `docs/regulatory/OPEN_REGULATORY_QUESTIONS.md must list code ${code}`);
  }
  assert.ok(docSrc.includes('`60`, `78`, `79`, `80`, `84`'));
});
