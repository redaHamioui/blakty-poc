# BLAKTY — Audit d’accessibilité et d’utilisabilité

## Mesures vérifiées

- **Progressive disclosure** : l’étape 1 ne demande que les champs utiles selon le contexte (ex. usage international affiché seulement lorsque pertinent).
- **Contrôles accessibles** :
  - Zones tactiles principales empilées sur mobile (`min-h-[54px]` dans le stepper mobile `GuidedOrderJourney`).
  - Attributs ARIA sur les polygones de la carte (`role="button"`, `tabIndex={0}`, `aria-pressed`, `aria-label`, navigation clavier `Entrée`/`Espace`).
  - Sélecteur `<select>` de secours couvrant les 12 régions administratives + champ de recherche préfecture/code.
  - Champs de formulaire associés à des `<label htmlFor>` explicites.
- **Clarté bilingue FR/AR** :
  - Isolation directionnelle `<bdi>` autour de la lettre arabe dans `TrackingPortalSection.tsx` (`dir="ltr"`) pour que `48120 | أ | 48` corresponde fidèlement à la lecture visuelle de la plaque.
  - Textes simplifiés sans jargon technique ni sigles internes.
- **Identité et contraste** :
  - Palette respectée (bordeaux `#7A1F2B` sur ivoire `#F8F4EC`, charbon `#231E1B`, sable `#EFE8DA`, olive `#3B5B40`, laiton `#A68446`) — zéro bleu.
  - Chiffres tabulaires (`tabular-nums`) sur les prix, codes préfectures et numéros de plaque.

## Limites connues à tester avant mise en production commerciale

- Audit manuel complet avec lecteur d’écran (VoiceOver / TalkBack / NVDA) sur les 4 étapes et en mode AR/RTL.
- Lisibilité du texte interne du SVG de la carte à très petite largeur (`320px`) : les étiquettes sont intégralement visibles sans rognage, mais un mode liste/sélecteur juste en dessous reste la méthode recommandée pour les utilisateurs ayant une faible acuité visuelle sur petit écran.
- Vérification complète du mode sombre en parcours AR/RTL dans une passe dédiée.
