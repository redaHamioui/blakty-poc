# Mobile-First Remediation Log (`MOBILE-ONE-SHOT-01`)

Date : 2026-12-29

| ID | Fichier | Ligne avant | Ligne après | Justification |
|---|---|---|---|---|
| MOB-BTN-01 | `src/App.tsx` | `header h-14 px-4 sm:px-6`, logo `h-7 sm:h-[34px]`, `gap-1 sm:gap-2`, boutons `px-2 sm:px-3` (`hdrSW=330 > 320`) | `px-2 sm:px-6`, logo `h-6 max-w-[96px] sm:max-w-none sm:h-[34px]`, `gap-0.5 sm:gap-2`, boutons `min-h-[44px] min-w-[44px] p-1.5 sm:px-3` | Empêche la coupure du hamburger à `320 px` (FR & AR) tout en préservant les cibles tactiles `≥ 44×44 px` |
| MOB-BTN-02 | `src/App.tsx` | `flex flex-row items-center gap-3 w-full min-w-0` (`sw=135/146 > cw=129/139` à `320 FR`) | `flex flex-col min-[360px]:flex-row items-stretch min-[360px]:items-center gap-2 min-[360px]:gap-3`, boutons `w-full min-[360px]:w-auto min-h-[46px] sm:min-h-[48px]` | Empile proprement les 2 CTA hero sous `360 px` (0 débordement) et préserve la ligne unique dès `360 px` (360/375/414/768/1440) |
| MOB-FORM-01 | `src/index.css` | Aucune règle globale mobile (`175` champs `< 16 px`) | `@media (max-width: 639px) { input:not(...), select, textarea { font-size: 16px; } }` | Supprime le zoom automatique iOS Safari au focus sur mobile sans modifier la typographie desktop (`≥ 640 px`) |
| MOB-FORM-01 | `src/components/EshopSection.tsx` | Recherche `h-10 text-xs sm:text-sm`, tri `h-10 text-xs` | `min-h-[44px] h-11 text-base sm:text-sm` (recherche) / `text-base sm:text-xs` (tri) | `≥ 16 px` mobile + cible tactile `44 px` |
| MOB-FORM-01 | `src/components/TrackingPortalSection.tsx` | Recherche `h-12 text-sm` | `h-12 text-base sm:text-sm` | `≥ 16 px` mobile contre zoom iOS Safari |
| MOB-BTN-03 | `src/components/BlaktyFooter.tsx` | Liens/boutons sans hauteur min (`18–20 px`) | `min-h-[44px] sm:min-h-0 inline-flex items-center` + `pb-[max(1.5rem,env(safe-area-inset-bottom))]` | Cibles tactiles `≥ 44 px` sur mobile et support barre home iOS |
| MOB-BTN-03 | `src/components/CartDrawer.tsx` | Stepper `h-7 w-7` (`28 px`), poubelle `p-1` (`22 px`) | `min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-8 sm:w-8` / `sm:p-1.5` | Cibles tactiles `≥ 44 px` sur mobile sans grossir la vue desktop |
| MOB-BTN-03 | `src/components/EshopSection.tsx` | Catégories `px-3 py-1.5` (`30 px`), cartes `h-10` (`40 px`), bouton modal `h-10` | `min-h-[44px] sm:min-h-[36px]`, `min-h-[44px] h-11` | Cibles tactiles `≥ 44 px` sur mobile |
| MOB-BTN-03 | `src/components/TrackingPortalSection.tsx` | Exemples `px-2.5 py-1.5` (`30 px`), facture `h-10` (`40 px`) | `min-h-[44px] sm:min-h-[34px]`, `min-h-[44px] h-11` | Cibles tactiles `≥ 44 px` sur mobile |
| MOB-BTN-04 | `src/components/carteGrise/Step1CarteGriseUpload.tsx` | `Importer`/`Photo` `min-h-[40px]`, Remplacer/Supprimer `min-h-[34px] w-8`, Démo `min-h-[36px]` | `min-h-[44px]` (`min-w-[44px]` pour icônes Remplacer/Supprimer) | Cibles tactiles `≥ 44 px` sur l'étape d'entrée obligatoire |
| MOB-BTN-04 | `src/components/AdminDashboard.tsx` | Bouton fermer drawer mobile `p-1.5` (`~32 px`) | `min-h-[44px] min-w-[44px] inline-flex items-center justify-center` | Cible tactile `≥ 44 px` |
| MOB-LAYOUT-01 | `src/App.tsx` | `min-h-[calc(100svh-56px)] lg:min-h-[calc(100svh-60px)]` | `lg:min-h-[calc(100svh-60px)]` | Hauteur fluide sur mobile lorsque le bandeau réglementaire passe sur plusieurs lignes |
| MOB-LAYOUT-02 | `index.html`, `src/App.tsx`, `src/components/BrandToast.tsx` | Pas de `viewport-fit=cover` ni `env(safe-area-inset-*)` ; toast `whitespace-nowrap` | `viewport-fit=cover`, `env(safe-area-inset-top/bottom)` sur header/main/menu/footer/toast, `break-words` sur toast | Protection encoche & barre home iOS et empêchement de débordement sur toast long |
| MOB-NAV-01 | `src/App.tsx` | Dropdown mobile sans backdrop, ni `Escape`, ni scroll lock, ni `aria-expanded` | `useModalA11y` branché sur `mobileMenuRef`, backdrop `bg-walnut/50`, `role="dialog" aria-modal="true"`, `aria-expanded`/`aria-controls`, items `min-h-[44px]` | Accessibilité clavier/lecteur d'écran et verrouillage du scroll arrière |
| MOB-TYPO-01 | `src/App.tsx` | CTA hero `text-[11px] sm:text-sm` partout | `text-xs min-[360px]:text-[11px] sm:text-sm` | Améliore la lisibilité sur les CTA empilés à `< 360 px` tout en gardant la ligne unique à `360–375 px` |

> **Note environnement** : Aucun dépôt `.git` n'est initialisé dans cet espace de travail ; les tags/commits par phase n'ont donc pas pu être créés.
