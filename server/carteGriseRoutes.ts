import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, Request, RequestHandler, Response } from 'express';
import {
  ALLOW_REGULATORY_OVERRIDE,
  buildSeparatedOrderParties,
  computeManualFieldDiffs,
  evaluateRegionConsistency,
  fieldsFromExtraction,
  isValidCarteGriseTransition,
  replaceCarteGriseFile,
  runCarteGriseExtraction,
} from '../packages/contracts/carteGriseWorkflow.ts';
import {
  ALLOWED_KYC_MIME_TYPES,
  MAX_KYC_BYTES,
  verifyMagicBytes,
} from '../packages/contracts/orderWorkflow.ts';
import type { AdminRole } from '../packages/contracts/types/adminPlatform.ts';
import type {
  CarteGriseDocStatus,
  CarteGriseDossier,
  CarteGriseFields,
  CarteGriseFileRecord,
  CarteGriseSide,
  DocumentAuditEntry,
  RecipientSnapshot,
  RequesterSnapshot,
} from '../packages/contracts/types/carteGrise.ts';

export interface CarteGriseStore {
  dossiers: CarteGriseDossier[];
}

export interface CarteGriseRouteDeps {
  app: Express;
  allowDisk: boolean;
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

interface SessionReq extends Request {
  session?: {
    sub: string;
    email: string;
    displayName: string;
    role: AdminRole;
    exp: number;
  };
}

interface UploadedFilePayload {
  fileName?: string;
  mimeType?: string;
  contentBase64?: string;
}

function buildSeedDossiers(retentionDays: number): CarteGriseDossier[] {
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

export function mountCarteGriseRoutes(deps: CarteGriseRouteDeps): { cgStore: CarteGriseStore } {
  const {
    app,
    allowDisk,
    allowRegulatoryOverride = ALLOW_REGULATORY_OVERRIDE,
    signToken,
    verifyToken,
    isAdminTokenActive,
    resolveVaultPath,
    requireAuth,
    requireRoles,
    getRetentionDays,
    recordAudit,
  } = deps;

  const cgStore: CarteGriseStore = {
    dossiers: buildSeedDossiers(getRetentionDays()),
  };

  function persistPrivateFile(
    dossierId: string,
    side: CarteGriseSide,
    payload: UploadedFilePayload,
    version: number
  ): { ok: true; record: CarteGriseFileRecord } | { ok: false; error: string } {
    const mimeType = String(payload.mimeType ?? '').toLowerCase();
    const originalName = path.basename(String(payload.fileName ?? `carte-grise-${side}`)).slice(0, 120);
    const b64 = String(payload.contentBase64 ?? '').replace(/^data:[^;]+;base64,/, '');

    if (!(ALLOWED_KYC_MIME_TYPES as readonly string[]).includes(mimeType)) {
      return { ok: false, error: `Format non autorisé pour ${side} (JPG, PNG ou PDF uniquement).` };
    }
    const bytes = Buffer.from(b64, 'base64');
    if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
      return { ok: false, error: `Taille invalide pour ${side} (max 10 Mo).` };
    }
    if (!verifyMagicBytes(bytes, mimeType)) {
      return { ok: false, error: `Signature binaire invalide pour ${side} (contenu non conforme au type déclaré).` };
    }

    const ext = mimeType === 'application/pdf' ? 'pdf' : mimeType === 'image/png' ? 'png' : 'jpg';
    const storageKey = `cg-${dossierId.toLowerCase()}-${side}-v${version}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const resolved = resolveVaultPath(storageKey);
    if (!resolved) {
      return { ok: false, error: 'Clé de stockage privée refusée.' };
    }
    if (allowDisk) {
      fs.writeFileSync(resolved, bytes);
    }

    const nowIso = new Date().toISOString();
    const days = getRetentionDays();
    const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');

    return {
      ok: true,
      record: {
        id: `cgf-${crypto.randomBytes(5).toString('hex')}`,
        side,
        originalName,
        mimeType,
        sizeBytes: bytes.length,
        storageKey,
        sha256,
        status: 'UPLOADED',
        version,
        uploadedAt: nowIso,
        replacedByFileId: null,
        retentionExpiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
        purgedAt: null,
      },
    };
  }

  function findDossierFile(dossier: CarteGriseDossier, fileId: string): CarteGriseFileRecord | null {
    if (dossier.rectoFile?.id === fileId) return dossier.rectoFile;
    if (dossier.versoFile?.id === fileId) return dossier.versoFile;
    return dossier.fileHistory.find((f) => f.id === fileId) ?? null;
  }

  async function requireDossierTokenOrAdmin(req: SessionReq, dossierId: string): Promise<boolean> {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const adminPayload = await verifyToken<{ sub: string; role: AdminRole; exp: number }>(authHeader.slice(7));
      if (
        adminPayload &&
        ['admin', 'operator_kyc', 'readonly'].includes(adminPayload.role) &&
        isAdminTokenActive(adminPayload)
      ) {
        return true;
      }
    }
    const dToken = String(req.headers['x-dossier-token'] ?? '');
    if (!dToken) return false;
    const payload = await verifyToken<{ kind: string; dossierId: string; exp: number }>(dToken);
    return Boolean(payload && payload.kind === 'cg_dossier' && payload.dossierId === dossierId);
  }

  // ---- PUBLIC CUSTOMER ENDPOINT: Create private Carte Grise dossier (Step 1) ----
  app.post('/api/carte-grise/dossiers', async (req, res) => {
    const body = req.body ?? {};
    const rectoPayload = body.recto as UploadedFilePayload | undefined;
    const versoPayload = body.verso as UploadedFilePayload | undefined;
    if (!rectoPayload?.contentBase64 || !rectoPayload?.mimeType) {
      res.status(400).json({ error: 'Le recto de la carte grise est obligatoire pour créer un dossier.' });
      return;
    }

    const dossierId = `CG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const rectoSaved = persistPrivateFile(dossierId, 'recto', rectoPayload, 1);
    if (!rectoSaved.ok) {
      res.status(400).json({ error: rectoSaved.error });
      return;
    }

    let versoRecord: CarteGriseFileRecord | null = null;
    if (versoPayload?.contentBase64 && versoPayload?.mimeType) {
      const versoSaved = persistPrivateFile(dossierId, 'verso', versoPayload, 1);
      if (!versoSaved.ok) {
        res.status(400).json({ error: versoSaved.error });
        return;
      }
      versoRecord = versoSaved.record;
    }

    const nowIso = new Date().toISOString();
    const isSpecimen = Boolean(body.useDemoSpecimen);
    const extraction = runCarteGriseExtraction({
      rectoFileName: rectoSaved.record.originalName,
      versoFileName: versoRecord?.originalName ?? null,
      nowIso,
      explicitSpecimenPayload: isSpecimen
        ? {
            registrationNumber: '48120',
            arabicLetter: 'أ',
            prefectureCode: 48,
            make: 'DACIA',
            modelType: 'SANDERO STEPWAY',
            firstRegistrationDate: '2021-05-14',
            vehicleCategory: 'normal_car',
            holderFullName: 'TITULAIRE DÉMO (À VÉRIFIER)',
            holderAddress: 'Oujda (adresse non contraignante)',
            plateFormatHint: 'car-front',
          }
        : undefined,
    });
    const reviewed = fieldsFromExtraction(extraction);
    const regionCheck = evaluateRegionConsistency({
      derivedPrefectureCode: reviewed.prefectureCode,
      selectedRegionId: reviewed.administrativeRegionId ?? 'oriental',
      selectedPrefectureCode: reviewed.prefectureCode,
      allowRegulatoryOverride,
      checkedAt: nowIso,
    });

    const days = getRetentionDays();
    const dossier: CarteGriseDossier = {
      id: dossierId,
      dataOrigin: isSpecimen ? 'MOCK_PILOT_DATA' : 'LIVE',
      status: 'REVIEW_REQUIRED',
      rectoFile: { ...rectoSaved.record, status: 'REVIEW_REQUIRED' },
      versoFile: versoRecord ? { ...versoRecord, status: 'REVIEW_REQUIRED' } : null,
      fileHistory: [],
      ocrExtraction: extraction,
      reviewedFields: reviewed,
      manuallyCorrectedFields: [],
      regionCheck,
      vehicleHolder: {
        fullName: reviewed.holderFullName,
        address: reviewed.holderAddress,
        source: 'carte_grise',
      },
      requester: {
        isDifferentFromHolder: false,
        fullName: '',
        phone: '',
        email: '',
        relationship: 'titulaire',
      },
      recipient: null,
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
      retentionDays: days,
      retentionExpiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
      orderId: null,
      orderPriceSnapshotHash: null,
      auditTrail: [
        {
          id: `aud-${crypto.randomBytes(4).toString('hex')}`,
          timestamp: nowIso,
          actor: 'Client BLAKTY',
          role: 'customer',
          action: 'Import & analyse carte grise',
          fromStatus: 'UPLOADED',
          toStatus: 'REVIEW_REQUIRED',
          diffSummary: `Stockage privé (${versoRecord ? 'recto + verso' : 'recto seul'}). Statut extraction : ${extraction.status}.`,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    cgStore.dossiers.unshift(dossier);
    const dossierToken = await signToken({
      kind: 'cg_dossier',
      dossierId: dossier.id,
      exp: Date.now() + 2 * 3600 * 1000,
    });

    recordAudit({
      actor: 'Parcours Client',
      role: 'customer',
      category: 'kyc',
      action: 'Création dossier carte grise privé',
      target: dossier.id,
      details: `${rectoSaved.record.originalName}${versoRecord ? ` + ${versoRecord.originalName}` : ''} (hors racine publique).`,
      severity: 'info',
    });

    res.status(201).json({ dossier, dossierToken });
  });

  // ---- Replace recto or verso file (preserves previous version as REPLACED) ----
  app.post('/api/carte-grise/dossiers/:id/replace', async (req: SessionReq, res) => {
    const idx = cgStore.dossiers.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Dossier carte grise introuvable.' });
      return;
    }
    if (!(await requireDossierTokenOrAdmin(req, req.params.id))) {
      res.status(403).json({ error: 'Accès privé refusé : jeton dossier invalide.' });
      return;
    }
    const current = cgStore.dossiers[idx];
    if (current.status === 'VERIFIED') {
      recordAudit({
        actor: req.session?.displayName ?? 'Porteur dossierToken',
        role: req.session?.role ?? 'customer',
        category: 'kyc',
        action: 'Tentative /replace refusée (dossier VERIFIED)',
        target: current.id,
        details: 'Dossier verrouillé après validation VERIFIED (immuabilité AUD-13).',
        severity: 'warning',
      });
      res.status(409).json({ error: 'Dossier déjà VERIFIED : remplacement interdit.' });
      return;
    }
    const side: CarteGriseSide = req.body?.side === 'verso' ? 'verso' : 'recto';
    const filePayload = req.body?.file as UploadedFilePayload | undefined;
    if (!filePayload?.contentBase64 || !filePayload?.mimeType) {
      res.status(400).json({ error: 'Fichier de remplacement manquant.' });
      return;
    }

    const prevVersion = (side === 'recto' ? current.rectoFile?.version : current.versoFile?.version) ?? 0;
    const saved = persistPrivateFile(current.id, side, filePayload, prevVersion + 1);
    if (!saved.ok) {
      res.status(400).json({ error: saved.error });
      return;
    }

    const updated = replaceCarteGriseFile(
      current,
      side,
      saved.record,
      req.session?.displayName ?? 'Client BLAKTY',
      req.session?.role ?? 'customer'
    );
    cgStore.dossiers[idx] = updated;

    recordAudit({
      actor: req.session?.displayName ?? 'Client BLAKTY',
      role: req.session?.role ?? 'customer',
      category: 'kyc',
      action: `Remplacement ${side} (REPLACED)`,
      target: current.id,
      details: `Nouvelle version v${prevVersion + 1} stockée ; ancienne version archivée REPLACED.`,
      severity: 'info',
    });

    res.json({ dossier: updated });
  });

  // ---- Save reviewed fields, region check & separated holder/requester/recipient ----
  app.patch('/api/carte-grise/dossiers/:id/review', async (req: SessionReq, res) => {
    const idx = cgStore.dossiers.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Dossier carte grise introuvable.' });
      return;
    }
    if (!(await requireDossierTokenOrAdmin(req, req.params.id))) {
      res.status(403).json({ error: 'Accès privé refusé : jeton dossier invalide.' });
      return;
    }

    const current = cgStore.dossiers[idx];
    if (current.status === 'VERIFIED') {
      recordAudit({
        actor: req.session?.displayName ?? 'Porteur dossierToken',
        role: req.session?.role ?? 'customer',
        category: 'kyc',
        action: 'Tentative /review refusée (dossier VERIFIED)',
        target: current.id,
        details: 'Dossier verrouillé après validation VERIFIED (immuabilité AUD-13).',
        severity: 'warning',
      });
      res.status(409).json({ error: 'Dossier déjà VERIFIED : modification des champs interdite.' });
      return;
    }
    const body = req.body ?? {};
    if (typeof body.orderId === 'string' && body.orderId !== current.orderId) {
      recordAudit({
        actor: req.session?.displayName ?? 'Porteur dossierToken',
        role: req.session?.role ?? 'customer',
        category: 'kyc',
        action: 'Tentative de modification orderId ignorée',
        target: current.id,
        details: 'orderId est assigné exclusivement côté serveur (AUD-13).',
        severity: 'warning',
      });
    }
    const reviewedFields: CarteGriseFields = {
      ...current.reviewedFields,
      ...(body.reviewedFields ?? {}),
    };

    const selectedRegionId = String(body.selectedRegionId ?? current.regionCheck.selectedRegionId);
    const selectedPrefectureCode =
      body.selectedPrefectureCode === null || body.selectedPrefectureCode === undefined
        ? current.regionCheck.selectedPrefectureCode
        : Number(body.selectedPrefectureCode);

    const regionCheck = evaluateRegionConsistency({
      derivedPrefectureCode: reviewedFields.prefectureCode,
      selectedRegionId,
      selectedPrefectureCode,
      allowRegulatoryOverride,
      overrideReason: typeof body.overrideReason === 'string' ? body.overrideReason : null,
    });

    if (body.enforceRegionCheck && regionCheck.blocked) {
      res.status(422).json({
        error: regionCheck.messageFr,
        regionCheck,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const diffs = computeManualFieldDiffs(
      current.ocrExtraction,
      reviewedFields,
      req.session ? 'operator' : 'customer',
      nowIso
    );

    const requesterInput: RequesterSnapshot = {
      isDifferentFromHolder: Boolean(body.requester?.isDifferentFromHolder),
      fullName: String(body.requester?.fullName ?? current.requester.fullName),
      phone: String(body.requester?.phone ?? current.requester.phone),
      email: String(body.requester?.email ?? current.requester.email),
      relationship: String(body.requester?.relationship ?? current.requester.relationship),
    };
    const recipientInput: RecipientSnapshot | null = body.recipient
      ? {
          isDifferentFromRequester: Boolean(body.recipient.isDifferentFromRequester),
          fullName: String(body.recipient.fullName ?? ''),
          phone: String(body.recipient.phone ?? ''),
          city: String(body.recipient.city ?? ''),
          address: String(body.recipient.address ?? ''),
        }
      : current.recipient;

    const parties = buildSeparatedOrderParties({
      reviewedFields,
      requesterInput,
      recipientInput,
    });

    const auditEntry: DocumentAuditEntry = {
      id: `aud-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: nowIso,
      actor: req.session?.displayName ?? 'Client BLAKTY',
      role: req.session?.role ?? 'customer',
      action: 'Mise à jour revue véhicule / région / parties',
      fromStatus: current.status,
      toStatus: current.status,
      diffSummary:
        diffs.length > 0
          ? `${diffs.length} champ(s) modifié(s) : ${diffs.map((d) => d.labelFr).join(', ')}`
          : `Contrôle région : ${regionCheck.status}`,
      fieldDiffs: diffs.length > 0 ? diffs : undefined,
    };

    const updated: CarteGriseDossier = {
      ...current,
      reviewedFields,
      manuallyCorrectedFields: diffs,
      regionCheck,
      ...parties,
      orderId: current.orderId,
      auditTrail: [auditEntry, ...current.auditTrail],
      updatedAt: nowIso,
    };

    cgStore.dossiers[idx] = updated;
    res.json({ dossier: updated });
  });

  // ---- Private read of single dossier (requires dossierToken or Admin/Operator JWT) ----
  app.get('/api/carte-grise/dossiers/:id', async (req: SessionReq, res) => {
    const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
    if (!dossier) {
      res.status(404).json({ error: 'Dossier introuvable.' });
      return;
    }
    if (!(await requireDossierTokenOrAdmin(req, req.params.id))) {
      res.status(403).json({ error: 'Accès privé refusé : authentification requise.' });
      return;
    }
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ dossier });
  });

  // ---- ADMIN: List vehicle document dossiers ----
  app.get(
    '/api/admin/vehicle-documents',
    requireAuth,
    requireRoles(['admin', 'operator_kyc', 'readonly']),
    (req, res) => {
      const status = String(req.query.status ?? 'ALL');
      const q = String(req.query.q ?? '').trim().toLowerCase();
      const filtered = cgStore.dossiers.filter((d) => {
        if (status !== 'ALL' && d.status !== status) return false;
        if (!q) return true;
        return (
          `${d.id} ${d.orderId ?? ''} ${d.reviewedFields.registrationNumber ?? ''} ${d.vehicleHolder.fullName ?? ''} ${d.requester.fullName ?? ''}`
            .toLowerCase()
            .includes(q)
        );
      });
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({
        dossiers: filtered,
        allowRegulatoryOverride,
      });
    }
  );

  // ---- ADMIN: Issue short-lived signed URL (120s TTL) for recto / verso / replaced file ----
  app.post(
    '/api/admin/vehicle-documents/:id/signed-url',
    requireAuth,
    requireRoles(['admin', 'operator_kyc']),
    async (req: SessionReq, res) => {
      const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
      if (!dossier) {
        res.status(404).json({ error: 'Dossier introuvable.' });
        return;
      }
      const fileId = String(req.body?.fileId ?? '');
      const file = fileId ? findDossierFile(dossier, fileId) : dossier.rectoFile;
      if (!file || file.purgedAt) {
        res.status(404).json({ error: 'Fichier introuvable ou purgé.' });
        return;
      }
      const ttlSeconds = 120;
      const expiresAt = Date.now() + ttlSeconds * 1000;
      const token = await signToken({
        kind: 'carte_grise_file',
        orderId: dossier.id,
        docId: file.id,
        storageKey: file.storageKey,
        exp: expiresAt,
      });

      recordAudit({
        actor: req.session!.displayName,
        role: req.session!.role,
        category: 'kyc',
        action: 'URL signée temporaire document véhicule',
        target: dossier.id,
        details: `Accès privé émis pour ${file.side} v${file.version} (${file.originalName}, TTL ${ttlSeconds}s).`,
        severity: 'info',
      });

      res.json({
        url: `/api/kyc/signed/${encodeURIComponent(token)}`,
        fileId: file.id,
        originalName: file.originalName,
        mimeType: file.mimeType,
        side: file.side,
        status: file.status,
        ttlSeconds,
        expiresAt: new Date(expiresAt).toISOString(),
      });
    }
  );

  // ---- ADMIN: Transition document status with mandatory rejection reason & audit diff ----
  app.post(
    '/api/admin/vehicle-documents/:id/transition',
    requireAuth,
    requireRoles(['admin', 'operator_kyc']),
    (req: SessionReq, res) => {
      const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
      if (!dossier) {
        res.status(404).json({ error: 'Dossier introuvable.' });
        return;
      }
      const nextStatus = String(req.body?.status ?? '') as CarteGriseDocStatus;
      const reason = String(req.body?.reason ?? '').trim();
      const validStatuses: CarteGriseDocStatus[] = [
        'UPLOADED',
        'PROCESSING',
        'REVIEW_REQUIRED',
        'VERIFIED',
        'REJECTED',
        'REPLACED',
      ];
      if (!validStatuses.includes(nextStatus)) {
        res.status(400).json({ error: 'Statut documentaire invalide.' });
        return;
      }
      if (!isValidCarteGriseTransition(dossier.status, nextStatus)) {
        res.status(400).json({ error: `Transition non autorisée : ${dossier.status} → ${nextStatus}.` });
        return;
      }
      if (nextStatus === 'REJECTED' && reason.length < 4) {
        res.status(400).json({ error: 'Motif de rejet obligatoire (minimum 4 caractères).' });
        return;
      }

      const nowIso = new Date().toISOString();
      const prevStatus = dossier.status;
      dossier.status = nextStatus;
      dossier.reviewedBy = req.session!.displayName;
      dossier.reviewedAt = nowIso;
      dossier.rejectionReason = nextStatus === 'REJECTED' ? reason : null;
      if (dossier.rectoFile) dossier.rectoFile.status = nextStatus;
      if (dossier.versoFile) dossier.versoFile.status = nextStatus;
      dossier.updatedAt = nowIso;

      dossier.auditTrail.unshift({
        id: `aud-${crypto.randomBytes(4).toString('hex')}`,
        timestamp: nowIso,
        actor: req.session!.displayName,
        role: req.session!.role,
        action: `Transition ${prevStatus} → ${nextStatus}`,
        fromStatus: prevStatus,
        toStatus: nextStatus,
        diffSummary: reason || 'Décision opérateur enregistrée.',
      });

      recordAudit({
        actor: req.session!.displayName,
        role: req.session!.role,
        category: 'kyc',
        action: `Document véhicule → ${nextStatus}`,
        target: dossier.id,
        details: reason || `Statut changé de ${prevStatus} à ${nextStatus}.`,
        severity: nextStatus === 'VERIFIED' ? 'success' : nextStatus === 'REJECTED' ? 'danger' : 'info',
      });

      res.json({ dossier });
    }
  );

  // ---- ADMIN: Retention / Deletion policy purge hook ----
  app.post(
    '/api/admin/vehicle-documents/:id/purge',
    requireAuth,
    requireRoles(['admin']),
    (req: SessionReq, res) => {
      const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
      if (!dossier) {
        res.status(404).json({ error: 'Dossier introuvable.' });
        return;
      }
      const nowIso = new Date().toISOString();
      const allFiles = [dossier.rectoFile, dossier.versoFile, ...dossier.fileHistory].filter(
        (f): f is CarteGriseFileRecord => Boolean(f)
      );
      for (const f of allFiles) {
        const resolved = resolveVaultPath(f.storageKey);
        if (allowDisk && resolved && fs.existsSync(resolved)) {
          fs.unlinkSync(resolved);
        }
        f.purgedAt = nowIso;
      }
      dossier.auditTrail.unshift({
        id: `aud-${crypto.randomBytes(4).toString('hex')}`,
        timestamp: nowIso,
        actor: req.session!.displayName,
        role: req.session!.role,
        action: 'Purge privée Loi 09-08',
        fromStatus: dossier.status,
        toStatus: dossier.status,
        diffSummary: `${allFiles.length} fichier(s) purgé(s) conformément à la politique de rétention (${dossier.retentionDays} j).`,
      });
      dossier.updatedAt = nowIso;
      recordAudit({
        actor: req.session!.displayName,
        role: req.session!.role,
        category: 'kyc',
        action: 'Purge dossier carte grise (Loi 09-08)',
        target: dossier.id,
        details: `${allFiles.length} fichier(s) supprimé(s) du coffre privé.`,
        severity: 'warning',
      });
      res.json({ dossier, purgedCount: allFiles.length });
    }
  );

  return { cgStore };
}
