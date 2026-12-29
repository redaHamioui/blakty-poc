# BLAKTY — Audit & Architecture Paiement (Maroc)

- **Date** : 2026-12-28
- **Modules code** : `src/lib/payments.ts`, `src/components/AdminPaymentsPanel.tsx`, `src/components/CheckoutFunnel.tsx`.
- **Statut global paiement carte en ligne** : **`INDISPONIBLE EN PRODUCTION`** (aucun contrat marchand actif ni secret serveur).

## 1. Étude comparative des prestataires marocains

| Critère | Naps ePay | Switch CMI + Acquéreurs agréés | Payzone (VPS) |
|---|---|---|---|
| **Rôle** | Établissement de paiement / Acquéreur & PSP | Switch technique neutre (décision Conseil de la Concurrence **n° 152/D/2024**) | Passerelle agréée (PSP) |
| **Éligibilité & dossier** | RC, RIB, statuts, CIN gérant (ou auto-entrepreneur selon offre) | Contrat signé auprès d’une banque/EP acquéreur agréé (ex. M2T, Attijari Payment, CDM Pay, Naps, Lana Cash…) | Dossier juridique société e-commerce |
| **Checkout hébergé / API** | Oui (page hébergée, WooCommerce, PrestaShop, API/SDK) | Oui (passerelle e-commerce mutualisée en arrière-plan) | Oui (checkout hébergé, liens de paiement, API) |
| **3-D Secure** | Oui (natif) | Oui | Oui |
| **Cartes acceptées** | Marocaines & internationales | Marocaines & internationales | Marocaines & internationales |
| **Remboursements** | Selon contrat marchand / portail Naps | Selon contrat acquéreur partenaire | Oui via portail / API selon contrat |
| **Sandbox** | Oui (clés de test après ouverture dossier) | Délivré par l’acquéreur choisi | Sur demande lors du cadrage VPS |
| **Tarifs publics indicatifs** | ePay Go ~6 900 DH activation + 2 900 DH/an ; ~1,65 % national / ~3,2 % int. + ~1 DH/tx (à confirmer sur devis) | Interchange plafonné BAM ; commissions négociées avec l’acquéreur | Sur devis (non publié) |
| **Statut BLAKTY** | `not_contracted` | `not_contracted` | `not_contracted` |

*(Sources publiques consultées le 2026-12-28 : `naps.ma`, `conseil-concurrence.ma`, `cmi.co.ma`, sources publiques Payzone/VPS.)*

## 2. Moyens de paiement exposés au checkout client

- **Paiement à la livraison (COD)** : opérationnel en démo (statut initial `pending`).
- **Virement / Lien manuel** : opérationnel comme demande manuelle (statut initial `requires_action`, RIB/lien envoyé après contrôle).
- **Carte bancaire en ligne** : **non sélectionnable** côté client (mention transparente « Indisponible — activation marchand requise »). Zéro simulation de paiement carte réussi.

## 3. Architecture abstraite & états de transaction

La commande est découplée du prestataire via `PaymentTransaction` (`provider`, `merchantTransactionRef`, `providerTransactionRef`, `orderId`, `amountDh`, `currency`, `paymentMethod`, `status`, `reconciliationStatus`, `refunds`, `processedWebhookIds`, horodatages).

9 états internes implémentés : `pending`, `requires_action`, `authorized`, `paid`, `failed`, `cancelled`, `expired`, `partially_refunded`, `refunded`.

## 4. Protections sécurité implémentées (frontière testable)

- Validation serveur du montant et de la devise (`amount_mismatch` / `currency_mismatch` → rapprochement `mismatch`, jamais marqué `paid`).
- Vérification de signature webhook (`invalid_signature` bloqué).
- **Idempotence** par `processedWebhookIds` (webhooks dupliqués ignorés sans double effet).
- Protection contre les **callbacks tardifs** (`delayed_ignored` : impossible de rétrograder `paid` / `refunded` vers `failed`).
- Rejet des références inconnues (`unknown_transaction`).
- Zéro stockage de numéro de carte ou CVV.
- Export CSV sécurisé (neutralisation d’injection de formules `=`, `+`, `-`, `@`).

## 5. Bloqueurs avant activation paiement en ligne

1. Signature d’un contrat marchand (Naps ePay, acquéreur switch CMI ou Payzone VPS).
2. Backend serveur sécurisé hébergeant les secrets (`process.env`, jamais exposés au frontend).
3. Endpoints réels `/api/payments/create` et `/api/payments/webhook` avec vérification cryptographique HMAC/signature réelle selon la doc du prestataire retenu.
4. Tests bout en bout avec les clés **Sandbox** officielles du prestataire avant bascule production.
