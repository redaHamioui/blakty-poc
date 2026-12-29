import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateVehicleEligibility } from '../src/lib/eligibilityEngine.ts';
import { attemptLocalVehicleDocumentExtraction } from '../src/lib/vehicleDocumentParser.ts';
import type { VehicleEligibilityInput } from '../src/types/order.ts';

function baseInput(overrides: Partial<VehicleEligibilityInput> = {}): VehicleEligibilityInput {
  return {
    vehicleCategory: 'normal_car',
    registrationSituation: 'existing_morocco',
    administrativeOperation: 'none',
    currentPlateFormat: '',
    intendedUse: '',
    ...overrides,
  };
}

test('New domestic registration and imported vehicles require unified model', () => {
  const newCar = evaluateVehicleEligibility(
    baseInput({ registrationSituation: 'new_morocco' }),
    new Date('2026-12-28T12:00:00Z')
  );
  assert.equal(newCar.status, 'required');
  assert.equal(newCar.ruleId, 'RULE-64026-NEW-MA');
  assert.equal(newCar.requiresHumanReview, false);

  const imported = evaluateVehicleEligibility(
    baseInput({ registrationSituation: 'imported', countryOfRegistration: 'France' }),
    new Date('2026-12-28T12:00:00Z')
  );
  assert.equal(imported.status, 'required');
  assert.equal(imported.ruleId, 'RULE-64026-IMPORTED');
});

test('Existing domestic old-format plate stays valid until ownership transfer', () => {
  const domestic = evaluateVehicleEligibility(
    baseInput({
      currentPlateFormat: 'old_domestic_arabic',
      intendedUse: 'national_only',
    }),
    new Date('2026-12-28T12:00:00Z')
  );
  assert.equal(domestic.status, 'not_required');
  assert.equal(domestic.requiresHumanReview, false);
  assert.ok(domestic.reasonFr.includes('transfert de propriété'));

  // Even without explicitly picking national_only, domestic Arabic format is not pushed to replace
  const domesticNoUse = evaluateVehicleEligibility(
    baseInput({ currentPlateFormat: 'old_domestic_arabic' }),
    new Date('2027-01-15T12:00:00Z')
  );
  assert.equal(domesticNoUse.status, 'not_required');
});

test('International-circulation old-format plate evaluates 2026-12-31 boundary dynamically', () => {
  const onDeadline = evaluateVehicleEligibility(
    baseInput({
      currentPlateFormat: 'old_international_separate_ma',
      intendedUse: 'international',
    }),
    new Date('2026-12-31T23:59:59Z')
  );
  assert.equal(onDeadline.status, 'required');
  assert.equal(onDeadline.deadlineDate, '2026-12-31');
  assert.equal(onDeadline.deadlinePassed, false);

  const afterDeadline = evaluateVehicleEligibility(
    baseInput({
      currentPlateFormat: 'old_international_separate_ma',
      intendedUse: 'international',
    }),
    new Date('2027-01-01T00:00:01Z')
  );
  assert.equal(afterDeadline.status, 'required');
  assert.equal(afterDeadline.deadlineDate, '2026-12-31');
  assert.equal(afterDeadline.deadlinePassed, true);

  // Old international format used strictly nationally is NOT forced to replace immediately
  const nationalOnly = evaluateVehicleEligibility(
    baseInput({
      currentPlateFormat: 'old_international_separate_ma',
      intendedUse: 'national_only',
    }),
    new Date('2027-01-02T12:00:00Z')
  );
  assert.equal(nationalOnly.status, 'not_required');
});

test('Already unified plate returns not_required', () => {
  const res = evaluateVehicleEligibility(
    baseInput({ currentPlateFormat: 'new_unified_integrated_ma' }),
    new Date('2026-12-28T12:00:00Z')
  );
  assert.equal(res.status, 'not_required');
});

test('Ownership transfer requires unified model; damaged plate stays distinct; lost/duplicate trigger manual_review', () => {
  const transfer = evaluateVehicleEligibility(
    baseInput({ administrativeOperation: 'ownership_transfer' }),
    new Date('2026-12-28T12:00:00Z')
  );
  assert.equal(transfer.status, 'required');

  const damaged = evaluateVehicleEligibility(
    baseInput({ administrativeOperation: 'damaged_illegible' }),
    new Date('2026-12-28T12:00:00Z')
  );
  assert.equal(damaged.status, 'optional_replacement');
  assert.equal(damaged.requiresHumanReview, true);

  const lost = evaluateVehicleEligibility(
    baseInput({ administrativeOperation: 'lost_stolen' }),
    new Date('2026-12-28T12:00:00Z')
  );
  assert.equal(lost.status, 'manual_review');

  const dup = evaluateVehicleEligibility(
    baseInput({ administrativeOperation: 'duplicate_card' }),
    new Date('2026-12-28T12:00:00Z')
  );
  assert.equal(dup.status, 'manual_review');
});

test('Missing information asks only the exact missing field', () => {
  const noCategory = evaluateVehicleEligibility({
    vehicleCategory: '',
    registrationSituation: '',
    administrativeOperation: '',
    currentPlateFormat: '',
    intendedUse: '',
  });
  assert.equal(noCategory.status, 'insufficient_information');
  assert.deepEqual(noCategory.missingFields, ['vehicleCategory']);

  const noFormat = evaluateVehicleEligibility(baseInput({ currentPlateFormat: '' }));
  assert.equal(noFormat.status, 'insufficient_information');
  assert.deepEqual(noFormat.missingFields, ['currentPlateFormat']);

  const noUse = evaluateVehicleEligibility(
    baseInput({ currentPlateFormat: 'old_international_separate_ma', intendedUse: '' })
  );
  assert.equal(noUse.status, 'insufficient_information');
  assert.deepEqual(noUse.missingFields, ['intendedUse']);
});

test('Mopeds, trailers, and special categories handle unverified annexes honestly', () => {
  const existingMoped = evaluateVehicleEligibility(
    {
      vehicleCategory: 'moped_light_2_3',
      registrationSituation: 'existing_morocco',
      administrativeOperation: 'none',
      currentPlateFormat: '',
      intendedUse: '',
    },
    new Date('2026-12-30T12:00:00Z')
  );
  assert.equal(existingMoped.status, 'not_required');

  const newMoped2027 = evaluateVehicleEligibility(
    {
      vehicleCategory: 'moped_light_2_3',
      registrationSituation: 'new_morocco',
      administrativeOperation: 'none',
      currentPlateFormat: '',
      intendedUse: '',
    },
    new Date('2027-01-02T12:00:00Z')
  );
  assert.equal(newMoped2027.status, 'manual_review');
  assert.equal(newMoped2027.deadlinePassed, true);

  const trailer = evaluateVehicleEligibility({
    vehicleCategory: 'trailer_over_750',
    registrationSituation: 'existing_morocco',
    administrativeOperation: 'none',
    currentPlateFormat: '',
    intendedUse: '',
  });
  assert.equal(trailer.status, 'manual_review');
  assert.equal(trailer.verificationStatus, 'unverified_annex_required');

  const special = evaluateVehicleEligibility({
    vehicleCategory: 'special_other',
    registrationSituation: '',
    administrativeOperation: '',
    currentPlateFormat: '',
    intendedUse: '',
  });
  assert.equal(special.status, 'manual_review');
});

test('Local document parser never falsely claims OCR is active and gracefully falls back', () => {
  const specimen = attemptLocalVehicleDocumentExtraction('carte-grise-48120-48.pdf');
  assert.equal(specimen.ocrAvailable, false);
  assert.equal(specimen.status, 'extracted_partial');
  assert.equal(specimen.fields.registrationNumber?.value, '48120');
  assert.equal(specimen.fields.prefectureCode?.value, '48');

  const generic = attemptLocalVehicleDocumentExtraction('photo_scan.jpg');
  assert.equal(generic.ocrAvailable, false);
  assert.equal(generic.status, 'unavailable_manual_required');
  assert.equal(Object.keys(generic.fields).length, 0);
});
