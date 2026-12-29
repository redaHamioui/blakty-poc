/**
 * Carte Grise dossier seeding, file validation, and private vault storage helpers.
 */
import crypto from 'node:crypto';
import path from 'node:path';
import type { Express, RequestHandler } from 'express';
import type { PersistenceRepositories } from '../persistence/index.ts';
import {
  ALLOW_REGULATORY_OVERRIDE,
  computeManualFieldDiffs,
  evaluateRegionConsistency,
  fieldsFromExtraction,
  runCarteGriseExtraction,
} from '../../packages/contracts/carteGriseWorkflow.ts';
import {
  ALLOWED_KYC_MIME_TYPES,
  MAX_KYC_BYTES,
  verifyMagicBytes,
} from '../../packages/contracts/orderWorkflow.ts';
import type { AdminRole } from '../../packages/contracts/types/adminPlatform.ts';
import type {
  CarteGriseDossier,
  CarteGriseFields,
  CarteGriseFileRecord,
  CarteGriseSide,
} from '../../packages/contracts/types/carteGrise.ts';

export interface CarteGriseStore {
  dossiers: CarteGriseDossier[];
}

export interface CarteGriseRouteDeps {
  app: Express;
  allowDisk: boolean;
  repos: PersistenceRepositories;
  allowRegulatoryOverride?: boolean;
  signToken: (payload: object) => Promise<string>;
  verifyToken: <T extends object>(token: string) => Promise<T | null>;
  isAdminTokenActive: (payload: { sub: string; role?: string }) => boolean;
  resolveVaultPath: (storageKey: string) => string | null;
  requireAuth: RequestHandler;
  requireRoles: (roles: AdminRole[]) => RequestHandler;
  getRetentionDays: () => number;
  recordAudit: (entry: {
    actor: string;
    role: AdminRole | 'customer' | 'system';
    category: 'pricing' | 'orders' | 'kyc' | 'settings' | 'rbac' | 'auth' | 'export';
    action: string;
    target: string;
    details: string;
    severity: 'info' | 'success' | 'warning' | 'danger';
  }) => void;
}

export interface UploadedFilePayload {
  fileName?: string;
  mimeType?: string;
  contentBase64?: string;
}

export function buildSeedDossiers(retentionDays: number): CarteGriseDossier[] {
  const nowIso = '2026-12-28T09:15:00.000Z';
  const retentionExp = new Date(Date.now() + retentionDays * 86_400_000).toISOString();

  // Seed 1: REVIEW_REQUIRED with OCR vs manual edits AND separated titulaire / demandeur / destinataire
  const ext1 = runCarteGriseExtraction({
    rectoFileName: 'specimen-oujda-recto.png',
    versoFileName: 'specimen-oujda-verso.png',
    nowIso,
    explicitSpecimenPayload: {
      registrationNumber: '48120',
      arabicLetter: 'أ',
      prefectureCode: 48,
      make: 'DACIA',
      modelType: 'SANDERO STEPWAY',
      vin: 'UU1B5220X0000000?', // intentionally low confidence / OCR '?' typo
      firstRegistrationDate: '2021-05-14',
      vehicleCategory: 'normal_car',
      holderFullName: 'MOHAMED EL AMRANI',
      holderAddress: 'Quartier Lazaret, Oujda (adresse non contraignante)',
      plateFormatHint: 'car-front',
    },
    engineLabel: 'SPECIMEN_DEMO_EXTRACTOR',
  });
  const reviewed1: CarteGriseFields = {
    ...fieldsFromExtraction(ext1),
    vin: 'UU1B5220X00000009', // corrected by customer/operator
  };
  const diffs1 = computeManualFieldDiffs(ext1, reviewed1, 'customer', nowIso);
  const regionCheck1 = evaluateRegionConsistency({
    derivedPrefectureCode: 48,
    selectedRegionId: 'oriental',
    selectedPrefectureCode: 48,
    allowRegulatoryOverride: ALLOW_REGULATORY_OVERRIDE,
    checkedAt: nowIso,
  });

  // Seed 2: VERIFIED with a historical REPLACED v1 file
  const ext2 = runCarteGriseExtraction({
    rectoFileName: 'specimen-berkane-v2.png',
    nowIso: '2026-12-27T14:00:00.000Z',
    explicitSpecimenPayload: {
      registrationNumber: '12540',
      arabicLetter: 'ب',
      prefectureCode: 53,
      make: 'RENAULT',
      modelType: 'CLIO 5',
      firstRegistrationDate: '2023-02-10',
      vehicleCategory: 'normal_car',
      holderFullName: 'FATIMA ZAHRA BERRADA',
      plateFormatHint: 'car-front',
    },
    engineLabel: 'SPECIMEN_DEMO_EXTRACTOR',
  });
  const reviewed2 = fieldsFromExtraction(ext2);
  const regionCheck2 = evaluateRegionConsistency({
    derivedPrefectureCode: 53,
    selectedRegionId: 'oriental',
    selectedPrefectureCode: 53,
    allowRegulatoryOverride: ALLOW_REGULATORY_OVERRIDE,
    checkedAt: '2026-12-27T14:05:00.000Z',
  });

  return [
    {
      id: 'CG-PILOT-001',
      dataOrigin: 'MOCK_PILOT_DATA',
      status: 'REVIEW_REQUIRED',
      rectoFile: {
        id: 'cgf-pilot-001-r',
        side: 'recto',
        originalName: 'specimen-oujda-recto.png',
        mimeType: 'image/png',
        sizeBytes: 184_320,
        storageKey: 'cg-pilot-001-recto.png',
        sha256: 'demo-sha256-recto-001',
        status: 'REVIEW_REQUIRED',
        version: 1,
        uploadedAt: nowIso,
        replacedByFileId: null,
        retentionExpiresAt: retentionExp,
        purgedAt: null,
      },
      versoFile: {
        id: 'cgf-pilot-001-v',
        side: 'verso',
        originalName: 'specimen-oujda-verso.png',
        mimeType: 'image/png',
        sizeBytes: 162_100,
        storageKey: 'cg-pilot-001-verso.png',
        sha256: 'demo-sha256-verso-001',
        status: 'REVIEW_REQUIRED',
        version: 1,
        uploadedAt: nowIso,
        replacedByFileId: null,
        retentionExpiresAt: retentionExp,
        purgedAt: null,
      },
      fileHistory: [],
      ocrExtraction: ext1,
      reviewedFields: reviewed1,
      manuallyCorrectedFields: diffs1,
      regionCheck: regionCheck1,
      vehicleHolder: {
        fullName: 'MOHAMED EL AMRANI',
        address: 'Quartier Lazaret, Oujda (adresse non contraignante)',
        source: 'carte_grise',
      },
      requester: {
        isDifferentFromHolder: true,
        fullName: 'Youssef El Amrani (Mandataire familial)',
        phone: '+212 6 00 00 11 22',
        email: 'youssef.pilot@example.test',
        relationship: 'Fils / Mandataire familial',
      },
      recipient: {
        isDifferentFromRequester: true,
        fullName: 'Garage Al-Qods Réception',
        phone: '+212 5 36 00 00 99',
        city: 'Oujda',
        address: 'Bd Allal El Fassi, Oujda (exemple démo)',
      },
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
      retentionDays,
      retentionExpiresAt: retentionExp,
      orderId: 'BK-2026-DEMO1',
      orderPriceSnapshotHash: 'snap-demo-001',
      auditTrail: [
        {
          id: 'aud-cg-001-b',
          timestamp: nowIso,
          actor: 'Youssef El Amrani',
          role: 'customer',
          action: 'Correction manuelle avant soumission',
          fromStatus: 'REVIEW_REQUIRED',
          toStatus: 'REVIEW_REQUIRED',
          diffSummary: '1 champ corrigé : N° de châssis (VIN)',
          fieldDiffs: diffs1,
        },
        {
          id: 'aud-cg-001-a',
          timestamp: nowIso,
          actor: 'Système BLAKTY',
          role: 'system',
          action: 'Import carte grise (recto + verso)',
          fromStatus: 'UPLOADED',
          toStatus: 'REVIEW_REQUIRED',
          diffSummary: 'Dossier MOCK_PILOT_DATA créé hors racine publique.',
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'CG-PILOT-002',
      dataOrigin: 'MOCK_PILOT_DATA',
      status: 'VERIFIED',
      rectoFile: {
        id: 'cgf-pilot-002-r2',
        side: 'recto',
        originalName: 'specimen-berkane-v2.png',
        mimeType: 'image/png',
        sizeBytes: 210_400,
        storageKey: 'cg-pilot-002-recto-v2.png',
        sha256: 'demo-sha256-recto-002-v2',
        status: 'VERIFIED',
        version: 2,
        uploadedAt: '2026-12-27T14:02:00.000Z',
        replacedByFileId: null,
        retentionExpiresAt: retentionExp,
        purgedAt: null,
      },
      versoFile: null,
      fileHistory: [
        {
          id: 'cgf-pilot-002-r1',
          side: 'recto',
          originalName: 'specimen-berkane-v1-flou.png',
          mimeType: 'image/png',
          sizeBytes: 145_000,
          storageKey: 'cg-pilot-002-recto-v1.png',
          sha256: 'demo-sha256-recto-002-v1',
          status: 'REPLACED',
          version: 1,
          uploadedAt: '2026-12-27T13:55:00.000Z',
          replacedByFileId: 'cgf-pilot-002-r2',
          retentionExpiresAt: retentionExp,
          purgedAt: null,
        },
      ],
      ocrExtraction: ext2,
      reviewedFields: reviewed2,
      manuallyCorrectedFields: [],
      regionCheck: regionCheck2,
      vehicleHolder: {
        fullName: 'FATIMA ZAHRA BERRADA',
        address: null,
        source: 'carte_grise',
      },
      requester: {
        isDifferentFromHolder: false,
        fullName: 'FATIMA ZAHRA BERRADA',
        phone: '+212 6 00 00 33 44',
        email: 'berrada.pilot@example.test',
        relationship: 'titulaire',
      },
      recipient: null,
      rejectionReason: null,
      reviewedBy: 'Opérateur KYC',
      reviewedAt: '2026-12-27T14:20:00.000Z',
      retentionDays,
      retentionExpiresAt: retentionExp,
      orderId: 'BK-2026-DEMO2',
      orderPriceSnapshotHash: 'snap-demo-002',
      auditTrail: [
        {
          id: 'aud-cg-002-b',
          timestamp: '2026-12-27T14:20:00.000Z',
          actor: 'Opérateur KYC',
          role: 'operator_kyc',
          action: 'Validation documentaire',
          fromStatus: 'REVIEW_REQUIRED',
          toStatus: 'VERIFIED',
          diffSummary: 'Document lisible, correspondance code 53 (Berkane) confirmée.',
        },
        {
          id: 'aud-cg-002-a',
          timestamp: '2026-12-27T14:02:00.000Z',
          actor: 'FATIMA ZAHRA BERRADA',
          role: 'customer',
          action: 'Remplacement recto (v1 → v2)',
          fromStatus: 'REVIEW_REQUIRED',
          toStatus: 'REVIEW_REQUIRED',
          diffSummary: 'specimen-berkane-v1-flou.png marqué REPLACED → specimen-berkane-v2.png',
        },
      ],
      createdAt: '2026-12-27T13:55:00.000Z',
      updatedAt: '2026-12-27T14:20:00.000Z',
    },
  ];
}


export async function persistPrivateFile(
  dossierId: string,
  side: CarteGriseSide,
  payload: UploadedFilePayload,
  version: number,
  deps: Pick<CarteGriseRouteDeps, "allowDisk" | "resolveVaultPath" | "getRetentionDays" | "repos">
): Promise<{ ok: true; record: CarteGriseFileRecord } | { ok: false; error: string }> {
  const mimeType = String(payload.mimeType ?? "").toLowerCase();
  const originalName = path.basename(String(payload.fileName ?? `carte-grise-${side}`)).slice(0, 120);
  const b64 = String(payload.contentBase64 ?? "").replace(/^data:[^;]+;base64,/, "");

  if (!(ALLOWED_KYC_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return { ok: false, error: `Format non autorisé pour ${side} (JPG, PNG ou PDF uniquement).` };
  }
  const bytes = Buffer.from(b64, "base64");
  if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
    return { ok: false, error: `Taille invalide pour ${side} (max 10 Mo).` };
  }
  if (!verifyMagicBytes(bytes, mimeType)) {
    return { ok: false, error: `Signature binaire invalide pour ${side} (contenu non conforme au type déclaré).` };
  }

  const ext = mimeType === "application/pdf" ? "pdf" : mimeType === "image/png" ? "png" : "jpg";
  const storageKey = `cg-${dossierId.toLowerCase()}-${side}-v${version}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const resolved = deps.resolveVaultPath(storageKey);
  if (!resolved) {
    return { ok: false, error: "Clé de stockage privée refusée." };
  }
  if (deps.allowDisk) {
    await deps.repos.vault.writeFile(resolved, bytes);
  }

  const nowIso = new Date().toISOString();
  const days = deps.getRetentionDays();
  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");

  return {
    ok: true,
    record: {
      id: `cgf-${crypto.randomBytes(5).toString("hex")}`,
      side,
      originalName,
      mimeType,
      sizeBytes: bytes.length,
      storageKey,
      sha256,
      status: "UPLOADED",
      version,
      uploadedAt: nowIso,
      replacedByFileId: null,
      retentionExpiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
      purgedAt: null,
    },
  };
}

export function findDossierFile(dossier: CarteGriseDossier, fileId: string): CarteGriseFileRecord | null {
  if (dossier.rectoFile?.id === fileId) return dossier.rectoFile;
  if (dossier.versoFile?.id === fileId) return dossier.versoFile;
  return dossier.fileHistory.find((f) => f.id === fileId) ?? null;
}
