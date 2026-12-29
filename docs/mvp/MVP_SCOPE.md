# Périmètre MVP

## Objectif

Livrer un pilote fiable pour un parcours de plaque d’immatriculation marocain, sans prétendre être un portail officiel NARSA, avec une donnée partagée entre la vitrine, le back-office et la persistance serveur.

## MVP inclus

### Parcours client
- Consultation publique de la vitrine et du configurateur;
- sélection de région/préfecture/code selon les données actuellement présentes;
- devis serveur;
- création de commande avec clé d’idempotence;
- suivi par référence et preuve de contrôle adaptée, sans exposer les données sensibles;
- panier limité aux besoins du parcours pilote;
- mentions légales et disclaimer NARSA visibles.

### Administration
- authentification durcie;
- gestion des tarifs;
- liste et transition des commandes;
- revue KYC;
- URLs signées courtes pour les documents privés;
- audit consultable sans suppression silencieuse;
- gestion des rôles existants.

### Platforme
- base relationnelle managée;
- migrations versionnées;
- stockage objet privé pour KYC;
- purge automatique après décision légale;
- Cloudflare Pages pour le frontend;
- Workers pour l’API si la cible Workers est retenue;
- CI/CD avec tests, build, secret scanning et déploiement staging.

## MVP hors périmètre

- OCR serveur automatisé;
- WhatsApp Business/SMS/e-mail transactionnels réels;
- intégrations transporteur réelles;
- intégrations dropshipping automatisées;
- portail B2B complet;
- paiement live tant qu’un contrat PSP réel et le pipeline sandbox/live ne sont pas validés;
- extension nationale et chargement multi-régions non pilotés;
- OCR, télémétrie avancée ou offre B2B comme fonctions de croissance.

## Critères d’acceptation MVP

1. `bun install --frozen-lockfile && bun run lint && bun run test && bun run build` passe en CI.
2. Aucun `localStorage` ne porte une commande, un tarif ou une transition métier autoritaire.
3. Création, modification de tarif, création de commande et transition sont persistées en base.
4. Deux soumissions avec la même clé d’idempotence retournent une seule commande.
5. Les pièces KYC sont stockées dans un bucket privé, avec accès signé court, antivirus approuvé et purge testée.
6. En production, démarrage impossible sans `SESSION_SECRET` valide et configuration obligatoire.
7. CORS, CSP/HSTS, rate limiting et révocation de session sont vérifiés automatiquement.
8. Aucun secret réel n’est présent dans Git ou dans les fichiers diffusés.
9. Le parcours storefront → base → admin → suivi passe en staging.
10. Les captures 320/375/390/414/1440 px sont validées sans erreur horizontale.
11. Les données Arrêté 640.26 et les codes préfectoraux utilisés ont été signés par la validation légale appropriée.
12. Les mentions ICE/IF/RC/RIB/adresse/CGV/CNDP sont complètes ou le lancement reste bloqué.
13. Le déploiement staging peut être rollbacké en moins de 5 minutes.
14. Les commandes publiques sont désactivées ou bloquées jusqu’à validation P0.

## KPIs

Tous les objectifs de seuil sont des propositions de cible MVP et doivent être baselines avant le pilote : `TODO_VERIFY`.

| KPI | Cible initiale proposée | Mesure |
| --- | --- | --- |
| Disponibilité API | 99.9 % sur période pilote | Monitoring uptime |
| Temps de déploiement staging | < 10 min | Durée CI/CD |
| RPO données métier | < 24 h ou cible DB stricte décidée | Sauvegarde/PITR |
| RTO incident majeur | < 30 min | Exercice restauration |
| LCP mobile | < 2.5 s sur 4G simulée | Lighthouse/Playwright |
| Bundle JS initial | Réduction vérifiable vs baseline POC | Rapport Vite |
| Taux d’échec checkout API | < 1 % hors abandon | Logs applicatifs sans PII |
| Taux d’échec transition KYC | < 1 % hors rejet métier | Journal d’audit |
| Taux d’upload rejeté malveillant | 100 % pour les cas définis | Test EICAR/fixtures |
| Erreurs HTTP 5xx | < 0.5 % sur période pilote | Monitoring |

## Sortie du périmètre

Toute intégration annoncée comme active doit avoir : contrat réel, clé/secrets, tests sandbox, doc de cycle de vie, webhook signé, alertes et plan de repli. Une fonctionnalité simulée reste explicitement étiquetée POC/démo.
