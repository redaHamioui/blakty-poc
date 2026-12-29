/**
 * Partner network Bearer JWT authentication and role-based authorization middleware.
 */
import type { NextFunction, Request, Response } from "express";
import type { NetworkUserRole } from "../../packages/contracts/types/partnerNetwork.ts";
import type { NetworkStore } from "./repository.ts";

export interface NetworkSessionPayload {
  sub: string;
  email: string;
  displayName: string;
  role: NetworkUserRole;
  partnerId: string | null;
  typ?: "network" | "admin";
  exp: number;
}

export interface NetReq extends Request {
  netSession?: NetworkSessionPayload;
}

export function createRequireNetworkAuth(deps: {
  netStore: NetworkStore;
  verifyToken: <T extends object>(token: string) => Promise<T | null>;
  isAdminTokenActive: (payload: { sub: string; role?: string }) => boolean;
}) {
  return function requireNetworkAuth(roles?: NetworkUserRole[]) {
    return async (req: NetReq, res: Response, next: NextFunction) => {
      const header = req.headers.authorization ?? "";
      const match = header.match(/^Bearer\s+(.+)$/i);
      if (!match) {
        res.status(401).json({ error: "Authentification requise." });
        return;
      }
      const raw = await deps.verifyToken<NetworkSessionPayload & { role?: string }>(match[1]);
      if (!raw) {
        res.status(401).json({ error: "Session invalide ou expirée." });
        return;
      }
      if (raw.typ !== "network" && raw.role === "admin" && deps.isAdminTokenActive(raw)) {
        const mapped: NetworkSessionPayload = {
          sub: raw.sub,
          email: raw.email,
          displayName: raw.displayName,
          role: "admin",
          partnerId: null,
          typ: "admin",
          exp: raw.exp,
        };
        if (roles && !roles.includes(mapped.role)) {
          res.status(403).json({ error: "Permission insuffisante." });
          return;
        }
        req.netSession = mapped;
        next();
        return;
      }

      if (raw.typ !== "network") {
        res.status(403).json({ error: "Rôle insuffisant pour le réseau partenaire." });
        return;
      }
      if (roles && !roles.includes(raw.role)) {
        res.status(403).json({ error: `Permission insuffisante (rôle : ${raw.role}).` });
        return;
      }
      if (raw.role === "partner") {
        const partner = deps.netStore.partners.find((p) => p.id === raw.partnerId);
        if (!partner) {
          res.status(403).json({ error: "Compte partenaire introuvable." });
          return;
        }
      }
      req.netSession = raw;
      next();
    };
  };
}
