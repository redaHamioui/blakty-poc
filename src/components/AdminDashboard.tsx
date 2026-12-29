import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Copy,
  CreditCard,
  Database,
  Download,
  FileCheck2,
  FileX2,
  Kanban,
  LayoutDashboard,
  Lock,
  Menu,
  MessageCircle,
  Moon,
  Package,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Table2,
  Trash2,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ADMIN_FIREBASE_SCHEMA,
  ADMIN_SHEETS_SCRIPT,
  ADMIN_SQL_SCHEMA,
  REJECTION_REASONS,
} from '../data/adminSchemas';
import { buildInitialTimeline } from '../data/catalog';
import { DROPSHIPPING_PRODUCTS } from '../data/eshopData';
import { CommercialPricingConfig, getManagedPrice } from '../data/pricingConfig';
import {
  DOCUMENT_STATUS_META,
  canEnterProduction,
  mapDocumentStatusToLegacyKyc,
  resolveOrderDocumentStatus,
} from '../lib/documentWorkflow';
import {
  AdminAuditEntry,
  DocumentVerificationStatus,
  OrderRecord,
  OrderTrackingStatus,
  PaymentTransaction,
} from '../types/order';
import { AdminPaymentsPanel } from './AdminPaymentsPanel';
import { AdminPricingPanel } from './AdminPricingPanel';
import { BlaktyCompactBadge } from './BlaktyLogos';
import { PlateSvgRenderer } from './PlateSvgRenderer';

type AdminTab = 'overview' | 'pricing' | 'pipeline' | 'payments' | 'eshop' | 'security' | 'database';
type PipelineView = 'table' | 'kanban';
type TypeFilter = 'all' | 'voiture' | 'moto' | 'b2b';
type WhatsAppTemplateKey = 'confirm' | 'reject' | 'ship';
type DbTab = 'sql' | 'firebase' | 'sheets';
type DispatchStatus = 'pending' | 'sent' | 'confirmed';

interface AdminDashboardProps {
  orders: OrderRecord[];
  onUpdateOrders: (updater: (prev: OrderRecord[]) => OrderRecord[]) => void;
  transactions: PaymentTransaction[];
  onUpdateTransactions: (updater: (prev: PaymentTransaction[]) => PaymentTransaction[]) => void;
  pricingConfig: CommercialPricingConfig;
  onUpdatePricing: (next: CommercialPricingConfig) => void;
  auditLogs: AdminAuditEntry[];
  onAddAuditLog: (
    entry: Omit<AdminAuditEntry, 'id' | 'timestamp'>
  ) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onBackToStore: () => void;
  onCopy: (text: string, label: string) => void;
  onDownload: (content: string, filename: string, mime?: string) => void;
  onNotify: (msg: string) => void;
}

const STATUS_META: Record<
  OrderTrackingStatus,
  { label: string; short: string; badgeClass: string; borderClass: string }
> = {
  received: {
    label: 'Nouvelle / CG en attente',
    short: 'Nouvelle',
    badgeClass:
      'bg-brass/18 text-brass-text dark:text-brass-pale border-brass/45',
    borderClass: 'border-t-brass',
  },
  kyc_validated: {
    label: 'CG Validée',
    short: 'CG Validée',
    badgeClass:
      'bg-brass/15 text-brass-text dark:text-brass-pale border-brass/40',
    borderClass: 'border-t-brass',
  },
  production: {
    label: 'En fabrication / Gravure',
    short: 'En fabrication',
    badgeClass:
      'bg-olive/12 text-olive dark:text-olive-light border-olive/35',
    borderClass: 'border-t-olive',
  },
  shipped: {
    label: 'Expédiée',
    short: 'Expédiée',
    badgeClass:
      'bg-terracotta/12 text-terracotta dark:text-terracotta-pale border-terracotta/35',
    borderClass: 'border-t-terracotta',
  },
  installation_scheduled: {
    label: 'Installation planifiée (Oujda)',
    short: 'Pose planifiée',
    badgeClass:
      'bg-brass/18 text-brass-text dark:text-brass-pale border-brass/45',
    borderClass: 'border-t-brass',
  },
  delivered: {
    label: 'Livrée',
    short: 'Livrée',
    badgeClass:
      'bg-olive text-white border-olive',
    borderClass: 'border-t-olive',
  },
  rejected: {
    label: 'Rejetée / Non conforme',
    short: 'Rejetée',
    badgeClass:
      'bg-burgundy/12 text-burgundy dark:text-alert-soft border-burgundy/35',
    borderClass: 'border-t-burgundy',
  },
  cancelled: {
    label: 'Annulée',
    short: 'Annulée',
    badgeClass:
      'bg-sand text-stone dark:bg-walnut-surface dark:text-sand-soft border-sand-strong',
    borderClass: 'border-t-stone',
  },
};

const KANBAN_ORDER: OrderTrackingStatus[] = [
  'received',
  'kyc_validated',
  'production',
  'shipped',
  'delivered',
  'rejected',
];

function formatWaPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('212')) return digits;
  if (digits.startsWith('00212')) return digits.slice(2);
  if (digits.startsWith('0')) return `212${digits.slice(1)}`;
  return `212${digits}`;
}

function getOrderTypeLabel(order: OrderRecord): string {
  if (order.isB2b) return 'Pro B2B';
  if (order.plate.format === 'moto') return 'Moto';
  return 'Voiture';
}

function buildWhatsAppTemplate(
  order: OrderRecord,
  kind: WhatsAppTemplateKey,
  customReason: string
): string {
  const plateStr = `${order.plate.number} | ${order.plate.arabicLetter} | ${order.plate.prefectureCode}`;
  if (kind === 'confirm') {
    return `Bonjour ${order.customer.fullName}, votre commande ${order.id} de plaque [${plateStr}] est confirmée et transmise à l’atelier BLAKTY après vérification de votre Carte Grise. Total TTC : ${order.totalDh} DH. Merci pour votre confiance.`;
  }
  if (kind === 'reject') {
    return `Bonjour ${order.customer.fullName}, le justificatif Carte Grise de votre commande ${order.id} [${plateStr}] ne peut être validé pour le motif suivant : "${customReason || order.rejectionReason || REJECTION_REASONS[0]}". Merci de nous renvoyer une photo nette et complète sur ce fil WhatsApp.`;
  }
  return `Bonjour ${order.customer.fullName}, votre commande ${order.id} [${plateStr}] a été expédiée via ${order.carrier} (N° suivi : ${order.parcelNumber}). Livraison estimée sous 24h à 48h à ${order.customer.city}.`;
}

function CarteGriseSpecimen({ order }: { order: OrderRecord }) {
  return (
    <div className="w-full max-w-[440px] mx-auto rounded-lg border border-brass/70 bg-gradient-to-br from-ivory via-ivory-rose to-sand text-charcoal p-4 shadow-sm select-none">
      <div className="flex items-center justify-between border-b border-olive/30 pb-2 mb-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-olive">
            Royaume du Maroc · NARSA
          </p>
          <p className="text-xs font-extrabold tracking-tight">
            CERTIFICAT D’IMMATRICULATION (SPÉCIMEN)
          </p>
        </div>
        <div className="text-end">
          <p className="text-[11px] font-mono text-brass-text font-bold">
            Arrêté 640.26
          </p>
          <p className="text-[11px] text-stone">{order.id}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
        <div className="col-span-2 bg-white/80 rounded border border-sand-strong px-3 py-1.5 flex items-center justify-between">
          <span className="text-stone font-medium">N° Immatriculation :</span>
          <span className="font-mono text-sm font-extrabold tracking-wider text-charcoal" dir="ltr">
            {order.plate.number} | {order.plate.arabicLetter} | {order.plate.prefectureCode}
          </span>
        </div>
        <div>
          <span className="block text-[11px] uppercase text-stone">Titulaire</span>
          <span className="font-bold truncate block">{order.customer.fullName}</span>
        </div>
        <div>
          <span className="block text-[11px] uppercase text-stone">Ville / Préfecture</span>
          <span className="font-bold">{order.customer.city} ({order.plate.prefectureCode})</span>
        </div>
        <div>
          <span className="block text-[11px] uppercase text-stone">Catégorie</span>
          <span className="font-semibold">
            {order.isB2b
              ? 'Flotte B2B / W18'
              : order.plate.format === 'moto'
                ? 'Cyclomoteur / Moto'
                : 'Véhicule particulier'}
          </span>
        </div>
        <div>
          <span className="block text-[11px] uppercase text-stone">Fichier source</span>
          <span className="font-mono text-[11px] truncate block">{order.kycDocName}</span>
        </div>
      </div>

      <div className="mt-3 pt-2 border-t border-sand-strong/70 flex items-center justify-between text-[11px] text-stone">
        <span>Aperçu sécurisé — Filigrane BLAKTY KYC</span>
        <span className="font-mono font-bold text-brass-text">Spécimen démo (local)</span>
      </div>
    </div>
  );
}

export function AdminDashboard({
  orders,
  onUpdateOrders,
  transactions,
  onUpdateTransactions,
  pricingConfig,
  onUpdatePricing,
  auditLogs,
  onAddAuditLog,
  darkMode,
  onToggleDarkMode,
  onBackToStore,
  onCopy,
  onDownload,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Pipeline filters
  const [pipelineView, setPipelineView] = useState<PipelineView>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderTrackingStatus>('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  // Selected order drawer state
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [kycZoom, setKycZoom] = useState(100);
  const [checks, setChecks] = useState({
    readable: false,
    matching: false,
    valid: false,
  });
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState(REJECTION_REASONS[0]);
  const [shipCarrier, setShipCarrier] = useState<OrderRecord['carrier']>('Cathedis (Cat)');
  const [shipParcel, setShipParcel] = useState('');
  const [waTemplate, setWaTemplate] = useState<WhatsAppTemplateKey>('confirm');
  const [waDraft, setWaDraft] = useState('');

  // Dropshipping stock & supplier dispatch state
  const [stocks, setStocks] = useState<Record<string, number>>(() => ({
    'support-carbone-79': 28,
    'kit-rivets-29': 64,
    'cadre-inox-119': 14,
    'etui-cuir-cg-59': 22,
    'kit-led-89': 19,
    'adhesif-exterieur-39': 7,
  }));
  const [dispatchMap, setDispatchMap] = useState<Record<string, DispatchStatus>>({
    'BK-2026-8492::support-carbone-79': 'confirmed',
    'BK-2026-7914::etui-cuir-cg-59': 'sent',
    'BK-2026-6120::cadre-inox-119': 'confirmed',
    'BK-2026-9018::kit-rivets-29': 'pending',
    'BK-2026-8841::cadre-inox-119': 'pending',
  });

  // DB viewer tab
  const [dbTab, setDbTab] = useState<DbTab>('sql');

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  // KPIs
  const kpis = useMemo(() => {
    const todayOrders = orders.filter((o) => o.createdAt.startsWith('28/12/2026'));
    const pendingKyc = orders.filter((o) => o.status === 'received');
    const inProduction = orders.filter((o) => o.status === 'production');
    const readyToShip = orders.filter((o) => o.status === 'kyc_validated');
    const shipped = orders.filter(
      (o) => o.status === 'shipped' || o.status === 'delivered'
    );
    const rejected = orders.filter((o) => o.status === 'rejected');
    const revenue = orders
      .filter((o) => o.status !== 'rejected')
      .reduce((sum, o) => sum + o.totalDh, 0);
    const rejectionRate =
      orders.length > 0 ? Math.round((rejected.length / orders.length) * 100) : 0;

    return {
      todayCount: todayOrders.length,
      revenue,
      pendingKyc,
      inProduction: inProduction.length,
      readyToShip: readyToShip.length,
      shipped: shipped.length,
      rejectionRate,
      rejectedCount: rejected.length,
    };
  }, [orders]);

  const availableCities = useMemo(
    () => Array.from(new Set(orders.map((o) => o.customer.city))).sort(),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (cityFilter !== 'all' && o.customer.city !== cityFilter) return false;
      if (typeFilter === 'b2b' && !o.isB2b) return false;
      if (typeFilter === 'moto' && (o.isB2b || o.plate.format !== 'moto')) return false;
      if (typeFilter === 'voiture' && (o.isB2b || o.plate.format === 'moto')) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q) ||
        o.plate.number.includes(q) ||
        o.customer.whatsapp.includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter, cityFilter, typeFilter]);

  const supplierDispatches = useMemo(() => {
    const rows: Array<{
      key: string;
      orderId: string;
      orderStatus: OrderTrackingStatus;
      city: string;
      productName: string;
      supplierName: string;
      sku: string;
      carrier: string;
      status: DispatchStatus;
    }> = [];

    for (const order of orders) {
      if (order.status === 'rejected') continue;
      for (const accId of order.options.extraAccessoryIds) {
        const product = DROPSHIPPING_PRODUCTS.find((p) => p.id === accId);
        if (!product) continue;
        const key = `${order.id}::${product.id}`;
        rows.push({
          key,
          orderId: order.id,
          orderStatus: order.status,
          city: order.customer.city,
          productName: product.name,
          supplierName: product.supplier.name,
          sku: product.supplier.sku,
          carrier: product.supplier.carrier,
          status: dispatchMap[key] ?? 'pending',
        });
      }
    }
    return rows;
  }, [orders, dispatchMap]);

  function openOrderDrawer(order: OrderRecord) {
    setSelectedOrderId(order.id);
    setKycZoom(100);
    setShowRejectBox(false);
    setRejectReason(order.rejectionReason ?? REJECTION_REASONS[0]);
    setShipCarrier(order.carrier);
    setShipParcel(
      order.parcelNumber && order.parcelNumber !== 'EN-ATTENTE' && order.parcelNumber !== 'N/A'
        ? order.parcelNumber
        : `CAT-MA-${order.id.slice(-4)}9`
    );
    const allPrechecked = order.kycStatus === 'approuvé';
    setChecks({
      readable: allPrechecked,
      matching: allPrechecked,
      valid: allPrechecked,
    });
    const initialTpl: WhatsAppTemplateKey =
      order.status === 'rejected'
        ? 'reject'
        : order.status === 'shipped' || order.status === 'delivered'
          ? 'ship'
          : 'confirm';
    setWaTemplate(initialTpl);
    setWaDraft(buildWhatsAppTemplate(order, initialTpl, order.rejectionReason ?? REJECTION_REASONS[0]));
  }

  function handleSwitchWaTemplate(next: WhatsAppTemplateKey) {
    setWaTemplate(next);
    if (selectedOrder) {
      setWaDraft(buildWhatsAppTemplate(selectedOrder, next, rejectReason));
    }
  }

  function handleSetDocumentStatus(order: OrderRecord, nextStatus: DocumentVerificationStatus, reason?: string) {
    const nowIso = new Date().toISOString();
    const legacyKyc = mapDocumentStatusToLegacyKyc(nextStatus);
    onUpdateOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              documentStatus: nextStatus,
              kycStatus: legacyKyc,
              kycPreviewUrl: nextStatus === 'deleted' ? null : o.kycPreviewUrl,
              rejectionReason: nextStatus === 'rejected' || nextStatus === 'replacement_requested' ? reason : undefined,
              documentMeta: o.documentMeta
                ? {
                    ...o.documentMeta,
                    reviewedBy: 'Admin BLAKTY',
                    reviewedAt: nowIso,
                    deletedAt: nextStatus === 'deleted' ? nowIso : o.documentMeta.deletedAt,
                  }
                : undefined,
            }
          : o
      )
    );
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: `Statut document → ${DOCUMENT_STATUS_META[nextStatus].labelFr}`,
      target: order.id,
      details: reason ? `Motif : ${reason}` : `Transition explicite du justificatif vers « ${nextStatus} ».`,
      severity: nextStatus === 'verified' ? 'success' : nextStatus === 'rejected' ? 'danger' : 'warning',
    });
    onNotify(`${order.id} : document « ${DOCUMENT_STATUS_META[nextStatus].labelFr} »`);
  }

  function handleValidateAndProduce(order: OrderRecord) {
    const candidateVerified: OrderRecord = { ...order, documentStatus: 'verified', kycStatus: 'approuvé' };
    const gate = canEnterProduction(candidateVerified);
    if (!gate.allowed) {
      onNotify(gate.reason ?? 'Entrée en fabrication bloquée');
      return;
    }
    const nowIso = new Date().toISOString();
    onUpdateOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: 'production',
              kycStatus: 'approuvé',
              documentStatus: 'verified',
              rejectionReason: undefined,
              documentMeta: o.documentMeta
                ? { ...o.documentMeta, reviewedBy: 'Admin BLAKTY', reviewedAt: nowIso }
                : undefined,
              timeline: buildInitialTimeline(
                o.createdAt,
                'production',
                o.carrier,
                o.parcelNumber
              ),
            }
          : o
      )
    );
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Validation KYC → Fabrication',
      target: order.id,
      details: `Carte Grise explicitement vérifiée (statut verified). Plaque ${order.plate.number} | ${order.plate.arabicLetter} | ${order.plate.prefectureCode} lancée en gravure.`,
      severity: 'success',
    });
    setWaTemplate('confirm');
    setWaDraft(
      buildWhatsAppTemplate(
        { ...order, status: 'production', kycStatus: 'approuvé', documentStatus: 'verified' },
        'confirm',
        ''
      )
    );
    onNotify(`${order.id} validée et envoyée en gravure`);
  }

  function handleRejectOrder(order: OrderRecord) {
    onUpdateOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: 'rejected',
              kycStatus: 'rejeté',
              documentStatus: 'rejected',
              rejectionReason: rejectReason,
            }
          : o
      )
    );
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Rejet documentaire KYC',
      target: order.id,
      details: `Motif : ${rejectReason}`,
      severity: 'danger',
    });
    setShowRejectBox(false);
    setWaTemplate('reject');
    setWaDraft(
      buildWhatsAppTemplate(
        { ...order, status: 'rejected', documentStatus: 'rejected', rejectionReason: rejectReason },
        'reject',
        rejectReason
      )
    );
    onNotify(`${order.id} marquée non conforme`);
  }

  function handleShipOrder(order: OrderRecord) {
    const tracking = shipParcel.trim() || `CAT-MA-${order.id.slice(-4)}9`;
    const updated: OrderRecord = {
      ...order,
      status: 'shipped',
      carrier: shipCarrier,
      parcelNumber: tracking,
      timeline: buildInitialTimeline(order.createdAt, 'shipped', shipCarrier, tracking),
    };
    onUpdateOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Expédition confirmée',
      target: order.id,
      details: `Transporteur : ${shipCarrier} · N° colis : ${tracking}.`,
      severity: 'success',
    });
    setWaTemplate('ship');
    setWaDraft(buildWhatsAppTemplate(updated, 'ship', ''));
    onNotify(`${order.id} expédiée via ${shipCarrier}`);
  }

  function handleMarkDelivered(order: OrderRecord) {
    const updated: OrderRecord = {
      ...order,
      status: 'delivered',
      timeline: buildInitialTimeline(
        order.createdAt,
        'delivered',
        order.carrier,
        order.parcelNumber
      ),
    };
    onUpdateOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Livraison confirmée',
      target: order.id,
      details: `Remise effectuée à ${order.customer.city}. Purge KYC planifiée (Loi 09-08).`,
      severity: 'info',
    });
    onNotify(`${order.id} marquée livrée`);
  }

  function handleStockAdjust(productId: string, delta: number, productName: string) {
    setStocks((prev) => {
      const next = Math.max(0, (prev[productId] ?? 0) + delta);
      return { ...prev, [productId]: next };
    });
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Mise à jour stock',
      target: productId,
      details: `${delta > 0 ? '+' : ''}${delta} unité(s) sur « ${productName} ».`,
      severity: 'info',
    });
  }

  function handleDispatchSupplier(key: string, orderId: string, supplierName: string, sku: string) {
    const current = dispatchMap[key] ?? 'pending';
    const next: DispatchStatus = current === 'pending' ? 'sent' : 'confirmed';
    setDispatchMap((prev) => ({ ...prev, [key]: next }));
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: next === 'sent' ? 'Dispatch fournisseur' : 'Confirmation fournisseur',
      target: orderId,
      details: `${supplierName} · SKU ${sku} → statut ${next === 'sent' ? 'Transmis' : 'Confirmé'}.`,
      severity: 'success',
    });
    onNotify(`${sku} : ${next === 'sent' ? 'transmis à' : 'confirmé par'} ${supplierName}`);
  }

  function handlePurgeDeliveredKyc() {
    let purgedCount = 0;
    const nowIso = new Date().toISOString();
    onUpdateOrders((prev) =>
      prev.map((o) => {
        if (o.status === 'delivered' && resolveOrderDocumentStatus(o) !== 'deleted') {
          purgedCount += 1;
          return {
            ...o,
            kycPreviewUrl: null,
            kycStatus: 'purgé (Loi 09-08)',
            documentStatus: 'deleted',
            documentMeta: o.documentMeta ? { ...o.documentMeta, deletedAt: nowIso } : undefined,
          };
        }
        return o;
      })
    );
    if (purgedCount > 0) {
      onAddAuditLog({
        actor: 'DPO / Loi 09-08',
        action: 'Purge KYC livrées',
        target: `${purgedCount} dossier(s)`,
        details: 'Suppression locale des copies de Carte Grise des commandes livrées (statut → deleted).',
        severity: 'warning',
      });
      onNotify(`${purgedCount} Carte(s) Grise supprimée(s) (statut deleted)`);
    } else {
      onNotify('Aucun dossier livré restant à purger');
    }
  }

  function handleEncryptArchiveAll() {
    onAddAuditLog({
      actor: 'DPO / Loi 09-08',
      action: 'Contrôle politique chiffrement',
      target: 'Coffre cible',
      details: 'Mode MVP local : le chiffrement serveur AES-256 et la rotation des clés doivent être activés côté backend avant production.',
      severity: 'info',
    });
    onNotify('Politique chiffrement vérifiée (serveur privé requis en prod)');
  }

  function handleSinglePurge(order: OrderRecord) {
    const nowIso = new Date().toISOString();
    onUpdateOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              kycPreviewUrl: null,
              kycStatus: 'purgé (Loi 09-08)',
              documentStatus: 'deleted',
              documentMeta: o.documentMeta ? { ...o.documentMeta, deletedAt: nowIso } : undefined,
            }
          : o
      )
    );
    onAddAuditLog({
      actor: 'DPO / Loi 09-08',
      action: 'Purge manuelle KYC',
      target: order.id,
      details: 'Document Carte Grise effacé (statut → deleted).',
      severity: 'warning',
    });
    onNotify(`Justificatif de ${order.id} supprimé (statut deleted)`);
  }

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    badgeDanger?: boolean;
  }> = [
    { id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard },
    { id: 'pricing', label: 'Gestion des Prix', icon: Coins },
    {
      id: 'pipeline',
      label: 'Pipeline & KYC',
      icon: Kanban,
      badge: kpis.pendingKyc.length > 0 ? kpis.pendingKyc.length : undefined,
      badgeDanger: true,
    },
    {
      id: 'payments',
      label: 'Paiements',
      icon: CreditCard,
      badge: transactions.filter((t) => t.reconciliationStatus === 'mismatch').length || undefined,
      badgeDanger: true,
    },
    { id: 'eshop', label: 'E-Shop & Dropshipping', icon: Package },
    { id: 'security', label: 'Sécurité & Audit', icon: ShieldCheck },
    { id: 'database', label: 'Modèle BDD & API', icon: Database },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label ?? '';

  const dbPayload =
    dbTab === 'sql'
      ? {
          code: ADMIN_SQL_SCHEMA,
          filename: 'schema-blakty-postgresql.sql',
          mime: 'text/sql;charset=utf-8',
          label: 'PostgreSQL / Cloud SQL / Supabase',
        }
      : dbTab === 'firebase'
        ? {
            code: ADMIN_FIREBASE_SCHEMA,
            filename: 'firestore-blakty-kyc.rules',
            mime: 'text/plain;charset=utf-8',
            label: 'Firebase Firestore & Security Rules',
          }
        : {
            code: ADMIN_SHEETS_SCRIPT,
            filename: 'blakty-google-sheets-webhook.gs',
            mime: 'application/javascript;charset=utf-8',
            label: 'Google Sheets Apps Script',
          };

  return (
    <div className="min-h-screen flex bg-ivory dark:bg-walnut text-charcoal dark:text-ivory">
      {/* Sidebar Desktop 240px */}
      <aside className="hidden lg:flex lg:w-[240px] lg:shrink-0 flex-col bg-walnut text-ivory border-e border-brass/35 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-walnut-border flex items-center justify-between">
          <BlaktyCompactBadge variant="dark" className="h-8 w-auto" />
        </div>

        <div className="px-4 pt-5 pb-2">
          <p className="px-2 text-[11px] font-bold uppercase tracking-widest text-brass-pale">
            Back-Office Atelier
          </p>
        </div>

        <nav aria-label="Navigation Back-Office" className="flex-1 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full h-10 px-3 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-walnut-surface text-ivory border border-brass/55'
                    : 'text-sand-soft hover:bg-walnut-surface/70 hover:text-white border border-transparent'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-brass-pale' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums ${
                      item.badgeDanger
                        ? 'bg-burgundy text-white'
                        : 'bg-olive text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-walnut-border space-y-3">
          <div className="p-3 rounded-lg bg-walnut-surface border border-walnut-border text-[11px] space-y-1">
            <p className="font-bold text-ivory inline-flex items-center gap-1.5">
              <Lock className="h-3 w-3 text-olive-light" />
              Loi n° 09-08 active
            </p>
            <p className="text-sand-soft leading-snug">
              Coffre-fort KYC chiffré &amp; traçabilité d’audit locale.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full h-9 px-3 rounded-lg inline-flex items-center justify-center gap-2 text-xs font-semibold text-walnut bg-ivory hover:bg-sand-border transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour Boutique
          </button>
        </div>
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-walnut/70 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[260px] max-w-[82vw] bg-walnut text-ivory flex flex-col border-e border-brass/40 h-full">
            <div className="h-16 px-4 border-b border-walnut-border flex items-center justify-between">
              <BlaktyCompactBadge variant="dark" className="h-8 w-auto" />
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded hover:bg-walnut-surface focus-ring"
                aria-label="Fermer le menu admin"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full h-10 px-3 rounded-lg flex items-center justify-between text-xs font-semibold ${
                      active
                        ? 'bg-walnut-surface text-ivory border border-brass/55'
                        : 'text-sand-soft'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="px-1.5 py-0.5 rounded text-[11px] font-mono font-bold bg-burgundy text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-walnut-border">
              <button
                type="button"
                onClick={onBackToStore}
                className="w-full h-10 rounded-lg inline-flex items-center justify-center gap-2 text-xs font-semibold text-walnut bg-ivory"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Retour Boutique
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Breadcrumb Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/95 dark:bg-walnut/95 backdrop-blur border-b border-sand-border dark:border-walnut-border flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Ouvrir la navigation admin"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-sand-strong dark:border-walnut-border"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-stone dark:text-sand-soft truncate">
                BLAKTY Back-Office <span className="mx-1 text-brass">/</span>{' '}
                <span className="text-charcoal dark:text-ivory font-semibold">
                  {activeNavLabel}
                </span>
              </p>
              <h1 className="text-sm sm:text-base font-bold truncate">
                Administration Homologation &amp; Atelier
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Mode clair ivoire' : 'Mode Nuit Impériale'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut-surface text-charcoal dark:text-brass-pale"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="h-9 px-3.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut-surface hover:border-olive"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Retour Boutique</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {/* ALERT BANNER */}
          {kpis.pendingKyc.length > 0 && (
            <div className="rounded-xl border border-burgundy/35 bg-burgundy/8 dark:bg-burgundy/15 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-burgundy dark:text-alert-soft shrink-0 mt-0.5 sm:mt-0" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-burgundy-dark dark:text-alert-soft">
                    Nouvelle commande à valider (Carte grise en attente)
                  </p>
                  <p className="text-stone dark:text-sand text-xs mt-0.5">
                    {kpis.pendingKyc.length} dossier(s) en attente de contrôle conformité Arrêté n° 640.26 (
                    {kpis.pendingKyc.map((o) => o.id).join(', ')}).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('pipeline');
                  openOrderDrawer(kpis.pendingKyc[0]);
                }}
                className="h-9 px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
              >
                Traiter maintenant
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
                {[
                  {
                    label: 'Commandes du jour',
                    value: `${kpis.todayCount}`,
                    sub: 'Reçues ce jour',
                    accent: 'text-charcoal dark:text-ivory',
                  },
                  {
                    label: 'Revenu estimé',
                    value: `${kpis.revenue.toLocaleString('fr-FR')} DH`,
                    sub: 'Hors dossiers rejetés',
                    accent: 'text-olive dark:text-olive-light',
                  },
                  {
                    label: 'En attente KYC',
                    value: `${kpis.pendingKyc.length}`,
                    sub: 'À contrôler',
                    accent: 'text-brass-text dark:text-brass-pale',
                  },
                  {
                    label: 'En gravure',
                    value: `${kpis.inProduction}`,
                    sub: 'Atelier actif',
                    accent: 'text-olive dark:text-olive-light',
                  },
                  {
                    label: 'Prêtes à expédier',
                    value: `${kpis.readyToShip}`,
                    sub: 'CG validée',
                    accent: 'text-brass-text dark:text-brass-pale',
                  },
                  {
                    label: 'Expédiées / Livrées',
                    value: `${kpis.shipped}`,
                    sub: 'Réseau transport',
                    accent: 'text-terracotta dark:text-terracotta-pale',
                  },
                  {
                    label: 'Taux rejet CG',
                    value: `${kpis.rejectionRate} %`,
                    sub: `${kpis.rejectedCount} dossier(s)`,
                    accent: 'text-burgundy dark:text-alert-soft',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex flex-col justify-between gap-2"
                  >
                    <p className="text-[11px] font-semibold text-stone dark:text-sand-soft">
                      {kpi.label}
                    </p>
                    <p className={`text-xl font-extrabold font-mono tabular-nums ${kpi.accent}`}>
                      {kpi.value}
                    </p>
                    <p className="text-[11px] text-stone dark:text-sand-soft">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Action Queue Table */}
                <div className="xl:col-span-8 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
                  <div className="px-5 py-4 border-b border-sand-border dark:border-walnut-border flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold">File prioritaire atelier &amp; KYC</h2>
                      <p className="text-xs text-stone dark:text-sand-soft">
                        Cliquez sur un dossier pour inspecter la Carte Grise ou notifier sur WhatsApp.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('pipeline')}
                      className="text-xs font-semibold text-olive dark:text-olive-light underline underline-offset-4 whitespace-nowrap"
                    >
                      Tout voir ({orders.length})
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px] sm:text-xs text-start">
                      <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">Commande</th>
                          <th className="px-2.5 py-2.5 font-semibold">Client</th>
                          <th className="px-2.5 py-2.5 font-semibold">Plaque</th>
                          <th className="px-2.5 py-2.5 font-semibold">Statut</th>
                          <th className="px-2.5 py-2.5 font-semibold text-end">Montant</th>
                          <th className="px-3 py-2.5 font-semibold text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand dark:divide-walnut-border">
                        {orders.slice(0, 6).map((o) => (
                          <tr
                            key={o.id}
                            className="hover:bg-ivory dark:hover:bg-walnut/60 transition-colors"
                          >
                            <td className="px-3 py-2.5 font-mono font-bold whitespace-nowrap">
                              <span className="block leading-tight">{o.id}</span>
                              {o.isB2b && (
                                <span className="mt-0.5 inline-flex items-center px-1 py-0.5 rounded text-[11px] font-sans font-bold bg-walnut text-brass-pale dark:bg-ivory dark:text-walnut">
                                  B2B
                                </span>
                              )}
                            </td>
                            <td className="px-2.5 py-2.5 max-w-[140px]">
                              <p className="font-semibold truncate">{o.customer.fullName}</p>
                              <p className="text-[11px] text-stone dark:text-sand-soft truncate">
                                {o.customer.city}
                              </p>
                            </td>
                            <td className="px-2.5 py-2.5 font-mono whitespace-nowrap" dir="ltr">
                              {o.plate.number} | {o.plate.arabicLetter} | {o.plate.prefectureCode}
                            </td>
                            <td className="px-2.5 py-2.5 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${STATUS_META[o.status].badgeClass}`}
                              >
                                {STATUS_META[o.status].short}
                              </span>
                            </td>
                            <td className="px-2.5 py-2.5 text-end font-mono font-bold tabular-nums whitespace-nowrap">
                              {o.totalDh} DH
                            </td>
                            <td className="px-3 py-2.5 text-end whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openOrderDrawer(o)}
                                className="px-2.5 py-1 rounded-md border border-sand-strong dark:border-walnut-border hover:border-olive font-semibold text-olive dark:text-olive-light whitespace-nowrap"
                              >
                                Traiter
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recent Audit Trail */}
                <div className="xl:col-span-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold">Dernières actions d’audit</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('security')}
                      className="text-xs font-semibold text-brass-text dark:text-brass-pale underline underline-offset-4"
                    >
                      Journal complet
                    </button>
                  </div>
                  <div className="space-y-3">
                    {auditLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">{log.action}</span>
                          <span className="font-mono text-[11px] text-stone dark:text-sand-soft">
                            {log.target}
                          </span>
                        </div>
                        <p className="text-stone dark:text-sand-soft leading-snug">
                          {log.details}
                        </p>
                        <p className="text-[11px] text-brass-text dark:text-brass-pale font-mono">
                          {log.timestamp} · {log.actor}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PIPELINE & KYC */}
          {activeTab === 'pipeline' && (
            <div className="space-y-5">
              {/* Filter Bar */}
              <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1">
                  <div className="relative">
                    <Search className="h-4 w-4 text-brass-text absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Rechercher ID, client, plaque..."
                      className="w-full h-10 ps-9 pe-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
                    />
                  </div>

                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'all' | OrderTrackingStatus)
                    }
                    className="h-10 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="received">Nouvelle / CG en attente</option>
                    <option value="kyc_validated">CG Validée</option>
                    <option value="production">Validée / En fabrication</option>
                    <option value="shipped">Expédiée</option>
                    <option value="delivered">Livrée</option>
                    <option value="rejected">Rejetée / Non conforme</option>
                  </select>

                  <select
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    className="h-10 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  >
                    <option value="all">Toutes les villes</option>
                    {availableCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                    className="h-10 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  >
                    <option value="all">Tous les types</option>
                    <option value="voiture">Voiture</option>
                    <option value="moto">Moto</option>
                    <option value="b2b">Pro B2B</option>
                  </select>
                </div>

                <div className="inline-flex p-1 rounded-lg bg-sand dark:bg-walnut border border-sand-border dark:border-walnut-border self-start xl:self-auto">
                  <button
                    type="button"
                    onClick={() => setPipelineView('table')}
                    className={`h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-xs font-semibold ${
                      pipelineView === 'table'
                        ? 'bg-white dark:bg-walnut-surface text-olive dark:text-olive-light shadow-sm'
                        : 'text-stone dark:text-sand-soft'
                    }`}
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    Tableau
                  </button>
                  <button
                    type="button"
                    onClick={() => setPipelineView('kanban')}
                    className={`h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-xs font-semibold ${
                      pipelineView === 'kanban'
                        ? 'bg-white dark:bg-walnut-surface text-olive dark:text-olive-light shadow-sm'
                        : 'text-stone dark:text-sand-soft'
                    }`}
                  >
                    <Kanban className="h-3.5 w-3.5" />
                    Kanban
                  </button>
                </div>
              </div>

              {pipelineView === 'table' ? (
                <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
                        <tr>
                          <th className="px-4 py-3 font-semibold">ID</th>
                          <th className="px-4 py-3 font-semibold">Client &amp; Ville</th>
                          <th className="px-4 py-3 font-semibold">Plaque</th>
                          <th className="px-4 py-3 font-semibold">Type</th>
                          <th className="px-4 py-3 font-semibold">KYC CG</th>
                          <th className="px-4 py-3 font-semibold">Statut</th>
                          <th className="px-4 py-3 font-semibold text-end">Total</th>
                          <th className="px-4 py-3 font-semibold text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand dark:divide-walnut-border">
                        {filteredOrders.map((o) => (
                          <tr
                            key={o.id}
                            className="hover:bg-ivory dark:hover:bg-walnut/60"
                          >
                            <td className="px-4 py-3.5 font-mono font-bold whitespace-nowrap">
                              {o.id}
                              <span className="block font-sans text-[11px] font-normal text-stone dark:text-sand-soft">
                                {o.createdAt}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold">{o.customer.fullName}</p>
                              <p className="text-[11px] text-stone dark:text-sand-soft">
                                {o.customer.city} · {o.customer.whatsapp}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 font-mono font-semibold whitespace-nowrap" dir="ltr">
                              {o.plate.number} | {o.plate.arabicLetter} | {o.plate.prefectureCode}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium">
                                {o.isB2b && <Building2 className="h-3 w-3 text-brass-text" />}
                                {getOrderTypeLabel(o)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span
                                className={`text-[11px] font-semibold ${
                                  o.kycStatus === 'rejeté'
                                    ? 'text-burgundy'
                                    : o.kycStatus === 'approuvé'
                                      ? 'text-olive dark:text-olive-light'
                                      : 'text-brass-text dark:text-brass-pale'
                                }`}
                              >
                                {o.kycStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${STATUS_META[o.status].badgeClass}`}
                              >
                                {STATUS_META[o.status].short}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-end font-mono font-bold tabular-nums whitespace-nowrap">
                              {o.totalDh} DH
                            </td>
                            <td className="px-4 py-3.5 text-end whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openOrderDrawer(o)}
                                className="px-3 py-1.5 rounded-lg bg-olive hover:bg-olive-dark text-white text-[11px] font-semibold"
                              >
                                Traiter
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredOrders.length === 0 && (
                          <tr>
                            <td colSpan={8} className="px-4 py-10 text-center text-stone">
                              Aucune commande ne correspond à ces filtres.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto pb-2">
                  <div className="grid grid-flow-col auto-cols-[260px] gap-3">
                    {KANBAN_ORDER.map((colStatus) => {
                      const colOrders = filteredOrders.filter(
                        (o) => o.status === colStatus
                      );
                      return (
                        <div
                          key={colStatus}
                          className={`rounded-xl bg-sand/75 dark:bg-walnut border border-sand-border dark:border-walnut-border border-t-4 ${STATUS_META[colStatus].borderClass} p-3 flex flex-col gap-2.5 min-h-[260px]`}
                        >
                          <div className="flex items-center justify-between px-1">
                            <h3 className="text-xs font-bold">
                              {STATUS_META[colStatus].short}
                            </h3>
                            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border tabular-nums">
                              {colOrders.length}
                            </span>
                          </div>
                          {colOrders.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => openOrderDrawer(o)}
                              className="w-full text-start p-3 rounded-lg bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border hover:border-olive transition-colors space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs font-bold">
                                  {o.id}
                                </span>
                                <span className="font-mono text-xs font-bold text-burgundy tabular-nums">
                                  {o.totalDh} DH
                                </span>
                              </div>
                              <p className="text-xs font-semibold truncate">
                                {o.customer.fullName}
                              </p>
                              <p
                                className="font-mono text-[11px] bg-ivory dark:bg-walnut px-2 py-1 rounded border border-sand-border dark:border-walnut-border text-center"
                                dir="ltr"
                              >
                                {o.plate.number} | {o.plate.arabicLetter} | {o.plate.prefectureCode}
                              </p>
                              <div className="flex items-center justify-between text-[11px] text-stone dark:text-sand-soft">
                                <span>{o.customer.city}</span>
                                <span>{getOrderTypeLabel(o)}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: E-SHOP & DROPSHIPPING */}
          {activeTab === 'eshop' && (
            <div className="space-y-6">
              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
                <div className="px-5 py-4 border-b border-sand-border dark:border-walnut-border">
                  <h2 className="text-sm font-bold">Catalogue &amp; Disponibilités (MVP)</h2>
                  <p className="text-xs text-stone dark:text-sand-soft">
                    Aperçu des {DROPSHIPPING_PRODUCTS.length} références (6 catégories). Les prix sont pilotés depuis l’onglet Gestion des Prix. Les fournisseurs ne sont pas encore contractualisés.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Produit / SKU</th>
                        <th className="px-4 py-3 font-semibold">Catégorie / Sourcing</th>
                        <th className="px-4 py-3 font-semibold">Prix TTC</th>
                        <th className="px-4 py-3 font-semibold">Statut</th>
                        <th className="px-4 py-3 font-semibold text-end">Stock démo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand dark:divide-walnut-border">
                      {DROPSHIPPING_PRODUCTS.map((p) => {
                        const qty = p.availability === 'planned' ? 0 : (stocks[p.id] ?? 0);
                        const livePrice = getManagedPrice(pricingConfig, p.id, p.priceDh);
                        const stockBadge =
                          p.availability === 'planned'
                            ? 'bg-sand text-stone dark:bg-walnut dark:text-sand-soft border-sand-strong'
                            : qty === 0
                              ? 'bg-burgundy/12 text-burgundy border-burgundy/30'
                              : qty <= 10
                                ? 'bg-brass/18 text-brass-text dark:text-brass-pale border-brass/40'
                                : 'bg-olive/12 text-olive dark:text-olive-light border-olive/35';
                        return (
                          <tr key={p.id}>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold">{p.name}</p>
                              <p className="font-mono text-[11px] text-stone dark:text-sand-soft">
                                {p.supplier.sku}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold">{p.category}</p>
                              <p className="text-[11px] text-stone dark:text-sand-soft">
                                {p.supplier.name}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 font-mono font-bold tabular-nums whitespace-nowrap">
                              {p.availability === 'planned' ? `Est. ${livePrice} DH` : `${livePrice} DH`}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${stockBadge}`}
                              >
                                {p.availability === 'planned'
                                  ? 'Catalogue prévu'
                                  : qty === 0
                                    ? 'Rupture'
                                    : qty <= 10
                                      ? 'Stock limité'
                                      : 'Disponible (démo)'}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-end whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleStockAdjust(p.id, -1, p.name)}
                                  className="h-7 w-7 rounded border border-sand-strong dark:border-walnut-border hover:border-burgundy font-bold"
                                >
                                  -
                                </button>
                                <span className="w-8 text-center font-mono font-bold tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleStockAdjust(p.id, 1, p.name)}
                                  className="h-7 w-7 rounded border border-sand-strong dark:border-walnut-border hover:border-olive font-bold"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
                <div className="px-5 py-4 border-b border-sand-border dark:border-walnut-border">
                  <h2 className="text-sm font-bold">Dispatch Logistique Fournisseurs Dropshipping</h2>
                  <p className="text-xs text-stone dark:text-sand-soft">
                    Transmettez chaque ligne d’accessoire au hub partenaire et tracez l’action dans le journal d’audit.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Commande</th>
                        <th className="px-4 py-3 font-semibold">Accessoire</th>
                        <th className="px-4 py-3 font-semibold">Fournisseur</th>
                        <th className="px-4 py-3 font-semibold">Transporteur</th>
                        <th className="px-4 py-3 font-semibold">Statut dispatch</th>
                        <th className="px-4 py-3 font-semibold text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand dark:divide-walnut-border">
                      {supplierDispatches.map((row) => (
                        <tr key={row.key}>
                          <td className="px-4 py-3 font-mono font-bold whitespace-nowrap">
                            {row.orderId}
                            <span className="block font-sans font-normal text-[11px] text-stone dark:text-sand-soft">
                              {row.city}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold">{row.productName}</p>
                            <p className="font-mono text-[11px] text-stone dark:text-sand-soft">
                              {row.sku}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-medium whitespace-nowrap">
                            {row.supplierName}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">{row.carrier}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                row.status === 'confirmed'
                                  ? 'bg-olive/12 text-olive dark:text-olive-light border-olive/35'
                                  : row.status === 'sent'
                                    ? 'bg-brass/15 text-brass-text dark:text-brass-pale border-brass/40'
                                    : 'bg-brass/18 text-brass-text dark:text-brass-pale border-brass/40'
                              }`}
                            >
                              {row.status === 'confirmed'
                                ? 'Confirmé fournisseur'
                                : row.status === 'sent'
                                  ? 'Transmis'
                                  : 'En attente'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-end whitespace-nowrap">
                            {row.status === 'confirmed' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-olive dark:text-olive-light">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Prêt
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDispatchSupplier(
                                    row.key,
                                    row.orderId,
                                    row.supplierName,
                                    row.sku
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-olive hover:bg-olive-dark text-white text-[11px] font-semibold"
                              >
                                <Send className="h-3 w-3" />
                                {row.status === 'pending'
                                  ? 'Dispatcher au fournisseur'
                                  : 'Marquer confirmé'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY & AUDIT (LOI 09-08) */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-white dark:bg-walnut-surface border border-brass/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold inline-flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-olive dark:text-olive-light" />
                    Conformité Données Personnelles — Loi n° 09-08 (CNDP Maroc)
                  </h2>
                  <p className="text-xs text-stone dark:text-sand-soft max-w-2xl">
                    Les copies numériques de Carte Grise doivent être chiffrées au repos (AES-256) et purgées dès clôture de la livraison.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleEncryptArchiveAll}
                    className="h-10 px-4 rounded-lg border border-olive/40 bg-olive/10 text-olive dark:text-olive-light text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-olive/20"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archiver chiffré (AES-256)
                  </button>
                  <button
                    type="button"
                    onClick={handlePurgeDeliveredKyc}
                    className="h-10 px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Purger les CG livrées
                  </button>
                </div>
              </div>

              {/* Retention table */}
              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
                <div className="px-5 py-4 border-b border-sand-border dark:border-walnut-border">
                  <h3 className="text-sm font-bold">Rétention des justificatifs KYC</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Commande</th>
                        <th className="px-4 py-3 font-semibold">Fichier</th>
                        <th className="px-4 py-3 font-semibold">Statut Commande</th>
                        <th className="px-4 py-3 font-semibold">Chiffrement</th>
                        <th className="px-4 py-3 font-semibold">Statut KYC</th>
                        <th className="px-4 py-3 font-semibold text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand dark:divide-walnut-border">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3 font-mono font-bold">{o.id}</td>
                          <td className="px-4 py-3 font-mono text-[11px]">{o.kycDocName}</td>
                          <td className="px-4 py-3">{STATUS_META[o.status].short}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                o.kycEncrypted
                                  ? 'text-olive dark:text-olive-light'
                                  : 'text-brass-text'
                              }`}
                            >
                              <Lock className="h-3 w-3" />
                              {o.kycEncrypted ? 'AES-256 actif' : 'À chiffrer'}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold">{o.kycStatus}</td>
                          <td className="px-4 py-3 text-end">
                            {o.kycStatus === 'purgé (Loi 09-08)' ? (
                              <span className="text-[11px] text-stone">Supprimé</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSinglePurge(o)}
                                className="px-2.5 py-1 rounded border border-burgundy/35 text-burgundy hover:bg-burgundy/10 text-[11px] font-semibold"
                              >
                                Purger CG
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Audit Trail */}
              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
                <div className="px-5 py-4 border-b border-sand-border dark:border-walnut-border">
                  <h3 className="text-sm font-bold">Historique d’audit complet</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Horodatage</th>
                        <th className="px-4 py-3 font-semibold">Opérateur</th>
                        <th className="px-4 py-3 font-semibold">Action</th>
                        <th className="px-4 py-3 font-semibold">Cible</th>
                        <th className="px-4 py-3 font-semibold">Détails</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand dark:divide-walnut-border">
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="px-4 py-3 font-mono whitespace-nowrap text-[11px]">
                            {log.timestamp}
                          </td>
                          <td className="px-4 py-3 font-semibold whitespace-nowrap">
                            {log.actor}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                log.severity === 'danger'
                                  ? 'bg-burgundy/12 text-burgundy border-burgundy/30'
                                  : log.severity === 'success'
                                    ? 'bg-olive/12 text-olive dark:text-olive-light border-olive/35'
                                    : log.severity === 'warning'
                                      ? 'bg-brass/18 text-brass-text dark:text-brass-pale border-brass/40'
                                      : 'bg-sand dark:bg-walnut text-stone dark:text-sand-soft border-sand-strong dark:border-walnut-border'
                              }`}
                            >
                              {log.action}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono whitespace-nowrap">
                            {log.target}
                          </td>
                          <td className="px-4 py-3 text-stone dark:text-sand-soft">
                            {log.details}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <AdminPaymentsPanel
              transactions={transactions}
              orders={orders}
              onUpdateTransactions={onUpdateTransactions}
              onUpdateOrders={onUpdateOrders}
              onAddAuditLog={onAddAuditLog}
              onDownload={onDownload}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'pricing' && (
            <AdminPricingPanel
              pricingConfig={pricingConfig}
              onSavePricing={onUpdatePricing}
              onAddAuditLog={onAddAuditLog}
              onNotify={onNotify}
            />
          )}

          {/* TAB 5: DATABASE MODELS & INTEGRATIONS */}
          {activeTab === 'database' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex p-1 rounded-lg bg-sand dark:bg-walnut border border-sand-border dark:border-walnut-border">
                  {([
                    { id: 'sql' as const, label: 'SQL (PostgreSQL)' },
                    { id: 'firebase' as const, label: 'Firebase Firestore + Rules' },
                    { id: 'sheets' as const, label: 'Google Sheets Apps Script' },
                  ]).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDbTab(t.id)}
                      className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap ${
                        dbTab === t.id
                          ? 'bg-white dark:bg-walnut-surface text-olive dark:text-olive-light shadow-sm'
                          : 'text-stone dark:text-sand-soft'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onCopy(dbPayload.code, `${dbPayload.label} copié`)}
                    className="h-9 px-3.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:border-olive"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copier
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDownload(dbPayload.code, dbPayload.filename, dbPayload.mime)
                    }
                    className="h-9 px-3.5 rounded-lg bg-olive hover:bg-olive-dark text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Télécharger
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-walnut-border bg-walnut overflow-hidden">
                <div className="px-5 py-3 border-b border-walnut-border flex items-center justify-between text-xs font-mono text-brass-pale">
                  <span>{dbPayload.filename}</span>
                  <span className="text-sand-soft">{dbPayload.label}</span>
                </div>
                <pre className="p-5 overflow-x-auto code-scroll text-xs font-mono text-ivory-sage leading-relaxed max-h-[560px]">
                  <code>{dbPayload.code}</code>
                </pre>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ORDER PROCESSING DRAWER */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Traitement de la commande ${selectedOrder.id}`}
        >
          <div
            className="fixed inset-0 bg-walnut/65 backdrop-blur-sm"
            onClick={() => setSelectedOrderId(null)}
          />
          <div className="relative z-10 w-full max-w-[640px] h-full bg-ivory dark:bg-walnut border-s border-brass/50 flex flex-col shadow-2xl">
            {/* Drawer Header */}
            <div className="px-6 py-4 bg-white dark:bg-walnut-surface border-b border-sand-border dark:border-walnut-border flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-mono text-lg font-extrabold">
                    {selectedOrder.id}
                  </h2>
                  <span
                    className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${STATUS_META[selectedOrder.status].badgeClass}`}
                  >
                    {STATUS_META[selectedOrder.status].label}
                  </span>
                </div>
                <p className="text-xs text-stone dark:text-sand-soft mt-0.5">
                  Créée le {selectedOrder.createdAt} · {getOrderTypeLabel(selectedOrder)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Fermer la fiche commande"
                className="p-2 rounded-lg hover:bg-sand dark:hover:bg-walnut"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Customer & Plate */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-1.5 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brass-text dark:text-brass-pale">
                    Données Client
                  </p>
                  <p className="text-sm font-bold">{selectedOrder.customer.fullName}</p>
                  <p className="text-stone dark:text-sand-soft">
                    {selectedOrder.customer.address}, <strong>{selectedOrder.customer.city}</strong>
                  </p>
                  <p className="font-mono font-bold pt-1">
                    {selectedOrder.customer.whatsapp}
                  </p>
                  <a
                    href={`https://wa.me/${formatWaPhone(selectedOrder.customer.whatsapp)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-olive dark:text-olive-light font-semibold underline underline-offset-4 pt-0.5"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Ouvrir chat WhatsApp direct
                  </a>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex flex-col justify-between gap-2 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brass-text dark:text-brass-pale">
                    Aperçu Exact de la Plaque
                  </p>
                  <div className="w-full max-w-[260px]">
                    <PlateSvgRenderer config={selectedOrder.plate} compact />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono font-bold" dir="ltr">
                      {selectedOrder.plate.number} | {selectedOrder.plate.arabicLetter} | {selectedOrder.plate.prefectureCode}
                    </span>
                    <span className="font-mono font-extrabold text-burgundy tabular-nums">
                      {selectedOrder.totalDh} DH
                    </span>
                  </div>
                  {(selectedOrder.orderReason || selectedOrder.installationRequested || selectedOrder.priceSnapshot) && (
                    <div className="pt-2 border-t border-sand dark:border-walnut-border space-y-1 text-[11px] text-stone dark:text-sand-soft">
                      {selectedOrder.orderReason && (
                        <p>Motif : <strong className="text-charcoal dark:text-ivory">{selectedOrder.orderReason}</strong></p>
                      )}
                      {selectedOrder.installationRequested && (
                        <p>Option pose : <strong className="text-olive dark:text-olive-light">Oujda confirmée (+{selectedOrder.priceSnapshot?.installationFeeDh ?? 40} DH)</strong></p>
                      )}
                      {selectedOrder.priceSnapshot && (
                        <p className="font-mono text-[11px]">
                          Snapshot v.{selectedOrder.priceSnapshot.pricingEffectiveDate} · Plaques {selectedOrder.priceSnapshot.plateSubtotalDh} DH · Livr. {selectedOrder.priceSnapshot.deliveryFeeDh} DH{selectedOrder.priceSnapshot.discountDh > 0 ? ` · Remise -${selectedOrder.priceSnapshot.discountDh} DH` : ''}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Coffre-fort KYC */}
              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-brass/50 overflow-hidden">
                <div className="px-4 py-3 border-b border-sand-border dark:border-walnut-border flex flex-wrap items-center justify-between gap-2 bg-sand/60 dark:bg-walnut/60">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <FileCheck2 className="h-4 w-4 text-olive dark:text-olive-light" />
                    <span>Coffre-fort documentaire KYC — {selectedOrder.kycDocName}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setKycZoom((z) => Math.max(75, z - 25))}
                      aria-label="Réduire le zoom"
                      className="p-1 rounded border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-1.5 font-mono text-[11px] font-bold tabular-nums w-11 text-center">
                      {kycZoom}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setKycZoom((z) => Math.min(150, z + 25))}
                      aria-label="Agrandir le zoom"
                      className="p-1 rounded border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-ivory dark:bg-walnut overflow-auto max-h-[300px]">
                  <div
                    className="origin-top-left transition-transform duration-150"
                    style={{ width: `${kycZoom}%` }}
                  >
                    {selectedOrder.kycStatus === 'purgé (Loi 09-08)' ? (
                      <div className="p-8 rounded-lg border border-dashed border-sand-strong dark:border-walnut-border text-center text-xs text-stone dark:text-sand-soft space-y-1">
                        <Lock className="h-6 w-6 mx-auto text-brass-text" />
                        <p className="font-bold">Justificatif purgé conformément à la Loi n° 09-08</p>
                        <p>L’empreinte de validation est conservée dans le journal d’audit.</p>
                      </div>
                    ) : selectedOrder.kycPreviewUrl ? (
                      <img
                        src={selectedOrder.kycPreviewUrl}
                        alt={`Carte Grise de ${selectedOrder.id}`}
                        className="w-full h-auto rounded-lg border border-sand-strong object-contain"
                      />
                    ) : (
                      <CarteGriseSpecimen order={selectedOrder} />
                    )}
                  </div>
                </div>

                {/* Compliance checklist */}
                <div className="p-4 border-t border-sand-border dark:border-walnut-border space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold inline-flex items-center gap-1.5">
                      <ClipboardCheck className="h-4 w-4 text-brass-text" />
                      Contrôle de conformité Arrêté n° 640.26
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setChecks({ readable: true, matching: true, valid: true });
                        onNotify('Points de conformité Arrêté 640.26 vérifiés');
                      }}
                      className="text-[11px] font-semibold text-olive dark:text-olive-light underline underline-offset-4"
                    >
                      Vérifier la conformité Arrêté 640.26
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    {([
                      { key: 'readable' as const, label: 'Image nette & lisible' },
                      { key: 'matching' as const, label: 'Numéro concordant' },
                      { key: 'valid' as const, label: 'Document valide' },
                    ]).map((c) => (
                      <label
                        key={c.key}
                        className="flex items-center gap-2 p-2 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checks[c.key]}
                          onChange={(e) =>
                            setChecks((prev) => ({
                              ...prev,
                              [c.key]: e.target.checked,
                            }))
                          }
                          className="rounded border-sand-strong text-olive focus:ring-olive"
                        />
                        <span>{c.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Workflow Actions */}
              <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-brass-text dark:text-brass-pale">
                    Décision &amp; Pilotage Atelier
                  </p>
                  {(() => {
                    const ds = resolveOrderDocumentStatus(selectedOrder);
                    return (
                      <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${DOCUMENT_STATUS_META[ds].badgeClass}`}>
                        Document : {DOCUMENT_STATUS_META[ds].labelFr}
                      </span>
                    );
                  })()}
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleSetDocumentStatus(selectedOrder, 'under_review')}
                    className="h-8 px-3 rounded border border-terracotta/40 text-terracotta dark:text-terracotta-pale font-semibold hover:bg-terracotta/10"
                  >
                    Passer en cours de vérification
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetDocumentStatus(selectedOrder, 'replacement_requested', 'Document à remplacer (plus lisible)')}
                    className="h-8 px-3 rounded border border-brass/45 text-brass-text dark:text-brass-pale font-semibold hover:bg-brass/10"
                  >
                    Demander remplacement
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetDocumentStatus(selectedOrder, 'deleted', 'Purge manuelle demandée')}
                    className="h-8 px-3 rounded border border-sand-strong text-stone dark:text-sand-soft font-semibold hover:bg-sand dark:hover:bg-walnut"
                  >
                    Supprimer (purge)
                  </button>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleValidateAndProduce(selectedOrder)}
                    className="flex-1 min-w-[220px] h-10 px-4 rounded-lg bg-olive hover:bg-olive-dark text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Vérifier &amp; Lancer fabrication
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRejectBox((v) => !v)}
                    className="h-10 px-4 rounded-lg border border-burgundy/45 text-burgundy dark:text-alert-soft hover:bg-burgundy/10 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <FileX2 className="h-4 w-4" />
                    Rejeter
                  </button>
                </div>

                {showRejectBox && (
                  <div className="p-3.5 rounded-lg border border-burgundy/35 bg-burgundy/8 space-y-2.5">
                    <label className="block text-xs font-semibold text-burgundy-dark dark:text-alert-soft">
                      Motif du rejet documentaire
                    </label>
                    <select
                      value={rejectReason}
                      onChange={(e) => {
                        setRejectReason(e.target.value);
                        if (waTemplate === 'reject') {
                          setWaDraft(
                            buildWhatsAppTemplate(
                              selectedOrder,
                              'reject',
                              e.target.value
                            )
                          );
                        }
                      }}
                      className="w-full h-10 px-3 text-xs rounded-lg border border-burgundy/40 bg-white dark:bg-walnut"
                    >
                      {REJECTION_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRejectOrder(selectedOrder)}
                      className="h-9 px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-white text-xs font-semibold"
                    >
                      Confirmer le rejet KYC
                    </button>
                  </div>
                )}

                <div className="pt-3 border-t border-sand dark:border-walnut-border space-y-2.5">
                  <p className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5 text-terracotta dark:text-terracotta-pale" />
                    Expédition &amp; Livraison
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={shipCarrier}
                      onChange={(e) =>
                        setShipCarrier(e.target.value as OrderRecord['carrier'])
                      }
                      className="h-9 px-2.5 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                    >
                      <option value="Cathedis (Cat)">Cathedis (Cat)</option>
                      <option value="AMANA">AMANA</option>
                      <option value="Lux Livraison">Lux Livraison</option>
                    </select>
                    <input
                      type="text"
                      value={shipParcel}
                      onChange={(e) => setShipParcel(e.target.value)}
                      placeholder="N° de suivi colis"
                      className="h-9 px-3 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleShipOrder(selectedOrder)}
                      className="h-9 px-4 rounded-lg bg-walnut dark:bg-ivory text-ivory dark:text-walnut text-xs font-semibold"
                    >
                      Marquer Expédiée
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMarkDelivered(selectedOrder)}
                      className="h-9 px-4 rounded-lg border border-olive/40 text-olive dark:text-olive-light text-xs font-semibold"
                    >
                      Marquer Livrée
                    </button>
                  </div>
                </div>
              </div>

              {/* WhatsApp Automation */}
              <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-olive/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold inline-flex items-center gap-1.5 text-olive dark:text-olive-light">
                    <MessageCircle className="h-4 w-4" />
                    Automatisation WhatsApp API
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      { id: 'confirm' as const, label: 'Confirmation' },
                      { id: 'reject' as const, label: 'Rejet KYC' },
                      { id: 'ship' as const, label: 'Expédition' },
                    ]).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSwitchWaTemplate(t.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                          waTemplate === t.id
                            ? 'bg-olive text-white border-olive'
                            : 'bg-ivory dark:bg-walnut border-sand-strong dark:border-walnut-border'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={waDraft}
                  onChange={(e) => setWaDraft(e.target.value)}
                  className="w-full p-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut leading-relaxed"
                />

                <a
                  href={`https://wa.me/${formatWaPhone(selectedOrder.customer.whatsapp)}?text=${encodeURIComponent(waDraft)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onAddAuditLog({
                      actor: 'Admin BLAKTY',
                      action: 'Notification WhatsApp',
                      target: selectedOrder.id,
                      details: `Modèle « ${waTemplate} » ouvert vers ${selectedOrder.customer.whatsapp}.`,
                      severity: 'info',
                    })
                  }
                  className="w-full h-11 rounded-lg bg-olive hover:bg-olive-dark text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  Notifier WhatsApp ({selectedOrder.customer.whatsapp})
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
