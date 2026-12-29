# BLAKTY — Sécurité et Bloqueurs de Mise en Production

- **Date** : 2026-12-28
- **Verdict de mise en production** : **`NOT READY`**

Cette application est un **MVP frontend côté client**. Les fondations métier (workflow documentaire 8 statuts, garde-fou avant fabrication, abstraction paiement, protections webhook/remboursement/CSV) sont en place et testées, mais les bloqueurs ci-dessous interdisent toute mise en production commerciale réelle.

## 1. Bloqueurs critiques (Sécurité, Backend & Paiement)

| ID | Bloqueur | Action obligatoire avant production |
|---|---|---|
| `SEC-001` | **Persistance `localStorage` uniquement** | Base de données serveur + API transactionnelle. |
| `SEC-002` | **Absence d’authentification RBAC** | Sessions serveur sécurisées / MFA + contrôle par rôle sur tout l’admin et les remboursements. |
| `SEC-003` | **Stockage Carte Grise non backend** | Stockage objet privé hors racine publique, chiffrement au repos/transit, scan antivirus, URLs signées éphémères, validation magic bytes serveur, jamais exposée en logs/analytics, purge automatisée après livraison. |
| `PAY-001` | **Aucun prestataire paiement carte activé** | Contrat marchand (Naps ePay, acquéreur switch CMI déc. 152/D/2024, ou Payzone VPS), secrets exclusivement côté serveur (`process.env`), endpoints `/api/payments/create` & webhook cryptographique signé, tests sandbox officiels. |
| `INT-001` | **APIs WhatsApp/SMS/Transporteurs non connectées** | Raccordement des connecteurs contractuels réels. |

## 2. Bloqueurs réglementaires & légaux

| ID | Bloqueur | Action obligatoire avant production |
|---|---|---|
| `REG-001` | **Formalités CNDP (Loi n° 09-08)** | Déposer **F211** (e-commerce), **F112** (si collecte CNI/donnée sensible) et **F118** (si hébergement/stockage hors Maroc) avant toute collecte réelle de Cartes Grises. |
| `REG-002` | **PDF officiel BO n° 7531 (Arrêté n° 640.26)** | Vérifier article 21 et annexes 9, 10, 12, 14, 15 sur `sgg.gov.ma`. |
| `REG-003` | **14 codes préfecture `unverified` + code `57`** | Confirmer auprès des sources officielles NARSA. |
| `REG-004` | **Validation cartographique ANCFCC** | Valider les limites `geoBoundaries` par rapport au découpage officiel. |
| `REG-005` | **Identité légale société & fournisseurs** | Renseigner RC, ICE, IF, adresse postale, horaires réels ; contractualiser les fournisseurs accessoires (notamment avant d’ouvrir les 5 SKUs `planned`). |

## 3. Bloqueurs QA

- **`QA-001`** : Aucun navigateur headless disponible (`NO_BROWSER`). Exécuter une passe Chromium/Playwright réelle sur les 10 viewports (`320` → `1440 px`) en FR, AR (RTL), clair et sombre.
