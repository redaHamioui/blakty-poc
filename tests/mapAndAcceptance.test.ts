import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  MOROCCO_REGIONS_HIERARCHY,
  findRegionForPrefectureCode,
  getPrefecturesForRegion,
} from '../src/data/moroccoRegionsHierarchy.ts';

function readProjectFile(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
}

function summarizeRegionCodes(regionId: string): {
  codes: number[];
  hasUnverified: boolean;
  label: string;
} {
  const prefs = getPrefecturesForRegion(regionId);
  const codes = prefs.map((p) => p.code);
  const hasUnverified = prefs.some((p) => p.verificationStatus === 'unverified');
  const parts: string[] = [];
  let i = 0;
  while (i < prefs.length) {
    let j = i;
    while (j + 1 < prefs.length && prefs[j + 1].code === prefs[j].code + 1) j++;
    const slice = prefs.slice(i, j + 1);
    const star = slice.some((p) => p.verificationStatus === 'unverified') ? '*' : '';
    if (slice.length >= 3) {
      parts.push(`${slice[0].code}–${slice[slice.length - 1].code}${star}`);
    } else if (slice.length === 2) {
      parts.push(
        `${slice[0].code}${slice[0].verificationStatus === 'unverified' ? '*' : ''}, ${slice[1].code}${slice[1].verificationStatus === 'unverified' ? '*' : ''}`
      );
    } else {
      parts.push(`${slice[0].code}${star}`);
    }
    i = j + 1;
  }
  return { codes, hasUnverified, label: parts.join(', ') };
}

test('single authoritative MoroccoInteractiveMap mounted via Carte-Grise-First Step3MapConfirmation (zero duplication)', () => {
  const appSrc = readProjectFile('src/App.tsx');
  const wizardSrc = readProjectFile('src/components/carteGrise/CarteGriseWizard.tsx');
  const step3Src = readProjectFile('src/components/carteGrise/Step3MapConfirmation.tsx');
  const mapSrc = readProjectFile('src/components/MoroccoInteractiveMap.tsx');

  assert.equal(
    (appSrc.match(/<MoroccoInteractiveMap\b/g) ?? []).length,
    0,
    'App.tsx must NOT render MoroccoInteractiveMap directly'
  );
  assert.equal(
    (wizardSrc.match(/<MoroccoInteractiveMap\b/g) ?? []).length,
    0,
    'CarteGriseWizard.tsx must delegate MoroccoInteractiveMap to Step3MapConfirmation'
  );
  assert.equal(
    (appSrc.match(/<CarteGriseWizard\b/g) ?? []).length,
    1,
    'App.tsx must mount CarteGriseWizard exactly once'
  );
  assert.equal(
    appSrc.includes('<StepUnifiedConfigurator'),
    false,
    'App.tsx must NOT mount legacy vehicle-first StepUnifiedConfigurator'
  );
  assert.equal(
    appSrc.includes('<GuidedOrderJourney'),
    false,
    'App.tsx must NOT mount legacy Vérifier/Commander GuidedOrderJourney split'
  );
  assert.ok(
    appSrc.includes('Votre carte grise, votre plaque, votre commande.'),
    'Carte-Grise-First positioning headline must be present'
  );
  assert.equal(
    (step3Src.match(/<MoroccoInteractiveMap\b/g) ?? []).length,
    1,
    'Step3MapConfirmation.tsx must render exactly one MoroccoInteractiveMap'
  );
  assert.ok(
    mapSrc.includes('data-blakty-map-root="authoritative"'),
    'Authoritative map root attribute must be present'
  );
});

test('all 12 Moroccan regions have non-empty code summaries, valid ISO codes, and SVG callout layouts', () => {
  const mapSrc = readProjectFile('src/components/map/mapData.ts');
  assert.equal(MOROCCO_REGIONS_HIERARCHY.length, 12);

  for (const region of MOROCCO_REGIONS_HIERARCHY) {
    assert.match(region.iso, /^MA-(0[1-9]|1[0-2])$/);
    const summary = summarizeRegionCodes(region.id);
    assert.ok(summary.codes.length >= 1, `Region ${region.id} must have >=1 prefecture code`);
    assert.ok(summary.label.length >= 1, `Region ${region.id} summary label must not be empty`);
    assert.ok(
      !summary.codes.includes(88) && !summary.codes.includes(89),
      `Region ${region.id} must not contain invented codes 88/89`
    );
    assert.ok(
      mapSrc.includes(`'${region.id}'`) || mapSrc.includes(`${region.id}:`),
      `REGION_CALLOUT_LAYOUT must include ${region.id}`
    );
  }
});

test('SVG map renders visible callout text labels with registration codes for every region', () => {
  const canvasSrc = readProjectFile('src/components/map/MapCanvas.tsx');
  const panelSrc = readProjectFile('src/components/map/RegionPanel.tsx');
  assert.ok(canvasSrc.includes('data-region-callout={region.id}'));
  assert.ok(canvasSrc.includes('`Codes : ${summary.label}`'));
  assert.ok(panelSrc.includes('<PlateSvgRenderer config={previewPlate} compact />'));
});

test('cross-region switching cleanly detects stale prefecture codes', () => {
  const oujdaRegion = findRegionForPrefectureCode(48);
  assert.equal(oujdaRegion?.id, 'oriental');

  const casaPrefs = getPrefecturesForRegion('casablanca-settat');
  assert.equal(
    casaPrefs.some((p) => p.code === 48),
    false,
    'Code 48 (Oujda) must not belong to Casablanca-Settat'
  );
  assert.equal(
    casaPrefs.some((p) => p.code === 6),
    true,
    'Code 6 (Casablanca Anfa) must belong to Casablanca-Settat'
  );
});

test('no overlapping bounding boxes in REGION_CALLOUT_LAYOUT', () => {
  const mapSrc = readProjectFile('src/components/map/mapData.ts');
  const match = mapSrc.match(/REGION_CALLOUT_LAYOUT[^=]*=\s*\{([\s\S]*?)\n\};/);
  assert.ok(match, 'REGION_CALLOUT_LAYOUT block must be found');

  const boxRegex = /x:\s*(\d+),\s*y:\s*(\d+),\s*w:\s*(\d+),\s*h:\s*(\d+)/g;
  const boxes: Array<{ x: number; y: number; w: number; h: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = boxRegex.exec(match[1])) !== null) {
    boxes.push({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]), h: Number(m[4]) });
  }
  assert.equal(boxes.length, 12, 'Must parse all 12 callout rectangles');

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const overlapX = a.x < b.x + b.w && a.x + a.w > b.x;
      const overlapY = a.y < b.y + b.h && a.y + a.h > b.y;
      assert.equal(
        overlapX && overlapY,
        false,
        `Callout boxes ${i} and ${j} overlap`
      );
    }
  }
});
