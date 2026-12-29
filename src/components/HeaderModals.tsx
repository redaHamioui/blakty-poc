import { useRef, useState } from 'react';
import { useModalA11y } from '../hooks/useModalA11y';
import {
  Building2,
  CheckCircle2,
  Clock,
  MessageCircle,
  Package,
  Phone,
  Search,
  User,
  X,
} from 'lucide-react';
import { CONTACT_PHONE_DISPLAY, WHATSAPP_NUMBER } from '../data/catalog';
import { CommercialPricingConfig } from '../data/pricingConfig';
import { OrderRecord } from '../types/order';
import { PlateSvgRenderer } from './PlateSvgRenderer';

export type ActiveModal = 'tracking' | 'client' | 'b2b' | 'contact' | null;

interface HeaderModalsProps {
  activeModal: ActiveModal;
  onClose: () => void;
  orders: OrderRecord[];
  pricingConfig?: CommercialPricingConfig;
  onB2bRequest?: (summary: string) => void;
  onNotify: (msg: string) => void;
}

const STATUS_LABELS: Record<OrderRecord['status'], string> = {
  received: 'Demande reçue',
  kyc_validated: 'Carte Grise validée',
  production: 'En gravure / fabrication',
  shipped: 'Expédiée / en livraison',
  installation_scheduled: 'Pose planifiée (Oujda)',
  delivered: 'Livrée & posée',
  rejected: 'Rejetée / Non conforme',
  cancelled: 'Annulée',
};

const STATUS_STEP: Record<OrderRecord['status'], number> = {
  received: 1,
  kyc_validated: 2,
  production: 3,
  shipped: 4,
  installation_scheduled: 4,
  delivered: 5,
  rejected: 0,
  cancelled: 0,
};

export function HeaderModals({
  activeModal,
  onClose,
  orders,
  pricingConfig,
  onB2bRequest,
  onNotify,
}: HeaderModalsProps) {
  const [trackingInput, setTrackingInput] = useState('BK-2026-8492');
  const [b2bCompany, setB2bCompany] = useState('');
  const [b2bActivity, setB2bActivity] = useState('Garage / Atelier auto');
  const [b2bIce, setB2bIce] = useState('');
  const [b2bFleet, setB2bFleet] = useState('10 à 50 véhicules');
  const [b2bPhone, setB2bPhone] = useState('');
  const [b2bError, setB2bError] = useState<string | null>(null);
  const [b2bSent, setB2bSent] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useModalA11y({
    isOpen: Boolean(activeModal),
    onClose,
    containerRef: dialogRef,
    initialFocusRef: closeBtnRef,
  });

  if (!activeModal) return null;

  const modalTitle =
    activeModal === 'tracking'
      ? 'Suivi de Commande'
      : activeModal === 'client'
        ? 'Espace Client — Mes Commandes'
        : activeModal === 'b2b'
          ? 'Espace B2B — Flottes & Concessionnaires'
          : 'Contact & Assistance BLAKTY';

  const matchedOrder = orders.find(
    (o) => o.id.toUpperCase() === trackingInput.trim().toUpperCase()
  );

  const tier10 = pricingConfig?.volumeDiscount10Pct ?? 8;
  const tier50 = pricingConfig?.volumeDiscount50Pct ?? 15;
  const indicativeDiscount = b2bFleet.startsWith('10') ? tier10 : tier50;

  function handleB2bSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!b2bCompany.trim() || !b2bPhone.trim()) return;
    const cleanIce = b2bIce.replace(/\s/g, '');
    if (cleanIce && !/^\d{15}$/.test(cleanIce)) {
      setB2bError('L’ICE marocain doit contenir exactement 15 chiffres (ou être laissé vide pour une demande initiale).');
      return;
    }
    setB2bError(null);
    setB2bSent(true);
    onB2bRequest?.(
      `${b2bCompany.trim()} (${b2bActivity}, ${b2bFleet}${cleanIce ? `, ICE ${cleanIce}` : ''}) — remise indicative -${indicativeDiscount}%`
    );
    onNotify('Demande de devis BLAKTY PRO enregistrée localement');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-walnut/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-brass/50 bg-ivory dark:bg-walnut-surface text-charcoal dark:text-ivory shadow-2xl focus-visible:outline-none"
      >
        <div className="px-6 py-4 border-b border-sand-border dark:border-walnut-border flex items-center justify-between bg-white dark:bg-walnut">
          <div className="flex items-center gap-2">
            {activeModal === 'tracking' && <Package className="h-5 w-5 text-olive" />}
            {activeModal === 'client' && <User className="h-5 w-5 text-brass-text" />}
            {activeModal === 'b2b' && <Building2 className="h-5 w-5 text-olive" />}
            {activeModal === 'contact' && <Phone className="h-5 w-5 text-burgundy" />}
            <h3 className="text-base font-bold">{modalTitle}</h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-sand dark:hover:bg-walnut-surface focus-ring"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {activeModal === 'tracking' && (
            <div className="space-y-5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-brass-text absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder="BK-2026-8492"
                    className="w-full h-11 ps-10 pe-3 font-mono text-sm font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="text-stone dark:text-sand-soft">Récents :</span>
                {orders.slice(0, 3).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setTrackingInput(o.id)}
                    className="font-mono font-semibold text-olive dark:text-olive-light underline underline-offset-4"
                  >
                    {o.id}
                  </button>
                ))}
              </div>

              {matchedOrder ? (
                <div className="p-5 rounded-xl bg-white dark:bg-walnut border border-sand-border dark:border-walnut-border space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-lg font-extrabold">{matchedOrder.id}</p>
                      <p className="text-xs text-stone dark:text-sand-soft">
                        {matchedOrder.customer.fullName} · {matchedOrder.customer.city} · {matchedOrder.createdAt}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded text-xs font-semibold bg-olive/12 text-olive dark:text-olive-light border border-olive/30">
                      {STATUS_LABELS[matchedOrder.status]}
                    </span>
                  </div>

                  <div className="max-w-[280px]">
                    <PlateSvgRenderer config={matchedOrder.plate} compact />
                  </div>

                  <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {[
                      { step: 1, label: 'Reçue' },
                      { step: 2, label: 'KYC Validé' },
                      { step: 3, label: 'Emboutissage' },
                      { step: 4, label: 'Expédiée' },
                    ].map((st) => {
                      const done = STATUS_STEP[matchedOrder.status] >= st.step;
                      return (
                        <div
                          key={st.step}
                          className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                            done
                              ? 'border-olive/40 bg-olive/10 text-olive dark:text-olive-light font-semibold'
                              : 'border-sand-border dark:border-walnut-border text-stone dark:text-sand-soft'
                          }`}
                        >
                          {done ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <Clock className="h-3.5 w-3.5 shrink-0" />}
                          <span>{st.label}</span>
                        </div>
                      );
                    })}
                  </ol>
                </div>
              ) : (
                <p className="text-sm text-burgundy">
                  Aucun dossier trouvé pour « {trackingInput} ». Vérifiez le code reçu lors de la validation.
                </p>
              )}
            </div>
          )}

          {activeModal === 'client' && (
            <div className="space-y-4">
              <p className="text-sm text-stone dark:text-sand-soft">
                Retrouvez l’historique des plaques configurées et commandées depuis cet appareil.
              </p>
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 rounded-xl bg-white dark:bg-walnut border border-sand-border dark:border-walnut-border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-mono text-sm font-bold">{order.id}</p>
                      <p className="text-xs text-stone dark:text-sand-soft">
                        {order.plate.number} | {order.plate.arabicLetter} | {order.plate.prefectureCode} · {order.customer.city}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-sm text-burgundy">{order.totalDh} DH</span>
                      <span className="text-xs font-semibold text-olive dark:text-olive-light">
                        {STATUS_LABELS[order.status]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeModal === 'b2b' && (
            <div>
              {b2bSent ? (
                <div className="p-6 rounded-xl bg-white dark:bg-walnut border border-olive/40 text-center space-y-3">
                  <CheckCircle2 className="h-10 w-10 text-olive mx-auto" />
                  <h4 className="text-lg font-bold">Demande B2B transmise</h4>
                  <p className="text-sm text-stone dark:text-sand-soft">
                    Notre équipe grands comptes vous recontactera sous 2h ouvrées pour votre tarification flotte ({b2bFleet}).
                  </p>
                </div>
              ) : (
                <form onSubmit={handleB2bSubmit} className="space-y-4">
                  <p className="text-sm text-stone dark:text-sand-soft">
                    Offre BLAKTY PRO : tarifs dégressifs pilotés depuis l’administration pour garages, concessionnaires, loueurs LLD/LCD, flottes et revendeurs.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Raison sociale / Société *</label>
                      <input
                        type="text"
                        required
                        value={b2bCompany}
                        onChange={(e) => setB2bCompany(e.target.value)}
                        placeholder="Ex : Garage Oriental Auto"
                        className="w-full h-11 px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Activité</label>
                      <select
                        value={b2bActivity}
                        onChange={(e) => setB2bActivity(e.target.value)}
                        className="w-full h-11 px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut"
                      >
                        <option>Garage / Atelier auto</option>
                        <option>Concessionnaire automobile</option>
                        <option>Loueur LLD / LCD</option>
                        <option>Gestionnaire de flotte</option>
                        <option>Revendeur / Installateur partenaire</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">ICE (15 chiffres, optionnel)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={15}
                        value={b2bIce}
                        onChange={(e) => setB2bIce(e.target.value.replace(/\D/g, ''))}
                        placeholder="001234567000089"
                        className="w-full h-11 px-3 text-sm font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Volume estimé</label>
                      <select
                        value={b2bFleet}
                        onChange={(e) => setB2bFleet(e.target.value)}
                        className="w-full h-11 px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut"
                      >
                        <option>10 à 50 véhicules</option>
                        <option>50 à 200 véhicules</option>
                        <option>Plus de 200 véhicules</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Téléphone / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        value={b2bPhone}
                        onChange={(e) => setB2bPhone(e.target.value)}
                        placeholder="06 25 10 74 00"
                        className="w-full h-11 px-3 text-sm font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut"
                      />
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-sand dark:bg-walnut border border-sand-border dark:border-walnut-border text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="text-stone dark:text-sand-soft">
                      Palier de remise volume configuré (indicatif, soumis à validation commerciale) :
                    </span>
                    <span className="font-mono font-bold text-olive dark:text-olive-light">
                      -{indicativeDiscount}% sur plaques
                    </span>
                  </div>
                  {b2bError && <p className="text-xs font-semibold text-burgundy">{b2bError}</p>}
                  <button
                    type="submit"
                    className="w-full h-11 text-sm font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg transition-colors"
                  >
                    Enregistrer ma demande de devis BLAKTY PRO
                  </button>
                  <p className="text-[11px] text-stone dark:text-sand-soft">
                    Note prototype : demande enregistrée dans le journal local sans envoi automatique d’email ou WhatsApp.
                  </p>
                </form>
              )}
            </div>
          )}

          {activeModal === 'contact' && (
            <div className="space-y-4 text-sm">
              <p className="text-stone dark:text-sand-soft">
                Notre service client homologation vous accompagne du lundi au samedi de 9h à 19h pour vos plaques conformes à l’Arrêté n° 640.26.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={`tel:+${WHATSAPP_NUMBER}`}
                  className="p-4 rounded-xl bg-white dark:bg-walnut border border-sand-border dark:border-walnut-border flex items-center gap-3 hover:border-olive"
                >
                  <Phone className="h-5 w-5 text-burgundy" />
                  <div>
                    <p className="text-xs text-stone">Téléphone direct</p>
                    <p className="font-mono font-bold">{CONTACT_PHONE_DISPLAY}</p>
                  </div>
                </a>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-xl bg-white dark:bg-walnut border border-sand-border dark:border-walnut-border flex items-center gap-3 hover:border-olive"
                >
                  <MessageCircle className="h-5 w-5 text-olive" />
                  <div>
                    <p className="text-xs text-stone">WhatsApp Officiel</p>
                    <p className="font-mono font-bold">{CONTACT_PHONE_DISPLAY}</p>
                  </div>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
