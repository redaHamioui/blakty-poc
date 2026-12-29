import type {
  AdminRole,
  OrderOpsStatus,
  OrderTransitionEntry,
  ServerOrderRecord,
} from '../types/adminPlatform.ts';
import type { OrderTrackingStatus } from '../types/order.ts';
import { evaluateProductionComplianceGate } from '../../packages/contracts/compliance.ts';

export const ORDER_OPS_STATUS_META: Record<
  OrderOpsStatus,
  {
    labelFr: string;
    shortFr: string;
    badgeClass: string;
    stepIndex: number;
  }
> = {
  draft: {
    labelFr: 'Brouillon',
    shortFr: 'Brouillon',
    badgeClass: 'bg-sand text-stone dark:bg-walnut-surface dark:text-sand-soft border-sand-strong',
    stepIndex: 0,
  },
  submitted: {
    labelFr: 'Soumise',
    shortFr: 'Soumise',
    badgeClass: 'bg-brass/15 text-brass-text dark:text-brass-pale border-brass/45',
    stepIndex: 1,
  },
  kyc_pending: {
    labelFr: 'En attente vérif. KYC',
    shortFr: 'Attente KYC',
    badgeClass: 'bg-terracotta/15 text-terracotta-deep dark:text-brass-pale border-terracotta/45',
    stepIndex: 2,
  },
  kyc_verified: {
    labelFr: 'Vérifiée',
    shortFr: 'Vérifiée',
    badgeClass: 'bg-olive/15 text-olive dark:text-olive-light border-olive/45',
    stepIndex: 3,
  },
  awaiting_production: {
    labelFr: 'En attente prod.',
    shortFr: 'Attente prod.',
    badgeClass: 'bg-brass/20 text-brass-deep dark:text-brass-pale border-brass/55',
    stepIndex: 4,
  },
  in_production: {
    labelFr: 'En fabrication',
    shortFr: 'Fabrication',
    badgeClass: 'bg-olive/20 text-olive-dark dark:text-olive-light border-olive/50',
    stepIndex: 5,
  },
  ready: {
    labelFr: 'Prête',
    shortFr: 'Prête',
    badgeClass: 'bg-brass-text/18 text-brass-deep dark:text-brass-pale border-brass/55',
    stepIndex: 6,
  },
  shipped: {
    labelFr: 'Expédiée',
    shortFr: 'Expédiée',
    badgeClass: 'bg-terracotta/18 text-terracotta-deep dark:text-terracotta-pale border-terracotta/50',
    stepIndex: 7,
  },
  delivered: {
    labelFr: 'Livrée',
    shortFr: 'Livrée',
    badgeClass: 'bg-olive text-ivory border-olive',
    stepIndex: 8,
  },
  rejected: {
    labelFr: 'Rejetée',
    shortFr: 'Rejetée',
    badgeClass: 'bg-burgundy/15 text-burgundy dark:text-alert-soft border-burgundy/40',
    stepIndex: -1,
  },
  cancelled: {
    labelFr: 'Annulée',
    shortFr: 'Annulée',
    badgeClass: 'bg-charcoal/10 text-charcoal-soft dark:bg-walnut-border/60 dark:text-sand-soft border-sand-strong',
    stepIndex: -2,
  },
};

export const ORDER_OPS_LIFECYCLE: OrderOpsStatus[] = [
  'draft',
  'submitted',
  'kyc_pending',
  'kyc_verified',
  'awaiting_production',
  'in_production',
  'ready',
  'shipped',
  'delivered',
  'rejected',
  'cancelled',
];

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderOpsStatus, OrderOpsStatus[]> = {
  draft: ['submitted', 'cancelled'],
  submitted: ['kyc_pending', 'awaiting_production', 'rejected', 'cancelled'],
  kyc_pending: ['kyc_verified', 'rejected', 'cancelled'],
  kyc_verified: ['awaiting_production', 'in_production', 'cancelled'],
  awaiting_production: ['in_production', 'cancelled'],
  in_production: ['ready', 'cancelled'],
  ready: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  rejected: ['kyc_pending', 'cancelled'],
  cancelled: [],
};

export function mapLegacyStatusToOps(status: OrderTrackingStatus): OrderOpsStatus {
  switch (status) {
    case 'received':
      return 'kyc_pending';
    case 'kyc_validated':
      return 'kyc_verified';
    case 'production':
      return 'in_production';
    case 'installation_scheduled':
      return 'ready';
    case 'shipped':
      return 'shipped';
    case 'delivered':
      return 'delivered';
    case 'rejected':
      return 'rejected';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'submitted';
  }
}

export function validateOrderTransition(
  order: Pick<ServerOrderRecord, 'status' | 'kycRequired' | 'kycDocument'>,
  nextStatus: OrderOpsStatus,
  role: AdminRole,
  note?: string
): { allowed: boolean; error?: string } {
  if (role === 'readonly') {
    return { allowed: false, error: 'Permission refusée : le rôle Lecture seule ne peut pas modifier un statut.' };
  }
  if (order.status === nextStatus) {
    return { allowed: false, error: 'La commande est déjà dans ce statut.' };
  }
  const allowed = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    return {
      allowed: false,
      error: `Transition interdite : « ${ORDER_OPS_STATUS_META[order.status].labelFr} » → « ${ORDER_OPS_STATUS_META[nextStatus].labelFr} ».`,
    };
  }
  if ((nextStatus === 'rejected' || nextStatus === 'cancelled') && (!note || note.trim().length < 4)) {
    return {
      allowed: false,
      error: 'Un motif explicite (minimum 4 caractères) est obligatoire pour rejeter ou annuler une commande.',
    };
  }
  const needsVerifiedKyc =
    nextStatus === 'kyc_verified' ||
    nextStatus === 'awaiting_production' ||
    nextStatus === 'in_production';
  if (needsVerifiedKyc && order.kycRequired) {
    const docStatus = order.kycDocument?.status ?? 'none';
    if (nextStatus === 'kyc_verified' && docStatus === 'none') {
      return {
        allowed: false,
        error: 'Impossible de valider le KYC sans carte grise déposée dans le coffre privé.',
      };
    }
    if (nextStatus === 'awaiting_production' || nextStatus === 'in_production') {
      const gate = evaluateProductionComplianceGate({
        kycRequired: order.kycRequired,
        documentStatus: docStatus,
      });
      if (!gate.allowed) {
        return {
          allowed: false,
          error: 'Production bloquée : la carte grise doit d’abord être explicitement vérifiée (statut « Vérifiée »).',
        };
      }
    }
  }
  return { allowed: true };
}

export function buildTransitionEntry(
  from: OrderOpsStatus | null,
  to: OrderOpsStatus,
  actor: string,
  role: AdminRole | 'customer' | 'system',
  note?: string,
  timestamp?: string
): OrderTransitionEntry {
  return {
    from,
    to,
    at: timestamp ?? new Date().toISOString(),
    actor,
    role,
    note: note?.trim() || undefined,
  };
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  if (/[",\n\r;]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportOrdersToCsv(orders: ServerOrderRecord[]): string {
  const headers = [
    'ID Commande',
    'Date creation',
    'Statut',
    'Client B2B',
    'Nom client',
    'Telephone',
    'Ville',
    'Plaque',
    'Transporteur',
    'N Suivi',
    'Statut KYC',
    'Zone livraison',
    'Total figé (MAD)',
    'Date effet tarif',
    'Snapshot verrouillé',
  ];
  const lines = [headers.map(sanitizeCsvCell).join(';')];
  for (const o of orders) {
    lines.push(
      [
        o.id,
        o.createdAt,
        ORDER_OPS_STATUS_META[o.status].labelFr,
        o.isB2b ? 'B2B' : 'B2C',
        o.customer.fullName,
        o.customer.phone,
        o.customer.city,
        `${o.plate.number} | ${o.plate.arabicLetter} | ${o.plate.prefectureCode}`,
        o.carrier,
        o.parcelNumber,
        o.kycDocument?.status ?? 'none',
        o.priceSnapshot.deliveryZoneLabel,
        o.priceSnapshot.totalDh,
        o.priceSnapshot.effectiveFrom,
        o.priceSnapshot.lockedAt,
      ]
        .map(sanitizeCsvCell)
        .join(';')
    );
  }
  return lines.join('\n');
}

export function formatMoroccanWaDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('212')) return digits;
  if (digits.startsWith('00212')) return digits.slice(2);
  if (digits.startsWith('0')) return `212${digits.slice(1)}`;
  return `212${digits}`;
}

export function buildHonestWhatsAppLink(
  phone: string,
  order: Pick<ServerOrderRecord, 'id' | 'status' | 'carrier' | 'parcelNumber' | 'customer' | 'plate' | 'priceSnapshot'>
): { url: string; message: string; autoSent: false } {
  const digits = formatMoroccanWaDigits(phone);
  const plateLabel = `${order.plate.number} | ${order.plate.arabicLetter} | ${order.plate.prefectureCode}`;
  const statusLabel = ORDER_OPS_STATUS_META[order.status].labelFr;
  const trackingPart =
    order.parcelNumber && order.parcelNumber !== 'EN-ATTENTE'
      ? ` · Suivi ${order.carrier} : ${order.parcelNumber}`
      : '';
  const message = `Bonjour ${order.customer.fullName}, point sur votre commande BLAKTY ${order.id} (${plateLabel}) — Statut : ${statusLabel}${trackingPart}. Montant TTC figé : ${order.priceSnapshot.totalDh} DH.`;
  return {
    url: `https://wa.me/${digits}?text=${encodeURIComponent(message)}`,
    message,
    autoSent: false,
  };
}

export const ALLOWED_KYC_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
export const MAX_KYC_BYTES = 10 * 1024 * 1024;

export function verifyMagicBytes(buffer: Uint8Array, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'application/pdf') {
    return (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    );
  }
  return false;
}
