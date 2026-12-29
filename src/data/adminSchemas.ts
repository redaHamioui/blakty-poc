import { AdminAuditEntry, OrderRecord } from '../types/order';
import { buildInitialTimeline } from './catalog';

export const ADMIN_INITIAL_ORDERS_EXTRA: OrderRecord[] = [
  {
    id: 'BK-2026-9018',
    createdAt: '28/12/2026 · 09:12',
    status: 'received',
    carrier: 'AMANA',
    parcelNumber: 'EN-ATTENTE',
    timeline: buildInitialTimeline('28/12/2026 · 09:12', 'received', 'AMANA', 'EN-ATTENTE'),
    plate: {
      format: 'car-front',
      specialKind: 'remorque',
      number: '76294',
      arabicLetter: 'أ',
      prefectureCode: 48,
      internationalBand: true,
      showRivets: true,
      quantityMode: 'pair',
      extraPairs: 0,
    },
    customer: {
      fullName: 'Karim El Haddad',
      whatsapp: '0661482099',
      city: 'Oujda',
      address: 'Avenue Al Qods, Immeuble 14, Appt 3',
    },
    kycDocName: 'carte-grise-76294-A-48.jpg',
    kycStatus: 'en cours de contrôle',
    kycEncrypted: true,
    isB2b: false,
    options: {
      rivetsKit: true,
      rivetColor: 'black',
      antiVibration: true,
      extraAccessoryIds: ['kit-rivets-29'],
    },
    paymentMethod: 'cod',
    totalDh: 263,
    kind: 'mixte',
  },
  {
    id: 'BK-2026-8841',
    createdAt: '28/12/2026 · 10:04',
    status: 'received',
    carrier: 'Cathedis (Cat)',
    parcelNumber: 'EN-ATTENTE',
    timeline: buildInitialTimeline('28/12/2026 · 10:04', 'received', 'Cathedis (Cat)', 'EN-ATTENTE'),
    plate: {
      format: 'special',
      specialKind: 'w18',
      number: '11045',
      arabicLetter: 'أ',
      prefectureCode: 6,
      internationalBand: true,
      showRivets: true,
      quantityMode: 'pair',
      extraPairs: 0,
    },
    customer: {
      fullName: 'Atlas Fleet Leasing SARL',
      whatsapp: '0660908070',
      city: 'Casablanca',
      address: 'Boulevard Abdelmoumen, Tour Crystal, Ét. 5',
    },
    kycDocName: 'lot-w18-atlas-fleet.pdf',
    kycStatus: 'en cours de contrôle',
    kycEncrypted: true,
    isB2b: true,
    options: {
      rivetsKit: false,
      rivetColor: 'black',
      antiVibration: false,
      extraAccessoryIds: ['cadre-inox-119'],
    },
    paymentMethod: 'transfer',
    totalDh: 308,
    kind: 'plaque',
  },
  {
    id: 'BK-2026-7402',
    createdAt: '26/12/2026 · 17:40',
    status: 'rejected',
    carrier: 'AMANA',
    parcelNumber: 'N/A',
    timeline: buildInitialTimeline('26/12/2026 · 17:40', 'received', 'AMANA', 'N/A'),
    plate: {
      format: 'car-rear',
      specialKind: 'remorque',
      number: '33219',
      arabicLetter: 'د',
      prefectureCode: 26,
      internationalBand: true,
      showRivets: true,
      quantityMode: 'unit',
      extraPairs: 0,
    },
    customer: {
      fullName: 'Omar Benjelloun',
      whatsapp: '0670112233',
      city: 'Marrakech',
      address: 'Lotissement Massira II, Rue 18',
    },
    kycDocName: 'photo-floue-cg.jpg',
    kycStatus: 'rejeté',
    rejectionReason: 'Document illisible (reflet flash sur le numéro)',
    options: {
      rivetsKit: false,
      rivetColor: 'white',
      antiVibration: false,
      extraAccessoryIds: [],
    },
    paymentMethod: 'cod',
    totalDh: 99,
    kind: 'plaque',
  },
];

export const INITIAL_AUDIT_LOGS: AdminAuditEntry[] = [
  {
    id: 'AUD-104',
    timestamp: '28/12/2026 · 10:06',
    actor: 'Système BLAKTY',
    action: 'Nouvelle commande KYC',
    target: 'BK-2026-8841',
    details: 'Dossier B2B W18 reçu (démo locale MVP — stockage serveur privé & Loi 09-08 requis avant prod).',
    severity: 'warning',
  },
  {
    id: 'AUD-103',
    timestamp: '27/12/2026 · 18:15',
    actor: 'Reda H. (Admin)',
    action: 'Expédition confirmée',
    target: 'BK-2026-8492',
    details: 'Colis transmis à Cathedis (CAT-MA-884920) et notification WhatsApp prête.',
    severity: 'success',
  },
  {
    id: 'AUD-102',
    timestamp: '26/12/2026 · 18:02',
    actor: 'Siham M. (KYC)',
    action: 'Rejet documentaire',
    target: 'BK-2026-7402',
    details: 'Motif : Document illisible (reflet flash sur le numéro). Client invité à renvoyer.',
    severity: 'danger',
  },
  {
    id: 'AUD-101',
    timestamp: '25/12/2026 · 11:30',
    actor: 'Reda H. (Admin)',
    action: 'Archivage chiffré',
    target: 'BK-2026-6120',
    details: 'Purge programmée après livraison conformément à la Loi n° 09-08 (CNDP).',
    severity: 'info',
  },
];

export const REJECTION_REASONS = [
  'Document illisible (flou ou reflet flash)',
  'Numéro d’immatriculation non concordant',
  'Carte Grise incomplète (verso manquant)',
  'Document expiré ou récépissé provisoire invalide',
  'Photo tronquée (bords coupés)',
];

export const ADMIN_SQL_SCHEMA = `-- Architecture SQL (PostgreSQL / Supabase / Cloud SQL) — BLAKTY Back-Office
CREATE TYPE order_status AS ENUM (
  'received', 'kyc_validated', 'production', 'shipped', 'delivered', 'rejected'
);

CREATE TYPE kyc_status AS ENUM (
  'en_attente', 'approuve', 'rejete', 'purge_loi_09_08'
);

CREATE TABLE orders (
  id VARCHAR(20) PRIMARY KEY,              -- ex: BK-2026-8492
  created_at TIMESTAMPTZ DEFAULT NOW(),
  status order_status NOT NULL DEFAULT 'received',
  vehicle_type VARCHAR(20) NOT NULL,       -- voiture | moto | special
  is_b2b BOOLEAN DEFAULT FALSE,
  customer_name VARCHAR(120) NOT NULL,
  customer_whatsapp VARCHAR(20) NOT NULL,
  city VARCHAR(60) NOT NULL,
  address TEXT NOT NULL,
  plate_number VARCHAR(5) NOT NULL,
  plate_arabic_letter VARCHAR(6) NOT NULL,
  plate_prefecture SMALLINT CHECK (plate_prefecture BETWEEN 1 AND 89),
  international_ma BOOLEAN DEFAULT TRUE,
  carrier VARCHAR(40),                     -- AMANA | Cathedis | Lux Livraison
  parcel_number VARCHAR(60),
  payment_method VARCHAR(20) NOT NULL,     -- cod | transfer | cmi
  total_dh INTEGER NOT NULL
);

CREATE TABLE kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id VARCHAR(20) REFERENCES orders(id) ON DELETE CASCADE,
  encrypted_storage_path TEXT,             -- NULL après purge Loi 09-08
  status kyc_status DEFAULT 'en_attente',
  rejection_reason TEXT,
  reviewed_by VARCHAR(80),
  reviewed_at TIMESTAMPTZ,
  purge_scheduled_at TIMESTAMPTZ           -- Livraison + 7 jours
);

CREATE TABLE supplier_dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id VARCHAR(20) REFERENCES orders(id),
  supplier_id VARCHAR(40) NOT NULL,
  sku VARCHAR(40) NOT NULL,
  quantity SMALLINT NOT NULL DEFAULT 1,
  dispatch_status VARCHAR(25) DEFAULT 'pending', -- pending | sent | confirmed
  dispatched_at TIMESTAMPTZ
);

CREATE TABLE admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  actor VARCHAR(80) NOT NULL,
  action VARCHAR(80) NOT NULL,
  target_order_id VARCHAR(20),
  details TEXT
);`;

export const ADMIN_FIREBASE_SCHEMA = `// Architecture Firebase Firestore + Security Rules — BLAKTY
// Collections : /orders/{orderId}, /kyc_vault/{orderId}, /audit_logs/{logId}, /suppliers/{supplierId}

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.token.role in ['admin', 'kyc_agent'];
    }

    match /orders/{orderId} {
      allow create: if true; // tunnel client public (avec validation App Check)
      allow read: if isAdmin() || request.auth.uid == resource.data.userId;
      allow update, delete: if isAdmin();
    }

    // Coffre-fort KYC strictement restreint (Loi 09-08 CNDP)
    match /kyc_vault/{orderId} {
      allow read, update, delete: if isAdmin();
      allow create: if true;
    }

    match /audit_logs/{logId} {
      allow read, create: if isAdmin();
      allow update, delete: if false; // Journal immuable
    }
  }
}`;

export const ADMIN_SHEETS_SCRIPT = `// Intégration Google Sheets (Apps Script Webhook) — Synchronisation Atelier BLAKTY
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Commandes_BLAKTY');
  const data = JSON.parse(e.postData.contents);

  sheet.appendRow([
    new Date(),
    data.id,                // BK-2026-8492
    data.status,            // received / kyc_validated / production / shipped
    data.customer.fullName,
    "'" + data.customer.whatsapp,
    data.customer.city,
    data.plate.number + ' | ' + data.plate.arabicLetter + ' | ' + data.plate.prefectureCode,
    data.kycStatus,
    data.carrier || 'À définir',
    data.parcelNumber || '',
    data.totalDh + ' DH'
  ]);

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, orderId: data.id }))
    .setMimeType(ContentService.MimeType.JSON);
}`;
