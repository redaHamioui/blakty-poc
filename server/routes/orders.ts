/**
 * Public pricing quote and direct customer order creation routes.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Express } from "express";
import { evaluatePlateCompliance } from "../../packages/contracts/compliance.ts";
import {
  ALLOWED_KYC_MIME_TYPES,
  MAX_KYC_BYTES,
  buildTransitionEntry,
  verifyMagicBytes,
} from "../../packages/contracts/orderWorkflow.ts";
import { calculateAuthoritativePriceSnapshot } from "../../packages/contracts/pricingEngine.ts";
import type { OrderOpsStatus, ServerOrderRecord } from "../../packages/contracts/types/adminPlatform.ts";
import { computeServerKycRequired, generateOrderId } from "../security.ts";
import type { StoreContext } from "../services/storeService.ts";

export function mountOrdersRoutes(app: Express, ctx: StoreContext) {
  const { store, allowDisk, resolveVaultPath, recordAudit } = ctx;
  app.get('/api/pricing/public', (_req, res) => {
    res.json({
      version: store.pricing.version,
      currency: store.pricing.currency,
      effectiveFrom: store.pricing.effectiveFrom,
      effectiveTo: store.pricing.effectiveTo,
      plates: store.pricing.plates.filter((p) => p.active),
      accessories: store.pricing.accessories
        .filter((a) => a.active)
        .map(({ costRefDh: _hidden, ...rest }) => rest),
      deliveryZones: store.pricing.deliveryZones.filter((z) => z.active),
      b2bTiers: store.pricing.b2bTiers,
      installationOujdaFeeDh: store.pricing.installationOujdaFeeDh,
      installationOujdaActive: store.pricing.installationOujdaActive,
    });
  });

  // Authoritative server-side quote calculation
  app.post('/api/pricing/quote', (req, res) => {
    try {
      const body = req.body ?? {};
      const snapshot = calculateAuthoritativePriceSnapshot({
        pricing: store.pricing,
        vatRatePct: store.settings.billing.vatRatePct,
        plate: {
          format: body.plate?.format ?? 'car-front',
          specialKind: body.plate?.specialKind ?? 'remorque',
          quantityMode: body.plate?.quantityMode ?? 'pair',
          extraPairs: Number(body.plate?.extraPairs ?? 0),
        },
        accessoryIds: Array.isArray(body.accessoryIds) ? body.accessoryIds.filter((x: unknown) => typeof x === 'string') : [],
        city: typeof body.city === 'string' ? body.city : 'Casablanca',
        isB2b: Boolean(body.isB2b),
        promoCode: typeof body.promoCode === 'string' ? body.promoCode : undefined,
        installationRequested: Boolean(body.installationRequested),
      });
      res.json({ snapshot });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Calcul tarifaire invalide.' });
    }
  });

  // Public order creation — server ALWAYS recalculates & locks immutable priceSnapshot
  app.post('/api/orders', (req, res) => {
    try {
      const body = req.body ?? {};
      const customer = body.customer ?? {};
      if (!customer.fullName || !customer.phone || !customer.city) {
        res.status(400).json({ error: 'Nom, téléphone et ville sont requis.' });
        return;
      }
      const plate = body.plate ?? {};
      const plateFormat = plate.format ?? 'car-front';
      const plateSpecialKind = plate.specialKind ?? 'remorque';
      const plateQuantityMode = plate.quantityMode ?? 'pair';
      const plateNumber = String(plate.number ?? '').replace(/\D/g, '').slice(0, 5);
      const plateCompliance = evaluatePlateCompliance({
        format: plateFormat,
        specialKind: plateSpecialKind,
        quantityMode: plateQuantityMode,
        number: plateNumber,
        letterVerificationStatus: 'verified',
        prefectureVerificationStatus: 'verified',
      });
      if (!plateCompliance.validForDraft) {
        res.status(400).json({
          error: plateCompliance.errors[0] || 'Configuration de plaque non conforme ou bloquée.',
        });
        return;
      }
      const accessoryIds = Array.isArray(body.accessoryIds)
        ? body.accessoryIds.filter((x: unknown) => typeof x === 'string')
        : [];
      const snapshot = calculateAuthoritativePriceSnapshot({
        pricing: store.pricing,
        vatRatePct: store.settings.billing.vatRatePct,
        plate: {
          format: plate.format ?? 'car-front',
          specialKind: plate.specialKind ?? 'remorque',
          quantityMode: plate.quantityMode ?? 'pair',
          extraPairs: Number(plate.extraPairs ?? 0),
        },
        accessoryIds,
        city: String(customer.city),
        isB2b: Boolean(body.isB2b),
        promoCode: typeof body.promoCode === 'string' ? body.promoCode : undefined,
        installationRequested: Boolean(body.installationRequested),
      });

      const nowIso = new Date().toISOString();
      const orderId = generateOrderId(store.orders.map((o) => o.id));
      // Authoritative server-side KYC rule — NEVER trust client body.kycRequired (AUD-14)
      const kycRequired = computeServerKycRequired({
        format: plate.format,
        specialKind: plate.specialKind,
      });

      let kycDoc: ServerOrderRecord['kycDocument'] = null;
      if (body.kycFileBase64 && body.kycMimeType && body.kycFileName) {
        const mime = String(body.kycMimeType);
        if (!(ALLOWED_KYC_MIME_TYPES as readonly string[]).includes(mime)) {
          res.status(400).json({ error: 'Format de fichier non autorisé (JPG, PNG ou PDF uniquement).' });
          return;
        }
        const bytes = Buffer.from(String(body.kycFileBase64), 'base64');
        if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
          res.status(400).json({ error: 'Taille de fichier invalide (max 10 Mo).' });
          return;
        }
        if (!verifyMagicBytes(bytes, mime)) {
          res.status(400).json({ error: 'Contenu du fichier incompatible avec le type MIME déclaré.' });
          return;
        }
        const ext = mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : 'jpg';
        const storageKey = `${orderId}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
        const dest = resolveVaultPath(storageKey);
        if (allowDisk && dest) {
          fs.writeFileSync(dest, bytes);
        }
        kycDoc = {
          id: `kyc-${crypto.randomBytes(6).toString('hex')}`,
          originalName: path.basename(String(body.kycFileName)).slice(0, 120),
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
      }

      const initialStatus: OrderOpsStatus = kycRequired ? 'kyc_pending' : 'submitted';
      const newOrder: ServerOrderRecord = {
        id: orderId,
        createdAt: nowIso,
        updatedAt: nowIso,
        status: initialStatus,
        statusHistory: [
          buildTransitionEntry(null, 'submitted', String(customer.fullName), 'customer', 'Commande créée (tarif figé serveur)', nowIso),
          ...(kycRequired
            ? [buildTransitionEntry('submitted', 'kyc_pending', 'Système', 'system', 'Contrôle KYC requis avant fabrication', nowIso)]
            : []),
        ],
        isB2b: Boolean(body.isB2b),
        customer: {
          fullName: String(customer.fullName).slice(0, 120),
          phone: String(customer.phone).slice(0, 32),
          city: String(customer.city).slice(0, 80),
          address: String(customer.address ?? '').slice(0, 200),
        },
        plate: {
          format: plate.format ?? 'car-front',
          specialKind: plate.specialKind ?? 'remorque',
          number: String(plate.number ?? '').replace(/\D/g, '').slice(0, 5),
          arabicLetter: String(plate.arabicLetter ?? 'أ').slice(0, 4),
          prefectureCode: Number(plate.prefectureCode ?? 48),
          quantityMode: plate.quantityMode ?? 'pair',
          extraPairs: Number(plate.extraPairs ?? 0),
          internationalBand: Boolean(plate.internationalBand),
        },
        accessoryIds,
        paymentMethod: body.paymentMethod === 'transfer' ? 'transfer' : 'cod',
        carrier: 'AMANA',
        parcelNumber: 'EN-ATTENTE',
        kycRequired,
        kycDocument: kycDoc,
        priceSnapshot: snapshot,
      };

      store.orders.unshift(newOrder);
      recordAudit({
        actor: newOrder.customer.fullName,
        role: 'customer',
        category: 'orders',
        action: 'Création commande (snapshot verrouillé)',
        target: newOrder.id,
        details: `Total serveur figé : ${snapshot.totalDh} DH TTC (version tarif v${snapshot.version}, hash ${snapshot.pricingSnapshotHash}).`,
        severity: 'success',
      });
      res.status(201).json({ order: newOrder });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur création commande.' });
    }
  });

  // Auth status (allows UI to render first-run setup when unconfigured in non-prod)
}
