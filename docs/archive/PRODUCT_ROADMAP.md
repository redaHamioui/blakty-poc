> ARCHIVED: This document reflects an earlier point in the project. See docs/POC_AUDIT_AND_ARCHITECTURE.md for the current architecture.

# BLAKTY — Feuille de Route Produit (Product Roadmap)

**Horizon** : 3 vagues incrémentales (sans sur-ingénierie ni infrastructure inutile).

---

## Vague 1 — P0 : Socle commercial fiable (Livré dans cette itération)
Objectif : Éliminer tout bug de prix, incohérence réglementaire, faux signal de confiance et vérifier les règles métier par tests automatisés.

- Correction du lien tarifaire `plate-car-front` dans `CheckoutFunnel.tsx` (suppression du fallback orphelin `plate-car-unit`).
- Ajout du service **Pose / Installation** configurable dans l'administration (`install-oujda`) avec validation de couverture géographique : disponible à **Oujda**, marquée *sur confirmation* hors Oujda.
- Ajout d'un **`priceSnapshot` immuable** enregistré sur chaque commande confirmée (détail plaque, accessoires, livraison, pose, remise volume, date d'effet tarifaire).
- Retrait des mentions résiduelles « bandeau bleu MA » dans les descriptions produits et qualification transparente des fournisseurs/avis de démonstration (`[Partenaire à confirmer]` / aucun faux avis vérifié).
- Suite de tests automatisés (`tests/businessRules.test.ts`) couvrant `getPlatePrice`, `getDeliveryFeeForCity`, `getInstallationAvailability`, `computeOrderPricingSnapshot` et la protection contre la modification rétroactive des commandes.
- Documentation stratégique complète (8 fichiers Markdown).

---

## Vague 2 — P1 : Conversion, B2B & Expérience bilingue (Livré + prêt à brancher)
Objectif : Dépasser les standards observés chez `naqiago.com`, `graveur.ma` et `plaqueexpress.ma`.

- **Sélecteur `FR | AR` (RTL)** opérationnel dans l'en-tête (`dir="rtl"` + traduction des libellés critiques : navigation, héros, boutons, livraison et footer).
- **Portail BLAKTY PRO enrichi** : profil professionnel (garage, concessionnaire, loueur LLD/LCD, gestionnaire de flotte, revendeur), champ **ICE** (15 chiffres), calcul indicatif des remises volume (`10+` / `50+`) connecté à `pricingConfig`, demande de devis tracée dans le journal d'audit local.
- **Motif réglementaire** dans le tunnel (mise en conformité Arrêté 640.26, remplacement abîmée, perte/vol, véhicule neuf, mutation) et **statuts de cycle de vie étendus** (`installation_scheduled`, `cancelled`) avec note d'honnêteté sur l'absence de notification automatique branchée.
- Enrichissement SEO (`index.html` : métadonnées OpenGraph + description claire en français).

---

## Vague 3 — P2 : Industrialisation Backend & Production (Prochaine étape hors MVP client)
Objectif : Passer du prototype exécutable localement à une plateforme e-commerce de production conforme à la Loi 09-08.

- **API serveur autoritaire** (Express / PostgreSQL ou Cloud SQL) : recalcul des prix côté serveur, journal d'audit immuable, verrouillage des snapshots.
- **Stockage KYC privé hors répertoire public** : validation MIME réelle (magic bytes), limite de taille, scan antivirus, URLs signées éphémères, purge planifiée CNDP (Loi 09-08).
- **Authentification RBAC** (Super Admin, Opérateur KYC, Atelier, Comptabilité) + compte client / espace Pro authentifié.
- **Intégrations réelles** : API transporteurs (AMANA / Cathedis / autres confirmés), notifications WhatsApp Business API / SMS transactionnel, passerelle CMI si paiement en ligne activé.
- **Validation réglementaire finale** : croisement des codes préfectures `unverified` avec l'annexe PDF officielle du Bulletin Officiel / NARSA.
