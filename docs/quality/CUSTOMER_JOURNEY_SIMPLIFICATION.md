# BLAKTY — Simplification du parcours client

## Avant vs Après

| Aspect | Ancien parcours | Nouveau parcours guidé (4 étapes) |
| --- | --- | --- |
| Entrée | Plusieurs CTA, aperçu plaque Hero, navigation chargée, choix direct sur carte avant contexte | **Étape 1 — Véhicule** : dépôt immédiat de la carte grise (PDF/JPG/PNG, glisser-déposer, appareil photo mobile, aperçu, remplacement, suppression) ou saisie manuelle simple sans blocage. |
| Extraction documentaire | Risque de confusion sur les capacités OCR | **Honnête** : heuristique locale sur nom de fichier (`ocrAvailable: false`), bannière transparente indiquant qu’aucun OCR serveur n’est actif et que la confirmation utilisateur reste obligatoire. |
| Vérification légale | Informations dispersées et non reliées à la commande | **Étape 2 — Éligibilité** : diagnostic indicatif daté. Si `not_required`, propose d’aller voir les accessoires sans pousser à racheter une plaque ; si `manual_review`, orientation WhatsApp. |
| Configuration | Carte dupliquée et grand aperçu redondant | **Étape 3 — Plaque** : bloc unique regroupant carte des 12 régions, préfecture, code vérifié, aperçu compact, format, options et tarif. |
| Commande & paiement | Tunnel long et dense | **Étape 4 — Commande** : coordonnées, pose strictement limitée à Oujda, moyens de paiement **réellement actifs** uniquement (paiement à la livraison COD et virement/lien manuel ; carte en ligne honnêtement désactivée), CGV explicites et snapshot d’éligibilité conservé sur `OrderRecord`. |

## Confidentialité des documents (Loi 09-08 / CNDP)

Dans cette version MVP, les fichiers ajoutés restent localement dans le navigateur. Un avertissement clair à l’étape 1 rappelle que le stockage local n’est **pas** un coffre-fort commercial : avant mise en ligne commerciale, un stockage serveur privé chiffré avec RBAC, contrôle de type/contenu, antivirus, URLs signées non publiques, politique de rétention/suppression et formalités CNDP est obligatoire.
