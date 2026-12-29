/**
 * Carte Grise authorization middleware & dossier token verification.
 */
import type { Request } from 'express';
import type { AdminRole } from '../../packages/contracts/types/adminPlatform.ts';

export interface CarteGriseSessionReq extends Request {
  session?: {
    sub: string;
    email: string;
    displayName: string;
    role: AdminRole;
    exp: number;
  };
}

export async function requireDossierTokenOrAdmin(
  req: CarteGriseSessionReq,
  dossierId: string,
  deps: {
    verifyToken: <T extends object>(token: string) => Promise<T | null>;
    isAdminTokenActive: (payload: { sub: string; role?: string }) => boolean;
  }
): Promise<boolean> {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const adminPayload = await deps.verifyToken<{ sub: string; role: AdminRole; exp: number }>(
      authHeader.slice(7)
    );
    if (
      adminPayload &&
      ['admin', 'operator_kyc', 'readonly'].includes(adminPayload.role) &&
      deps.isAdminTokenActive(adminPayload)
    ) {
      return true;
    }
  }
  const dToken = String(req.headers['x-dossier-token'] ?? '');
  if (!dToken) return false;
  const payload = await deps.verifyToken<{ kind: string; dossierId: string; exp: number }>(dToken);
  return Boolean(payload && payload.kind === 'cg_dossier' && payload.dossierId === dossierId);
}
