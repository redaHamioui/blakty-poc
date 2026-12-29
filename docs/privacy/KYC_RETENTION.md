# Politique de conservation KYC (Carte Grise / CNI)

- **Statut juridique :** `TODO_LEGAL` (arbitrage CNDP / Loi n° 09-08 requis avant lancement commercial).
- **Source unique de vérité technique :** variable d'environnement `RETENTION_KYC_DAYS`.
- **Comportement applicatif (`server/security.ts` → `resolveRetentionKycDays`) :**
  - En `NODE_ENV=production` : le serveur **refuse de démarrer** (`fail-fast`) si `RETENTION_KYC_DAYS` est absent ou hors de la plage entière `7..365`.
  - En `development` / `test` : si absente, la valeur interne vaut `0` et un avertissement explicite est journalisé ; l'écran Admin affiche le rappel `TODO_LEGAL`.
  - Aucune valeur codée en dur divergente (`30` vs `90`) ne subsiste dans `server/createApp.ts`, `server/carteGriseRoutes.ts`, `src/lib/carteGriseWorkflow.ts` ou `src/components/admin/AdminSettingsPage.tsx`.

## Décisions en attente (`TODO_LEGAL`)

1. Durée exacte de rétention post-validation / post-livraison (déclaration CNDP F211 / F112 / F118).
2. Tâche cron automatisée de purge physique du stockage objet chiffré (Phase 2 — `AUD-10`).
3. Preuve d'audit horodatée de suppression (sans conserver la pièce elle-même).
