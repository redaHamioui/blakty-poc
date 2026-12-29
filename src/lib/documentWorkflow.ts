import type {
  DocumentMetadata,
  DocumentVerificationStatus,
  OrderRecord,
} from '../types/order.ts';
import { evaluateProductionComplianceGate } from '../../packages/contracts/compliance.ts';

export const DOCUMENT_STATUS_META: Record<
  DocumentVerificationStatus,
  { labelFr: string; labelAr: string; badgeClass: string }
> = {
  not_required: {
    labelFr: 'Non requis',
    labelAr: 'غير مطلوب',
    badgeClass: 'bg-sand text-stone dark:bg-walnut-surface dark:text-sand-soft border-sand-strong',
  },
  pending_upload: {
    labelFr: 'En attente de dépôt',
    labelAr: 'في انتظار التحميل',
    badgeClass: 'bg-brass/15 text-brass-text dark:text-brass-pale border-brass/45',
  },
  uploaded: {
    labelFr: 'Reçu (non vérifié)',
    labelAr: 'تم الاستلام (غير مدقق)',
    badgeClass: 'bg-brass/20 text-brass-text dark:text-brass-pale border-brass/55',
  },
  under_review: {
    labelFr: 'En cours de vérification',
    labelAr: 'قيد المراجعة',
    badgeClass: 'bg-terracotta/12 text-terracotta dark:text-terracotta-pale border-terracotta/40',
  },
  verified: {
    labelFr: 'Vérifié',
    labelAr: 'تم التحقق',
    badgeClass: 'bg-olive/15 text-olive dark:text-olive-light border-olive/40',
  },
  rejected: {
    labelFr: 'Rejeté',
    labelAr: 'مرفوض',
    badgeClass: 'bg-burgundy/12 text-burgundy dark:text-alert-soft border-burgundy/35',
  },
  replacement_requested: {
    labelFr: 'Remplacement demandé',
    labelAr: 'مطلوب استبدال الوثيقة',
    badgeClass: 'bg-terracotta/18 text-terracotta-deep dark:text-brass-pale border-terracotta/50',
  },
  deleted: {
    labelFr: 'Supprimé (purge)',
    labelAr: 'محذوف (وفق السياسة)',
    badgeClass: 'bg-sand text-stone dark:bg-walnut dark:text-sand-strong border-sand-strong',
  },
};

const VALID_DOC_TRANSITIONS: Record<DocumentVerificationStatus, DocumentVerificationStatus[]> = {
  not_required: [],
  pending_upload: ['uploaded', 'deleted'],
  uploaded: ['under_review', 'rejected', 'replacement_requested', 'deleted'],
  under_review: ['verified', 'rejected', 'replacement_requested', 'deleted'],
  verified: ['deleted'],
  rejected: ['replacement_requested', 'uploaded', 'deleted'],
  replacement_requested: ['uploaded', 'deleted'],
  deleted: [],
};

export function isValidDocumentTransition(
  from: DocumentVerificationStatus,
  to: DocumentVerificationStatus
): boolean {
  if (from === to) return true;
  return VALID_DOC_TRANSITIONS[from].includes(to);
}

/**
 * Derive the explicit 8-state document status from an OrderRecord,
 * maintaining backward compatibility with older stored orders.
 */
export function resolveOrderDocumentStatus(order: OrderRecord): DocumentVerificationStatus {
  if (order.documentStatus) return order.documentStatus;
  if (order.kind === 'accessoires') return 'not_required';
  if (order.kycStatus === 'purgé (Loi 09-08)') return 'deleted';
  if (order.kycStatus === 'approuvé') return 'verified';
  if (order.kycStatus === 'rejeté') return 'rejected';
  return order.kycDocName ? 'uploaded' : 'pending_upload';
}

export function mapDocumentStatusToLegacyKyc(
  status: DocumentVerificationStatus
): OrderRecord['kycStatus'] {
  if (status === 'verified') return 'approuvé';
  if (status === 'rejected' || status === 'replacement_requested') return 'rejeté';
  if (status === 'deleted') return 'purgé (Loi 09-08)';
  return 'en cours de contrôle';
}

/**
 * Production gate:
 * - Plate orders CANNOT enter production unless the Carte Grise is explicitly `verified`.
 * - Merely uploading a document (`uploaded`) NEVER satisfies this check.
 * - Orders with failed/cancelled/expired/refunded payments are also blocked.
 */
export function canEnterProduction(order: OrderRecord): { allowed: boolean; reason?: string } {
  const docStatus = resolveOrderDocumentStatus(order);
  const gate = evaluateProductionComplianceGate({
    kycRequired: order.kind !== 'accessoires',
    documentStatus: docStatus,
    paymentStatus: order.paymentStatus,
  });
  if (!gate.allowed) {
    if (gate.ruleId === 'PRODUCTION_KYC_GATE' && docStatus !== 'not_required' && docStatus !== 'verified') {
      return {
        allowed: false,
        reason: `Production bloquée : statut documentaire « ${DOCUMENT_STATUS_META[docStatus].labelFr} » (vérification humaine requise).`,
      };
    }
    return { allowed: false, reason: gate.reason };
  }
  return { allowed: true };
}

export function buildDefaultDocumentMetadata(uploadedAt: string | null): DocumentMetadata {
  return {
    purpose: 'Vérification des informations d’immatriculation avant fabrication d’une plaque sur-mesure.',
    accessScope: 'Équipe de vérification BLAKTY habilitée uniquement (RBAC serveur requis en production).',
    retentionPolicy: 'Conservation limitée au traitement de la commande puis purge planifiée après livraison (durée exacte à valider CNDP).',
    storageLocation: 'Démo MVP : navigateur local (localStorage). Production : stockage objet privé hors racine publique + formulaire F118 si hébergement hors Maroc.',
    cndpFormRef: 'Loi n° 09-08 — F211 (e-commerce) / F112 (si CNI ou donnée sensible) / F118 (transfert international éventuel).',
    uploadedAt,
  };
}
