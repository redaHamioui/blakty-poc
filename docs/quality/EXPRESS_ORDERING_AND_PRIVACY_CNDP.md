# BLAKTY — Commande Express (Carte Grise) & Conformité CNDP (Loi n° 09-08)

- **Date** : 2026-12-28
- **Composants concernés** : `PlateConfigurator.tsx`, `CheckoutFunnel.tsx`, `src/lib/documentWorkflow.ts`, `AdminDashboard.tsx`, `InfoLegalModal.tsx`.

## 1. Double parcours UX (Option 1 vs Option 2)

| Parcours | Expérience client | Saisie requise |
|---|---|---|
| **Option 1 — Configurer manuellement** | Région → Préfecture/Province → Code vérifié → Plaque | Numéro, lettre arabe, code préfecture + Carte Grise |
| **Option 2 — Commande Express (Carte Grise)** | Format & quantité uniquement → dépôt Carte Grise à l’étape finale | Coordonnées minimales de livraison + Carte Grise (aucune saisie d’immatriculation) |

Libellés client validés :
- **FR** : *« Vous préférez ne pas remplir les informations d’immatriculation ? Téléversez simplement votre carte grise à la dernière étape. Notre équipe vérifiera les informations nécessaires. »*
- **AR** : *« هل تفضلون عدم إدخال بيانات الترقيم يدوياً؟ يكفي تحميل البطاقة الرمادية في المرحلة الأخيرة، وسيتكفل فريقنا بالتحقق من جميع البيانات اللازمة قبل التصنيع. »*

## 2. Interface de téléversement

- Formats acceptés : **PDF, JPG/JPEG, PNG** (10 Mo max, contrôle MIME & extension via `validateKycUploadFile`).
- **Capture caméra mobile** : attribut `capture="environment"` sur bouton dédié.
- **Glisser-déposer desktop**, barre de progression, aperçu image/PDF, boutons **Remplacer** et **Retirer**, messages clairs d’erreur et d’état.
- **OCR** : **non requis** pour passer commande (aucune extraction silencieuse non confirmée ; vérification humaine obligatoire).

## 3. Cycle de vie documentaire explicite (8 statuts)

`not_required`, `pending_upload`, `uploaded`, `under_review`, `verified`, `rejected`, `replacement_requested`, `deleted`.

- Un dépôt de fichier place strictement le document en **`uploaded`** (*Reçu — non vérifié*).
- La fonction `canEnterProduction(order)` **bloque toute mise en fabrication** tant que `documentStatus !== 'verified'` (sauf `not_required`).

## 4. Politique de confidentialité & formalités Loi n° 09-08 (CNDP)

- **Finalité exacte** : vérification des informations d’immatriculation avant fabrication d’une plaque sur-mesure.
- **Destinataires / Accès** : équipe habilitée BLAKTY uniquement (RBAC serveur obligatoire en production). Jamais d’URL publique, jamais exposée dans les logs ou l’analytics.
- **Localisation & conservation** :
  - *MVP actuel* : `localStorage` du navigateur local uniquement (aucun transfert serveur).
  - *Production* : stockage objet privé chiffré hors racine publique, purge automatisée après clôture de la livraison selon la durée validée CNDP.
- **Formalités CNDP obligatoires (source `cndp.ma`, vérifiée le 2026-12-28)** :
  - **Formulaire F211** : déclaration normale (e-commerce / gestion commandes).
  - **Formulaire F112** : demande d’autorisation préalable si collecte du numéro de CNI ou de données sensibles.
  - **Formulaire F118** : autorisation de transfert à l’étranger si l’hébergement ou le stockage est situé hors du Maroc.
- Une simple case à cocher ne remplace **jamais** ces formalités légales.
