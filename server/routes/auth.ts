/**
 * Admin authentication, bootstrap setup, login, logout, and session profile routes.
 */
import type { Express, RequestHandler } from "express";
import { verifySecretScrypt } from "../security.ts";
import type { AuthRequest } from "../middleware/securityMiddleware.ts";
import { hashPasswordScrypt, safeEqualHex, type StoreContext } from "../services/storeService.ts";

export function mountAuthRoutes(app: Express, ctx: StoreContext, requireAuth: RequestHandler) {
  const { isProd, enableBootstrap, envPasscodeHashed, store, jwtService, persistStore, signToken, recordAudit } = ctx;
  app.get('/api/auth/status', (_req, res) => {
    const hasEnvPasscode = Boolean(envPasscodeHashed);
    const hasStoredAdmin = store.credentials.length > 0;
    res.json({
      setupRequired: !hasEnvPasscode && !hasStoredAdmin && enableBootstrap,
      envConfigured: hasEnvPasscode,
    });
  });

  // One-time first-run admin bootstrap (disabled in prod unless ENABLE_BOOTSTRAP=true AND ADMIN_PASSCODE unset)
  app.post('/api/auth/setup', async (req, res) => {
    if (isProd && (!enableBootstrap || envPasscodeHashed)) {
      res.status(410).json({ error: 'Route de bootstrap désactivée en production.' });
      return;
    }
    if (envPasscodeHashed || store.credentials.length > 0) {
      res.status(403).json({ error: 'Configuration initiale déjà verrouillée.' });
      return;
    }
    const email = String(req.body?.email ?? 'admin@blakty.com').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (password.length < 8) {
      res.status(400).json({ error: 'Le mot de passe initial doit comporter au moins 8 caractères.' });
      return;
    }
    const primary = store.accounts.find((a) => a.role === 'admin') ?? store.accounts[0];
    primary.email = email || primary.email;
    primary.lastLoginAt = new Date().toISOString();
    const { salt, hash } = hashPasswordScrypt(password);
    store.credentials.push({
      accountId: primary.id,
      email: primary.email,
      salt,
      passwordHash: hash,
    });
    store.initialized = true;
    const token = await signToken({
      sub: primary.id,
      email: primary.email,
      displayName: primary.displayName,
      role: primary.role,
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });
    recordAudit({
      actor: primary.displayName,
      role: primary.role,
      category: 'auth',
      action: 'Initialisation compte Administrateur',
      target: primary.email,
      details: 'Mot de passe administrateur configuré (hash scrypt serveur). Route de bootstrap verrouillée.',
      severity: 'success',
    });
    res.status(201).json({
      token,
      user: {
        id: primary.id,
        email: primary.email,
        displayName: primary.displayName,
        role: primary.role,
      },
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ error: 'E-mail et mot de passe requis.' });
      return;
    }

    // Configured ADMIN_PASSCODE always overrides fallback claimed hash (salted scrypt comparison)
    if (envPasscodeHashed) {
      const ok = verifySecretScrypt(password, envPasscodeHashed.salt, envPasscodeHashed.hash);
      if (!ok) {
        res.status(401).json({ error: 'Identifiants invalides.' });
        return;
      }
      // Strict email match — NO fallback to selectedRole or primary admin (AUD-06)
      const account = store.accounts.find((a) => a.active && a.email.toLowerCase() === email);
      if (!account) {
        res.status(401).json({ error: 'Identifiants invalides.' });
        return;
      }
      account.lastLoginAt = new Date().toISOString();
      persistStore();
      const token = await signToken({
        sub: account.id,
        email: account.email,
        displayName: account.displayName,
        role: account.role,
        exp: Date.now() + 8 * 60 * 60 * 1000,
      });
      recordAudit({
        actor: account.displayName,
        role: account.role,
        category: 'auth',
        action: 'Connexion Back-Office',
        target: account.email,
        details: `Session Bearer ouverte (rôle ${account.role}).`,
        severity: 'info',
      });
      res.json({
        token,
        user: {
          id: account.id,
          email: account.email,
          displayName: account.displayName,
          role: account.role,
        },
      });
      return;
    }

    // Strict email match — NO fallback to store.credentials[0] (AUD-06)
    const cred = store.credentials.find((c) => c.email.toLowerCase() === email);
    if (!cred) {
      res.status(401).json({ error: 'Identifiants invalides.' });
      return;
    }
    const { hash } = hashPasswordScrypt(password, cred.salt);
    if (!safeEqualHex(hash, cred.passwordHash)) {
      res.status(401).json({ error: 'Identifiants invalides.' });
      return;
    }
    const account = store.accounts.find((a) => a.id === cred.accountId);
    if (!account || !account.active) {
      res.status(403).json({ error: 'Compte désactivé ou révoqué.' });
      return;
    }
    account.lastLoginAt = new Date().toISOString();
    persistStore();
    const token = await signToken({
      sub: account.id,
      email: account.email,
      displayName: account.displayName,
      role: account.role,
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });
    recordAudit({
      actor: account.displayName,
      role: account.role,
      category: 'auth',
      action: 'Connexion Back-Office',
      target: account.email,
      details: `Session Bearer ouverte (rôle ${account.role}).`,
      severity: 'info',
    });
    res.json({
      token,
      user: {
        id: account.id,
        email: account.email,
        displayName: account.displayName,
        role: account.role,
      },
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthRequest, res) => {
    if (req.session?.jti) {
      const expMs = req.session.exp > 1e12 ? req.session.exp : req.session.exp * 1000;
      jwtService.revoke(req.session.jti, expMs);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.session });
  });

  // ---- ADMIN: PRICING ----
}
