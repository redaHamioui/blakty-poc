/**
 * Admin governance routes: pricing, settings, accounts, orders, KYC vault, audit, and CSV exports.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Express, RequestHandler } from "express";
import {
  ALLOWED_KYC_MIME_TYPES,
  MAX_KYC_BYTES,
  buildHonestWhatsAppLink,
  buildTransitionEntry,
  exportOrdersToCsv,
  validateOrderTransition,
  verifyMagicBytes,
} from "../../packages/contracts/orderWorkflow.ts";
import { exportPricingHistoryToCsv } from "../../packages/contracts/pricingEngine.ts";
import type {
  AdminAccountRecord,
  AdminRole,
  ExtendedPricingConfig,
  OrderOpsStatus,
  PlatformSettings,
  PricingAuditEntry,
} from "../../packages/contracts/types/adminPlatform.ts";
import { isValidWebhookUrl } from "../security.ts";
import type { AuthRequest } from "../middleware/securityMiddleware.ts";
import { type StoreContext } from "../services/storeService.ts";
import type { CarteGriseStore } from "../carteGrise/router.ts";
import type { NetworkStore } from "../partnerNetwork/router.ts";

export function mountAdminRoutes(
  app: Express,
  ctx: StoreContext,
  requireAuth: RequestHandler,
  requireRoles: (roles: AdminRole[]) => RequestHandler,
  storeRefs?: {
    getCgStore: () => CarteGriseStore | null;
    getNetStore: () => NetworkStore | null;
  }
) {
  const { store, allowDisk, recordAudit, signToken, verifyToken, resolveVaultPath } = ctx;
  app.get('/api/admin/pricing', requireAuth, (_req, res) => {
    res.json({ pricing: store.pricing });
  });

  app.put('/api/admin/pricing', requireAuth, requireRoles(['admin']), (req: AuthRequest, res) => {
    const incoming = req.body?.pricing as Partial<ExtendedPricingConfig> | undefined;
    if (!incoming || !Array.isArray(incoming.plates) || !Array.isArray(incoming.accessories) || !Array.isArray(incoming.deliveryZones)) {
      res.status(400).json({ error: 'Structure tarifaire invalide.' });
      return;
    }
    const prev = store.pricing;
    const nowIso = new Date().toISOString();
    const effFrom = typeof incoming.effectiveFrom === 'string' && incoming.effectiveFrom.trim()
      ? incoming.effectiveFrom.slice(0, 10)
      : prev.effectiveFrom;
    const effTo = incoming.effectiveTo ? String(incoming.effectiveTo).slice(0, 10) : null;

    if (effTo && effTo < effFrom) {
      res.status(400).json({ error: 'La date de fin d’effet doit être postérieure à la date de début.' });
      return;
    }

    const newHistory: PricingAuditEntry[] = [];
    const actor = req.session!.displayName;
    const role = req.session!.role;

    const cleanPlates = incoming.plates.map((p) => {
      const sanitized = {
        ...p,
        basePriceDh: Math.max(0, Number(p.basePriceDh) || 0),
        finishSurchargeDh: Math.max(0, Number(p.finishSurchargeDh) || 0),
        active: Boolean(p.active),
      };
      const old = prev.plates.find((x) => x.id === p.id);
      if (old && (old.basePriceDh !== sanitized.basePriceDh || old.finishSurchargeDh !== sanitized.finishSurchargeDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: old.active !== sanitized.active ? 'active' : 'price',
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `${old.basePriceDh}+${old.finishSurchargeDh} DH (${old.active ? 'actif' : 'inactif'})`,
          newValue: `${sanitized.basePriceDh}+${sanitized.finishSurchargeDh} DH (${sanitized.active ? 'actif' : 'inactif'})`,
          effectiveFrom: effFrom,
          effectiveTo: effTo,
        });
      }
      return sanitized;
    });

    const cleanAccessories = incoming.accessories.map((a) => {
      const sanitized = {
        ...a,
        costRefDh: Math.max(0, Number(a.costRefDh) || 0),
        salePriceDh: Math.max(0, Number(a.salePriceDh) || 0),
        active: Boolean(a.active),
      };
      const old = prev.accessories.find((x) => x.id === a.id);
      if (old && (old.salePriceDh !== sanitized.salePriceDh || old.costRefDh !== sanitized.costRefDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: 'accessory',
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `Achat ${old.costRefDh} / Vente ${old.salePriceDh} DH`,
          newValue: `Achat ${sanitized.costRefDh} / Vente ${sanitized.salePriceDh} DH`,
          effectiveFrom: effFrom,
          effectiveTo: effTo,
        });
      }
      return sanitized;
    });

    const cleanZones = incoming.deliveryZones.map((z) => {
      const sanitized = {
        ...z,
        feeDh: Math.max(0, Number(z.feeDh) || 0),
        active: Boolean(z.active),
      };
      const old = prev.deliveryZones.find((x) => x.id === z.id);
      if (old && (old.feeDh !== sanitized.feeDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: 'deliveryZone',
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `${old.feeDh} DH (${old.active ? 'active' : 'inactive'})`,
          newValue: `${sanitized.feeDh} DH (${sanitized.active ? 'active' : 'inactive'})`,
          effectiveFrom: effFrom,
          effectiveTo: effTo,
        });
      }
      return sanitized;
    });

    const cleanTiers = Array.isArray(incoming.b2bTiers)
      ? incoming.b2bTiers.map((t) => ({
          id: String(t.id),
          minUnits: Math.max(1, Number(t.minUnits) || 1),
          discountPct: Math.max(0, Math.min(60, Number(t.discountPct) || 0)),
          label: String(t.label ?? ''),
        }))
      : prev.b2bTiers;

    const cleanPromos = Array.isArray(incoming.promoCodes)
      ? incoming.promoCodes.map((p) => ({
          id: String(p.id),
          code: String(p.code ?? '').trim().toUpperCase(),
          discountPct: Math.max(0, Math.min(50, Number(p.discountPct) || 0)),
          effectiveFrom: String(p.effectiveFrom ?? effFrom).slice(0, 10),
          effectiveTo: String(p.effectiveTo ?? '2027-12-31').slice(0, 10),
          active: Boolean(p.active),
          minSubtotalDh: p.minSubtotalDh !== undefined ? Math.max(0, Number(p.minSubtotalDh) || 0) : undefined,
        }))
      : prev.promoCodes;

    store.pricing = {
      version: prev.version + 1,
      currency: 'MAD',
      effectiveFrom: effFrom,
      effectiveTo: effTo,
      plates: cleanPlates,
      accessories: cleanAccessories,
      deliveryZones: cleanZones,
      b2bTiers: cleanTiers,
      promoCodes: cleanPromos,
      installationOujdaFeeDh: Math.max(0, Number(incoming.installationOujdaFeeDh ?? prev.installationOujdaFeeDh)),
      installationOujdaActive: Boolean(incoming.installationOujdaActive ?? prev.installationOujdaActive),
      history: [...newHistory, ...prev.history].slice(0, 200),
    };

    recordAudit({
      actor,
      role,
      category: 'pricing',
      action: `Mise à jour grille tarifaire v${store.pricing.version}`,
      target: `${newHistory.length} changement(s)`,
      details: `Effet du ${effFrom}${effTo ? ` au ${effTo}` : ''}. Les snapshots des commandes existantes demeurent figés.`,
      severity: 'warning',
    });

    res.json({ pricing: store.pricing, changedCount: newHistory.length });
  });

  // ---- ADMIN: PLATFORM SETTINGS ----
  app.get('/api/admin/settings', requireAuth, (_req, res) => {
    res.json({ settings: store.settings });
  });

  app.put('/api/admin/settings', requireAuth, requireRoles(['admin']), async (req: AuthRequest, res) => {
    const incoming = req.body?.settings as Partial<PlatformSettings> | undefined;
    if (!incoming) {
      res.status(400).json({ error: 'Paramètres manquants.' });
      return;
    }
    const nextIntegrations = incoming.integrations ?? store.settings.integrations;
    const [notifOk, dropOk] = await Promise.all([
      isValidWebhookUrl(nextIntegrations.notificationsWebhookUrl),
      isValidWebhookUrl(nextIntegrations.dropshippingWebhookUrl),
    ]);
    if (!notifOk || !dropOk) {
      res.status(400).json({
        error: 'URL de webhook invalide (seules les adresses HTTP/HTTPS publiques sont autorisées).',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    store.settings = {
      general: { ...store.settings.general, ...(incoming.general ?? {}), currency: 'MAD' },
      billing: {
        ...store.settings.billing,
        ...(incoming.billing ?? {}),
        vatRatePct: Math.max(0, Math.min(30, Number(incoming.billing?.vatRatePct ?? store.settings.billing.vatRatePct))),
      },
      legal: {
        ...store.settings.legal,
        ...(incoming.legal ?? {}),
        kycRetentionDays: Math.max(7, Math.min(365, Number(incoming.legal?.kycRetentionDays ?? store.settings.legal.kycRetentionDays))),
      },
      integrations: {
        ...store.settings.integrations,
        ...nextIntegrations,
        whatsappAutoSendWired: false, // Honest: no real WhatsApp Business API webhook wired in this build
      },
      updatedAt: nowIso,
      updatedBy: req.session!.displayName,
    };

    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'settings',
      action: 'Mise à jour paramètres plateforme',
      target: '/admin/settings',
      details: `Maintenance : ${store.settings.general.maintenanceMode ? 'active' : 'inactive'} · Rétention KYC : ${store.settings.legal.kycRetentionDays} j.`,
      severity: 'info',
    });

    res.json({ settings: store.settings });
  });

  // ---- ADMIN: RBAC ACCOUNTS ----
  app.get('/api/admin/accounts', requireAuth, requireRoles(['admin', 'readonly']), (_req, res) => {
    res.json({ accounts: store.accounts });
  });

  app.post('/api/admin/accounts', requireAuth, requireRoles(['admin']), (req: AuthRequest, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const displayName = String(req.body?.displayName ?? '').trim();
    const role: AdminRole =
      req.body?.role === 'admin' || req.body?.role === 'operator_kyc' || req.body?.role === 'readonly'
        ? req.body.role
        : 'readonly';
    if (!email.includes('@') || !displayName) {
      res.status(400).json({ error: 'Nom et e-mail valides requis.' });
      return;
    }
    if (store.accounts.some((a) => a.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'Un compte existe déjà avec cet e-mail.' });
      return;
    }
    const created: AdminAccountRecord = {
      id: `acc-${crypto.randomBytes(4).toString('hex')}`,
      email,
      displayName: displayName.slice(0, 80),
      role,
      active: true,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };
    store.accounts.push(created);
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'rbac',
      action: 'Création compte Back-Office',
      target: email,
      details: `Rôle attribué : ${role}.`,
      severity: 'success',
    });
    res.status(201).json({ account: created });
  });

  app.patch('/api/admin/accounts/:id', requireAuth, requireRoles(['admin']), (req: AuthRequest, res) => {
    const account = store.accounts.find((a) => a.id === req.params.id);
    if (!account) {
      res.status(404).json({ error: 'Compte introuvable.' });
      return;
    }
    if (account.id === req.session!.sub && req.body?.active === false) {
      res.status(400).json({ error: 'Vous ne pouvez pas révoquer votre propre compte actif.' });
      return;
    }
    const prevRole = account.role;
    const prevActive = account.active;
    if (req.body?.role === 'admin' || req.body?.role === 'operator_kyc' || req.body?.role === 'readonly') {
      account.role = req.body.role;
    }
    if (typeof req.body?.active === 'boolean') {
      account.active = req.body.active;
    }
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'rbac',
      action: account.active ? 'Modification rôle RBAC' : 'Révocation d’accès',
      target: account.email,
      details: `Rôle ${prevRole} → ${account.role} · Statut ${prevActive ? 'actif' : 'révoqué'} → ${account.active ? 'actif' : 'révoqué'}.`,
      severity: account.active ? 'warning' : 'danger',
    });
    res.json({ account });
  });

  // ---- ADMIN: ORDER OPS + KYC ----
  app.get('/api/admin/orders', requireAuth, (req, res) => {
    const status = String(req.query.status ?? 'all');
    const city = String(req.query.city ?? 'all').toLowerCase();
    const customerType = String(req.query.type ?? 'all');
    const q = String(req.query.q ?? '').trim().toLowerCase();

    const filtered = store.orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false;
      if (city !== 'all' && o.customer.city.toLowerCase() !== city) return false;
      if (customerType === 'b2b' && !o.isB2b) return false;
      if (customerType === 'b2c' && o.isB2b) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q)
      );
    });
    res.json({ orders: filtered, totalCount: store.orders.length });
  });

  app.post('/api/admin/orders/:id/transition', requireAuth, requireRoles(['admin', 'operator_kyc']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const nextStatus = req.body?.status as OrderOpsStatus;
    const note = typeof req.body?.note === 'string' ? req.body.note : undefined;
    const check = validateOrderTransition(order, nextStatus, req.session!.role, note);
    if (!check.allowed) {
      res.status(400).json({ error: check.error });
      return;
    }
    const nowIso = new Date().toISOString();
    const prevStatus = order.status;
    order.status = nextStatus;
    order.updatedAt = nowIso;
    order.statusHistory.push(
      buildTransitionEntry(prevStatus, nextStatus, req.session!.displayName, req.session!.role, note, nowIso)
    );
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'orders',
      action: `Transition ${prevStatus} → ${nextStatus}`,
      target: order.id,
      details: note ? `Motif / note : ${note}` : 'Transition validée par la machine à états serveur.',
      severity: nextStatus === 'rejected' || nextStatus === 'cancelled' ? 'danger' : 'success',
    });
    res.json({ order });
  });

  app.patch('/api/admin/orders/:id/tracking', requireAuth, requireRoles(['admin', 'operator_kyc']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const carrier = req.body?.carrier;
    if (carrier === 'AMANA' || carrier === 'Cathedis (Cat)' || carrier === 'Lux Livraison') {
      order.carrier = carrier;
    }
    if (typeof req.body?.parcelNumber === 'string') {
      order.parcelNumber = req.body.parcelNumber.trim().slice(0, 64) || 'EN-ATTENTE';
    }
    order.updatedAt = new Date().toISOString();
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'orders',
      action: 'Mise à jour suivi transporteur',
      target: order.id,
      details: `${order.carrier} · ${order.parcelNumber}`,
      severity: 'info',
    });
    res.json({ order });
  });

  // Honest WhatsApp link endpoint (never claims auto-send)
  app.get('/api/admin/orders/:id/whatsapp-link', requireAuth, (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const target = req.query.target === 'workshop' ? store.settings.general.officialWhatsapp : order.customer.phone;
    const link = buildHonestWhatsAppLink(target, order);
    res.json({
      ...link,
      webhookConfigured: store.settings.integrations.notificationsWebhookActive,
      notice: 'Aucun envoi automatique WhatsApp n’a été déclenché : ce lien ouvre la conversation pré-remplie.',
    });
  });

  // Private KYC upload (for testing / operator re-upload)
  app.post('/api/admin/orders/:id/kyc/upload', requireAuth, requireRoles(['admin', 'operator_kyc']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const mime = String(req.body?.mimeType ?? '');
    const fileName = String(req.body?.fileName ?? 'document');
    const b64 = String(req.body?.contentBase64 ?? '');
    if (!(ALLOWED_KYC_MIME_TYPES as readonly string[]).includes(mime)) {
      res.status(400).json({ error: 'Type MIME non autorisé (JPG, PNG, PDF uniquement).' });
      return;
    }
    const bytes = Buffer.from(b64, 'base64');
    if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
      res.status(400).json({ error: 'Taille de fichier invalide (max 10 Mo).' });
      return;
    }
    if (!verifyMagicBytes(bytes, mime)) {
      res.status(400).json({ error: 'Signature binaire non conforme au format déclaré.' });
      return;
    }
    const ext = mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : 'jpg';
    const storageKey = `${order.id}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
    const dest = resolveVaultPath(storageKey);
    if (!dest) {
      res.status(400).json({ error: 'Nom de stockage refusé.' });
      return;
    }
    if (allowDisk) {
      fs.writeFileSync(dest, bytes);
    }
    const nowIso = new Date().toISOString();
    order.kycDocument = {
      id: `kyc-${crypto.randomBytes(6).toString('hex')}`,
      originalName: path.basename(fileName).slice(0, 120),
      mimeType: mime,
      sizeBytes: bytes.length,
      storageKey,
      status: 'uploaded',
      uploadedAt: nowIso,
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: null,
      deletedAt: null,
    };
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'kyc',
      action: 'Dépôt coffre privé KYC',
      target: order.id,
      details: `${order.kycDocument.originalName} (${mime}, ${bytes.length} octets) stocké hors racine publique.`,
      severity: 'info',
    });
    res.status(201).json({ order });
  });

  // Issue short-lived signed temporary URL (120s TTL) for private KYC vault access
  app.post('/api/admin/orders/:id/kyc/signed-url', requireAuth, requireRoles(['admin', 'operator_kyc']), async (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument || order.kycDocument.status === 'deleted') {
      res.status(404).json({ error: 'Aucun document KYC disponible pour cette commande.' });
      return;
    }
    const ttlSeconds = 120;
    const expiresAt = Date.now() + ttlSeconds * 1000;
    const token = await signToken({
      orderId: order.id,
      docId: order.kycDocument.id,
      storageKey: order.kycDocument.storageKey,
      exp: expiresAt,
    });
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'kyc',
      action: 'Accès URL temporaire signée KYC',
      target: order.id,
      details: `Lien privé émis (validité ${ttlSeconds}s, aucun bucket public).`,
      severity: 'info',
    });
    res.json({
      url: `/api/kyc/signed/${token}`,
      expiresAt: new Date(expiresAt).toISOString(),
      ttlSeconds,
    });
  });

  // Serve private file ONLY with valid HMAC token (direct KYC, network order KYC, or partner verification doc)
  app.get('/api/kyc/signed/:token', async (req, res) => {
    const payload = await verifyToken<{
      kind?: 'direct_kyc' | 'network_kyc' | 'partner_doc' | 'carte_grise_file';
      orderId: string;
      docId: string;
      storageKey: string;
      exp: number;
    }>(req.params.token);
    if (!payload) {
      res.status(403).json({ error: 'Lien signé invalide ou expiré.' });
      return;
    }

    let docMeta: { originalName: string; mimeType: string; status: string; storageKey: string } | null = null;
    let label = payload.orderId;

    if (payload.kind === 'carte_grise_file') {
      const dossier = storeRefs?.getCgStore()?.dossiers.find((d) => d.id === payload.orderId);
      const file =
        dossier?.rectoFile?.id === payload.docId
          ? dossier.rectoFile
          : dossier?.versoFile?.id === payload.docId
            ? dossier.versoFile
            : dossier?.fileHistory.find((f) => f.id === payload.docId);
      if (dossier && file && !file.purgedAt) {
        docMeta = file;
        label = `${dossier.id} (${file.side} v${file.version})`;
      }
    } else if (payload.kind === 'network_kyc') {
      const nOrder = storeRefs?.getNetStore()?.orders.find((o) => o.id === payload.orderId);
      if (nOrder?.kycDocument && nOrder.kycDocument.id === payload.docId && nOrder.kycDocument.status !== 'purged') {
        docMeta = nOrder.kycDocument;
        label = nOrder.id;
      }
    } else if (payload.kind === 'partner_doc') {
      const partner = storeRefs?.getNetStore()?.partners.find((p) => p.id === payload.orderId);
      const pDoc = partner?.verificationDocs.find((d) => d.id === payload.docId);
      if (partner && pDoc && pDoc.status !== 'purged') {
        docMeta = pDoc;
        label = partner.id;
      }
    } else {
      const order = store.orders.find((o) => o.id === payload.orderId);
      if (order?.kycDocument && order.kycDocument.id === payload.docId && order.kycDocument.status !== 'deleted') {
        docMeta = order.kycDocument;
        label = order.id;
      }
    }

    if (!docMeta || docMeta.storageKey !== payload.storageKey) {
      res.status(404).json({ error: 'Document supprimé ou introuvable.' });
      return;
    }
    const resolved = resolveVaultPath(payload.storageKey);
    if (!resolved || !allowDisk || !fs.existsSync(resolved)) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(
        `BLAKTY Coffre-fort privé (mode démonstration local)\nRéférence : ${label}\nFichier : ${docMeta.originalName}\nStatut : ${docMeta.status}\nNote : Aucune pièce réelle stockée sur disque pour ce dossier de démonstration.`
      );
      return;
    }
    res.setHeader('Content-Type', docMeta.mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `inline; filename="${docMeta.originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
    res.sendFile(resolved);
  });

  // Verify / Reject KYC document (mandatory reason on reject)
  app.post('/api/admin/orders/:id/kyc/decision', requireAuth, requireRoles(['admin', 'operator_kyc']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument || order.kycDocument.status === 'deleted') {
      res.status(404).json({ error: 'Document KYC introuvable ou déjà purgé.' });
      return;
    }
    const decision = req.body?.decision;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (decision !== 'verified' && decision !== 'rejected') {
      res.status(400).json({ error: 'Décision invalide (verified ou rejected).' });
      return;
    }
    if (decision === 'rejected' && reason.length < 4) {
      res.status(400).json({ error: 'Motif obligatoire pour rejeter une carte grise (min 4 caractères).' });
      return;
    }
    const nowIso = new Date().toISOString();
    order.kycDocument.status = decision;
    order.kycDocument.reviewedBy = req.session!.displayName;
    order.kycDocument.reviewedAt = nowIso;
    order.kycDocument.rejectionReason = decision === 'rejected' ? reason : null;
    if (decision === 'verified' && order.status === 'kyc_pending') {
      order.statusHistory.push(
        buildTransitionEntry(order.status, 'kyc_verified', req.session!.displayName, req.session!.role, 'Carte grise vérifiée', nowIso)
      );
      order.status = 'kyc_verified';
    } else if (decision === 'rejected' && (order.status === 'kyc_pending' || order.status === 'submitted')) {
      order.statusHistory.push(
        buildTransitionEntry(order.status, 'rejected', req.session!.displayName, req.session!.role, reason, nowIso)
      );
      order.status = 'rejected';
    }
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'kyc',
      action: decision === 'verified' ? 'Carte grise vérifiée' : 'Carte grise rejetée',
      target: order.id,
      details: decision === 'rejected' ? `Motif : ${reason}` : 'Contrôle humain validé.',
      severity: decision === 'verified' ? 'success' : 'danger',
    });
    res.json({ order });
  });

  // Purge / archive KYC document (Admin only)
  app.post('/api/admin/orders/:id/kyc/purge', requireAuth, requireRoles(['admin']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument) {
      res.status(404).json({ error: 'Document introuvable.' });
      return;
    }
    const resolved = resolveVaultPath(order.kycDocument.storageKey);
    if (allowDisk && resolved && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    const nowIso = new Date().toISOString();
    order.kycDocument.status = 'deleted';
    order.kycDocument.deletedAt = nowIso;
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'kyc',
      action: 'Purge KYC (Loi 09-08)',
      target: order.id,
      details: `Pièce supprimée conformément à la politique de rétention (${store.settings.legal.kycRetentionDays} jours).`,
      severity: 'warning',
    });
    res.json({ order });
  });

  // ---- AUDIT LOG & EXPORTS ----
  app.get('/api/admin/audit', requireAuth, (req, res) => {
    const category = String(req.query.category ?? 'all');
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const filtered = store.auditLogs.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q)
      );
    });
    res.json({ logs: filtered });
  });

  app.get('/api/admin/export/:resource', requireAuth, requireRoles(['admin', 'operator_kyc', 'readonly']), (req: AuthRequest, res) => {
    const resource = req.params.resource;
    const format = req.query.format === 'json' ? 'json' : 'csv';
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'export',
      action: `Export ${resource} (${format.toUpperCase()})`,
      target: resource,
      details: 'Export généré depuis le Back-Office (protection formules CSV active).',
      severity: 'info',
    });
    if (resource === 'orders') {
      if (format === 'json') {
        res.setHeader('Content-Disposition', 'attachment; filename="blakty-commandes.json"');
        res.json(store.orders);
        return;
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="blakty-commandes.csv"');
      res.send(exportOrdersToCsv(store.orders));
      return;
    }
    if (resource === 'pricing-history') {
      if (format === 'json') {
        res.setHeader('Content-Disposition', 'attachment; filename="blakty-historique-tarifs.json"');
        res.json(store.pricing.history);
        return;
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="blakty-historique-tarifs.csv"');
      res.send(exportPricingHistoryToCsv(store.pricing.history));
      return;
    }
    res.status(404).json({ error: 'Ressource exportable inconnue.' });
  });
}
