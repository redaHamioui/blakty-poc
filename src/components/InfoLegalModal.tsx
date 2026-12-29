import { useRef } from 'react';
import { X } from 'lucide-react';
import { CONTACT_PHONE_DISPLAY } from '../data/catalog';
import { useModalA11y } from '../hooks/useModalA11y';

export type InfoModalKey =
  | 'delivery'
  | 'installation'
  | 'payment'
  | 'returns'
  | 'faq'
  | 'legal'
  | 'privacy'
  | 'cgv'
  | 'cookies'
  | null;

interface InfoLegalModalProps {
  activeKey: InfoModalKey;
  onClose: () => void;
}

const MODAL_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  { title: string; subtitle: string; sections: { heading: string; body: string }[] }
> = {
  delivery: {
    title: 'Informations de livraison',
    subtitle: 'Zones et délais estimatifs (réseau Maroc)',
    sections: [
      {
        heading: 'Zones tarifaires configurées',
        body: 'Oriental (Oujda, Berkane, Nador, Taourirt, Jerada, Figuig) : 20 DH (est. 24h ouvrées). Grandes villes (Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir…) : 30 DH (est. 24–48h ouvrées). Provinces du Sud (Guelmim, Laâyoune, Dakhla…) : 40 DH (est. 48–72h ouvrées).',
      },
      {
        heading: 'Suivi & transporteurs',
        body: 'Les tarifs de livraison sont pilotables depuis l’espace Administration → Gestion des Prix. Les connecteurs API transporteurs ne sont pas encore raccordés dans ce prototype MVP.',
      },
    ],
  },
  installation: {
    title: 'Conditions de pose & installation',
    subtitle: 'Couverture opérationnelle confirmée',
    sections: [
      {
        heading: 'Oujda — Service confirmé',
        body: 'La pose par rivets est proposée uniquement à Oujda au tarif paramétré (40 DH TTC par défaut, sur rendez-vous).',
      },
      {
        heading: 'Hors Oujda',
        body: 'Aucune installation directe n’est confirmée hors d’Oujda à ce stade. Le tunnel de commande bloque automatiquement l’option de pose en dehors d’Oujda afin d’éviter toute promesse non tenue.',
      },
    ],
  },
  payment: {
    title: 'Modes de paiement',
    subtitle: 'Statut opérationnel réel dans ce MVP',
    sections: [
      {
        heading: 'Paiement à la livraison (COD)',
        body: 'Règlement en espèces lors de la remise du colis au Maroc. Opérationnel dans le tunnel de commande (aucun encaissement en ligne).',
      },
      {
        heading: 'Virement bancaire / Lien manuel',
        body: 'Option manuelle sur confirmation : le RIB ou lien officiel est transmis par l’équipe après contrôle documentaire. La commande reste en attente jusqu’au rapprochement.',
      },
      {
        heading: 'Carte bancaire en ligne (indisponible)',
        body: 'Suite à la réforme de l’acquisition au Maroc (décision Conseil de la Concurrence n° 152/D/2024), le paiement en ligne exige un contrat commercial actif auprès d’un acquéreur/PSP agréé (ex. Naps ePay, acquéreur switch CMI, Payzone VPS) et une validation webhook signée côté serveur. Aucune carte n’est acceptée ni stockée sur cette version.',
      },
    ],
  },
  returns: {
    title: 'Retours & fabrication sur-mesure',
    subtitle: 'Conditions applicables aux plaques et accessoires',
    sections: [
      {
        heading: 'Plaques d’immatriculation personnalisées',
        body: 'Chaque plaque étant fabriquée à la demande selon votre numéro d’immatriculation et après vérification de votre Carte Grise, elle ne peut pas faire l’objet d’un remboursement après lancement en fabrication, sauf défaut matériel ou erreur d’atelier.',
      },
      {
        heading: 'Accessoires standards',
        body: 'Les modalités commerciales définitives de retour et d’échange seront publiées lors de l’ouverture contractuelle avec nos fournisseurs.',
      },
    ],
  },
  faq: {
    title: 'Questions fréquentes (FAQ)',
    subtitle: 'Réponses courtes et vérifiées',
    sections: [
      {
        heading: 'Dois-je changer mes plaques avant le 31/12/2026 ?',
        body: 'Selon les communications publiques relatives à l’Arrêté n° 640.26 (BO n° 7531), l’échéance du 31/12/2026 concerne uniquement les véhicules circulant à l’international. Pour la circulation strictement nationale, le remplacement intervient lors de la prochaine mutation (cession).',
      },
      {
        heading: 'Pourquoi la carte propose-t-elle 12 régions et plusieurs préfectures ?',
        body: 'Au Maroc, le code numérique d’une plaque identifie la préfecture ou la province, et non la région administrative. Vous choisissez donc d’abord la région sur la carte, puis votre préfecture ou province pour obtenir le code correspondant.',
      },
      {
        heading: 'BLAKTY accède-t-elle aux services de la NARSA ?',
        body: 'Dans ce POC, BLAKTY n’accède à aucun système de la NARSA. La plateforme est privée et indépendante. Les informations présentées ne constituent pas une décision officielle; les règles non vérifiées restent à confirmer auprès des sources compétentes.',
      },
      {
        heading: 'Puis-je poser des films teintés foncés à l’avant ?',
        body: 'Non. Au Maroc (Loi n° 52-05, Art. 92), le pare-brise et les vitres avant doivent conserver une transmission lumineuse minimale de 70 %. Aucune dérogation administrative n’est délivrée pour le teintage avant.',
      },
    ],
  },
  legal: {
    title: 'Mentions légales',
    subtitle: 'Identité de la plateforme',
    sections: [
      {
        heading: 'Éditeur',
        body: `BLAKTY (blakty.com) — Plateforme privée indépendante, non affiliée à la NARSA ni à aucun organisme public. Contact vérifié : contact@blakty.ma · ${CONTACT_PHONE_DISPLAY}. Localisation opérationnelle confirmée : Oujda, Maroc.`,
      },
      {
        heading: 'Données incomplètes avant mise en ligne commerciale',
        body: 'Raison sociale complète, ICE, RC, adresse postale exacte et nom du directeur de publication doivent être renseignés avant la mise en production commerciale.',
      },
    ],
  },
  privacy: {
    title: 'Politique de confidentialité (Loi n° 09-08 — CNDP)',
    subtitle: 'Traitement des données personnelles et de la Carte Grise',
    sections: [
      {
        heading: 'Finalité, destinataires & droits',
        body: 'La Carte Grise est collectée exclusivement afin de vérifier les informations d’immatriculation nécessaires à la fabrication de votre plaque sur-mesure. L’accès est réservé au personnel habilité BLAKTY (jamais exposée en URL publique, journaux applicatifs ou outils d’analyse). Conformément à la Loi n° 09-08, vous disposez d’un droit d’accès, de rectification et d’opposition via contact@blakty.ma.',
      },
      {
        heading: 'Conservation, suppression & localisation (MVP vs Production)',
        body: 'Version MVP actuelle : traitement strictement local dans votre navigateur (localStorage), sans envoi vers un serveur distant. Production : stockage objet privé chiffré hors racine publique, contrôle d’accès RBAC, validation MIME serveur, purge planifiée après clôture de la commande.',
      },
      {
        heading: 'Formalités CNDP obligatoires avant collecte réelle',
        body: 'Une simple case à cocher ne remplace pas les formalités légales : déclaration normale e-commerce (F211), demande d’autorisation préalable si collecte de numéro CNI ou données sensibles (F112), et autorisation de transfert à l’étranger (F118) si l’hébergement ou le stockage est situé hors du Maroc.',
      },
    ],
  },
  cgv: {
    title: 'Conditions Générales de Vente (CGV)',
    subtitle: 'Version indicative pré-production',
    sections: [
      {
        heading: 'Validation documentaire obligatoire',
        body: 'Toute fabrication de plaque d’immatriculation est conditionnée à la réception et à la vérification humaine d’un certificat d’immatriculation (Carte Grise) valide et concordant.',
      },
      {
        heading: 'Prix verrouillés à la commande',
        body: 'Chaque commande enregistre un instantané tarifaire figé (priceSnapshot) garantissant que les modifications ultérieures effectuées dans l’administration ne changent jamais le montant d’une commande déjà passée.',
      },
    ],
  },
  cookies: {
    title: 'Politique relative aux cookies & stockage local',
    subtitle: 'Transparence technique',
    sections: [
      {
        heading: 'Stockage fonctionnel uniquement',
        body: 'BLAKTY utilise uniquement le stockage local du navigateur (localStorage) pour conserver votre panier, vos commandes de démonstration et la configuration tarifaire. Aucun cookie publicitaire ni traceur tiers n’est chargé.',
      },
    ],
  },
};

export function InfoLegalModal({ activeKey, onClose }: InfoLegalModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useModalA11y({
    isOpen: Boolean(activeKey),
    onClose,
    containerRef: dialogRef,
    initialFocusRef: closeBtnRef,
  });

  if (!activeKey) return null;
  const content = MODAL_CONTENT[activeKey];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-walnut/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-brass/50 bg-ivory dark:bg-walnut-surface text-charcoal dark:text-ivory shadow-2xl focus-visible:outline-none"
      >
        <div className="px-6 py-4 border-b border-sand-border dark:border-walnut-border bg-white dark:bg-walnut flex items-center justify-between sticky top-0 z-10">
          <div>
            <h3 className="text-base font-bold">{content.title}</h3>
            <p className="text-xs text-stone dark:text-sand-soft">{content.subtitle}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-sand dark:hover:bg-walnut-surface focus-ring"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6 space-y-5">
          {content.sections.map((sec) => (
            <div key={sec.heading} className="space-y-1.5">
              <h4 className="text-sm font-bold text-burgundy dark:text-brass-pale">
                {sec.heading}
              </h4>
              <p className="text-sm text-charcoal-soft dark:text-sand leading-relaxed">
                {sec.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
