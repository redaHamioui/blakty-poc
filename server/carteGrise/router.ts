/**
 * Carte Grise HTTP router mounting customer dossier and admin verification endpoints.
 */
import crypto from "node:crypto";
import {
  ALLOW_REGULATORY_OVERRIDE,
  buildSeparatedOrderParties,
  computeManualFieldDiffs,
  evaluateRegionConsistency,
  fieldsFromExtraction,
  isValidCarteGriseTransition,
  replaceCarteGriseFile,
  runCarteGriseExtraction,
} from "../../packages/contracts/carteGriseWorkflow.ts";
import type {
  CarteGriseDocStatus,
  CarteGriseDossier,
  CarteGriseFields,
  CarteGriseFileRecord,
  CarteGriseSide,
  DocumentAuditEntry,
  RecipientSnapshot,
  RequesterSnapshot,
} from "../../packages/contracts/types/carteGrise.ts";
import { requireDossierTokenOrAdmin, type CarteGriseSessionReq } from "./middleware.ts";
import {
  buildSeedDossiers,
  findDossierFile,
  persistPrivateFile,
  type CarteGriseRouteDeps,
  type CarteGriseStore,
  type UploadedFilePayload,
} from "./service.ts";

export type { CarteGriseRouteDeps, CarteGriseStore };

export function mountCarteGriseRoutes(deps: CarteGriseRouteDeps): { cgStore: CarteGriseStore } {
  const {
    app,
    allowDisk,
    repos,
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
    const rectoSaved = await persistPrivateFile(dossierId, 'recto', rectoPayload, 1, { allowDisk, resolveVaultPath, getRetentionDays, repos });
    if (!rectoSaved.ok) {
      res.status(400).json({ error: rectoSaved.error });
      return;
    }

    let versoRecord: CarteGriseFileRecord | null = null;
    if (versoPayload?.contentBase64 && versoPayload?.mimeType) {
      const versoSaved = await persistPrivateFile(dossierId, 'verso', versoPayload, 1, { allowDisk, resolveVaultPath, getRetentionDays, repos });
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
  app.post('/api/carte-grise/dossiers/:id/replace', async (req: CarteGriseSessionReq, res) => {
    const idx = cgStore.dossiers.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Dossier carte grise introuvable.' });
      return;
    }
    if (!(await requireDossierTokenOrAdmin(req, req.params.id, { verifyToken, isAdminTokenActive }))) {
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
    const saved = await persistPrivateFile(current.id, side, filePayload, prevVersion + 1, { allowDisk, resolveVaultPath, getRetentionDays, repos });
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
  app.patch('/api/carte-grise/dossiers/:id/review', async (req: CarteGriseSessionReq, res) => {
    const idx = cgStore.dossiers.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Dossier carte grise introuvable.' });
      return;
    }
    if (!(await requireDossierTokenOrAdmin(req, req.params.id, { verifyToken, isAdminTokenActive }))) {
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
  app.get('/api/carte-grise/dossiers/:id', async (req: CarteGriseSessionReq, res) => {
    const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
    if (!dossier) {
      res.status(404).json({ error: 'Dossier introuvable.' });
      return;
    }
    if (!(await requireDossierTokenOrAdmin(req, req.params.id, { verifyToken, isAdminTokenActive }))) {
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
    async (req: CarteGriseSessionReq, res) => {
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
    async (req: CarteGriseSessionReq, res) => {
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
    async (req: CarteGriseSessionReq, res) => {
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
        if (allowDisk && resolved) {
          await repos.vault.deleteFile(resolved);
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

