import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { adminApi, type AuthUser } from '../../lib/adminApiClient';
import { BlaktyCompactBadge } from '../BlaktyLogos';

interface AdminAuthGateProps {
  onAuthenticated: (token: string, user: AuthUser) => void;
  onBackToStore: () => void;
}

export function AdminAuthGate({ onAuthenticated, onBackToStore }: AdminAuthGateProps) {
  const [checking, setChecking] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [email, setEmail] = useState('admin@blakty.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .getAuthStatus()
      .then((st) => {
        if (!active) return;
        setSetupRequired(st.setupRequired);
        setEnvConfigured(st.envConfigured);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Impossible de joindre le serveur API.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (setupRequired && password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    if (setupRequired && password.length < 8) {
      setError('Choisissez un mot de passe d’au moins 8 caractères.');
      return;
    }
    setSubmitting(true);
    try {
      const res = setupRequired
        ? await adminApi.setupAdmin(email, password)
        : await adminApi.login(email, password);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentification refusée.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-ivory dark:bg-walnut text-charcoal dark:text-ivory flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <BlaktyCompactBadge variant="light" className="h-8 w-auto dark:hidden" />
          <BlaktyCompactBadge variant="dark" className="h-8 w-auto hidden dark:block" />
          <button
            type="button"
            onClick={onBackToStore}
            className="min-h-[36px] px-3 rounded-lg border border-sand-border dark:border-walnut-border text-xs font-semibold inline-flex items-center gap-1.5 hover:border-burgundy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Boutique
          </button>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-extrabold inline-flex items-center gap-2">
            {setupRequired ? (
              <ShieldCheck className="h-5 w-5 text-burgundy dark:text-brass-pale" />
            ) : (
              <Lock className="h-5 w-5 text-burgundy dark:text-brass-pale" />
            )}
            {setupRequired
              ? 'Configuration initiale Administrateur'
              : 'Connexion Back-Office BLAKTY'}
          </h1>
          <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
            {setupRequired
              ? 'Aucun mot de passe administrateur n’est encore configuré sur le serveur. Créez l’accès principal : cette étape se verrouille automatiquement après validation.'
              : envConfigured
                ? 'Connectez-vous avec votre code d’accès configuré côté serveur (ADMIN_PASSCODE).'
                : 'La session est conservée uniquement en mémoire (jeton Bearer vérifié côté serveur).'}
          </p>
        </div>

        {checking ? (
          <p className="text-xs text-stone dark:text-sand-soft py-4">
            Vérification de l’état du serveur…
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="admin-email" className="block text-xs font-semibold">
                E-mail opérateur
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                className="w-full h-11 px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="admin-password" className="block text-xs font-semibold">
                {setupRequired ? 'Mot de passe administrateur (min 8 car.)' : 'Mot de passe'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={setupRequired ? 'new-password' : 'current-password'}
                className="w-full h-11 px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
              />
            </div>

            {setupRequired && (
              <div className="space-y-1">
                <label htmlFor="admin-password-confirm" className="block text-xs font-semibold">
                  Confirmer le mot de passe
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full h-11 px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg border border-burgundy/40 bg-burgundy/10 text-xs font-medium text-burgundy dark:text-alert-soft"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong text-ivory text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <KeyRound className="h-4 w-4" />
              {submitting
                ? 'Vérification…'
                : setupRequired
                  ? 'Initialiser et ouvrir l’administration'
                  : 'Se connecter'}
            </button>
          </form>
        )}

        <p className="text-[11px] text-stone dark:text-sand-soft border-t border-sand dark:border-walnut-border pt-3">
          Avant mise en production partagée, définissez également <code className="font-mono">ADMIN_PASSCODE</code> et <code className="font-mono">SESSION_SECRET</code> dans les variables secrètes serveur.
        </p>
      </div>
    </div>
  );
}
