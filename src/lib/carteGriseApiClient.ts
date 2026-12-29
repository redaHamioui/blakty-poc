import type {
  CarteGriseDocStatus,
  CarteGriseDossier,
  CarteGriseFields,
  CarteGriseSide,
  RecipientSnapshot,
  RequesterSnapshot,
} from '../types/carteGrise';
import type { ApiErrorResponse } from '../../packages/contracts/http';

export interface FileUploadPayload {
  fileName: string;
  mimeType: string;
  contentBase64: string;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & Partial<ApiErrorResponse>;
  if (!res.ok) {
    throw new Error(data.error || `Erreur serveur (${res.status})`);
  }
  return data;
}

export const carteGriseApi = {
  createDossier: async (payload: {
    recto: FileUploadPayload;
    verso?: FileUploadPayload | null;
    useDemoSpecimen?: boolean;
  }) => {
    const res = await fetch('/api/carte-grise/dossiers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseJson<{ dossier: CarteGriseDossier; dossierToken: string }>(res);
  },

  replaceFile: async (
    dossierId: string,
    dossierToken: string,
    side: CarteGriseSide,
    file: FileUploadPayload
  ) => {
    const res = await fetch(`/api/carte-grise/dossiers/${encodeURIComponent(dossierId)}/replace`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-dossier-token': dossierToken,
      },
      body: JSON.stringify({ side, file }),
    });
    return parseJson<{ dossier: CarteGriseDossier }>(res);
  },

  saveReview: async (
    dossierId: string,
    dossierToken: string,
    payload: {
      reviewedFields: CarteGriseFields;
      selectedRegionId: string;
      selectedPrefectureCode: number | null;
      enforceRegionCheck?: boolean;
      overrideReason?: string | null;
      requester: RequesterSnapshot;
      recipient?: RecipientSnapshot | null;
      orderId?: string | null;
    }
  ) => {
    const res = await fetch(`/api/carte-grise/dossiers/${encodeURIComponent(dossierId)}/review`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-dossier-token': dossierToken,
      },
      body: JSON.stringify(payload),
    });
    return parseJson<{ dossier: CarteGriseDossier }>(res);
  },

  listAdminDossiers: async (token: string, status = 'ALL', q = '') => {
    const params = new URLSearchParams();
    if (status !== 'ALL') params.set('status', status);
    if (q.trim()) params.set('q', q.trim());
    const res = await fetch(`/api/admin/vehicle-documents?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseJson<{ dossiers: CarteGriseDossier[]; allowRegulatoryOverride: boolean }>(res);
  },

  issueSignedFileUrl: async (token: string, dossierId: string, fileId: string) => {
    const res = await fetch(
      `/api/admin/vehicle-documents/${encodeURIComponent(dossierId)}/signed-url`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fileId }),
      }
    );
    return parseJson<{
      url: string;
      fileId: string;
      originalName: string;
      mimeType: string;
      side: CarteGriseSide;
      status: CarteGriseDocStatus;
      ttlSeconds: number;
      expiresAt: string;
    }>(res);
  },

  transitionAdminDossier: async (
    token: string,
    dossierId: string,
    status: CarteGriseDocStatus,
    reason = ''
  ) => {
    const res = await fetch(
      `/api/admin/vehicle-documents/${encodeURIComponent(dossierId)}/transition`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, reason }),
      }
    );
    return parseJson<{ dossier: CarteGriseDossier }>(res);
  },

  purgeAdminDossier: async (token: string, dossierId: string) => {
    const res = await fetch(`/api/admin/vehicle-documents/${encodeURIComponent(dossierId)}/purge`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseJson<{ dossier: CarteGriseDossier; purgedCount: number }>(res);
  },
};
