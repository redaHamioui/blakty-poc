import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Landmark,
  Lock,
  MessageCircle,
  ShieldCheck,
  Trash2,
  Truck,
  UploadCloud,
} from 'lucide-react';
import {
  ACCESSORIES_CATALOG,
  CONTACT_PHONE_DISPLAY,
  MOROCCO_DELIVERY_CITIES,
  WHATSAPP_NUMBER,
  buildInitialTimeline,
  formatWhatsAppOrderMessage,
  generateTrackingCode,
} from '../data/catalog';
import {
  CommercialPricingConfig,
  computeOrderPricingSnapshot,
  getInstallationAvailability,
  getManagedPrice,
} from '../data/pricingConfig';
import { validateKycUploadFile } from '../data/plateValidation';
import { buildDefaultDocumentMetadata } from '../lib/documentWorkflow';
import {
  PAYMENT_METHODS_CONFIG,
  createPaymentTransaction,
  getActiveCustomerPaymentMethods,
} from '../lib/payments';
import {
  CartItem,
  KycDocument,
  OrderReason,
  OrderRecord,
  OrderingMode,
  PaymentMethod,
  PaymentTransaction,
  PlateConfig,
  RivetCapColor,
} from '../types/order';
import { PlateSvgRenderer } from './PlateSvgRenderer';

interface CheckoutFunnelProps {
  plateConfig: PlateConfig;
  orderingMode: OrderingMode;
  onOrderingModeChange: (mode: OrderingMode) => void;
  pricingConfig: CommercialPricingConfig;
  onPlateConfigChange: (next: PlateConfig) => void;
  selectedExtraAccessoryIds: string[];
  onToggleExtraAccessory: (id: string) => void;
  cartItems?: CartItem[];
  onOrderCreated: (order: OrderRecord, transaction: PaymentTransaction) => void;
  onNotify: (msg: string) => void;
}

const STEPS = [
  { id: 1, label: 'Modèle' },
  { id: 2, label: 'Coordonnées' },
  { id: 3, label: 'KYC Carte Grise' },
  { id: 4, label: 'Options & Validation' },
] as const;

export function CheckoutFunnel({
  plateConfig,
  orderingMode,
  onOrderingModeChange,
  pricingConfig,
  onPlateConfigChange,
  selectedExtraAccessoryIds,
  onToggleExtraAccessory,
  cartItems = [],
  onOrderCreated,
  onNotify,
}: CheckoutFunnelProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('Oujda');
  const [address, setAddress] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // KYC Upload State
  const [kycDoc, setKycDoc] = useState<KycDocument | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [kycError, setKycError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  // Upsells, motif, pose & Payment
  const [orderReason, setOrderReason] = useState<OrderReason>('norm_640_26');
  const [installationRequested, setInstallationRequested] = useState(false);
  const [rivetsKit, setRivetsKit] = useState(false);
  const [rivetColor, setRivetColor] = useState<RivetCapColor>('black');
  const [antiVibration, setAntiVibration] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [acceptedCgv, setAcceptedCgv] = useState(false);

  // Confirmation
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  // Les aperçus images sont convertis en Data URL afin de rester lisibles dans le Coffre-fort KYC Admin

  const rivetsUnitPrice = getManagedPrice(pricingConfig, 'upsell-rivets-kit', 25);
  const antiVibUnitPrice = getManagedPrice(pricingConfig, 'upsell-anti-vibration', 49);
  const rivetsTotal = rivetsKit ? rivetsUnitPrice : 0;
  const antiVibTotal = antiVibration ? antiVibUnitPrice : 0;
  const extraShopTotal = selectedExtraAccessoryIds.reduce((sum, id) => {
    const item = ACCESSORIES_CATALOG.find((a) => a.id === id);
    if (!item || id === 'rivets-kit' || id === 'anti-vibration') return sum;
    return sum + getManagedPrice(pricingConfig, id, item.priceDh);
  }, 0);
  const installationInfo = getInstallationAvailability(pricingConfig, city);
  const pricingSnapshot = computeOrderPricingSnapshot({
    pricing: pricingConfig,
    plate: plateConfig,
    rivetsTotalDh: rivetsTotal,
    antiVibrationTotalDh: antiVibTotal,
    extraAccessoriesTotalDh: extraShopTotal,
    cartItems,
    city,
    installationRequested,
  });
  const plateSubtotal = pricingSnapshot.plateSubtotalDh;
  const delivery = {
    feeDh: pricingSnapshot.deliveryFeeDh,
    zoneLabel: pricingSnapshot.deliveryZoneLabel,
  };
  const grandTotal = pricingSnapshot.totalDh;

  // Synchroniser si l'utilisateur a ajouté kits depuis E-Shop
  useEffect(() => {
    if (selectedExtraAccessoryIds.includes('rivets-kit')) setRivetsKit(true);
    if (selectedExtraAccessoryIds.includes('anti-vibration')) setAntiVibration(true);
  }, [selectedExtraAccessoryIds]);

  function validateStep2(): boolean {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 3) {
      errors.fullName = 'Veuillez renseigner votre nom complet.';
    }
    const cleanPhone = whatsapp.replace(/[\s\-().]/g, '');
    if (!/^(\+212|00212|0)[5-7]\d{8}$/.test(cleanPhone)) {
      errors.whatsapp = 'Numéro WhatsApp marocain invalide (ex : 06 25 10 74 00).';
    }
    if (!city.trim()) {
      errors.city = 'Sélectionnez une ville de livraison.';
    }
    if (address.trim().length < 8) {
      errors.address = 'Indiquez une adresse précise (quartier, rue, N°).';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleNextStep() {
    if (step === 1) {
      if (
        orderingMode === 'manual' &&
        (!/^\d{1,5}$/.test(plateConfig.number) || Number(plateConfig.number) < 1)
      ) {
        setFormErrors({ plate: 'Veuillez saisir un numéro de plaque valide (1 à 5 chiffres) ou passer en Commande Express.' });
        return;
      }
      setFormErrors({});
      setStep(2);
    } else if (step === 2) {
      if (validateStep2()) setStep(3);
    } else if (step === 3) {
      if (!kycDoc || !kycDoc.validated) {
        setKycError('Veuillez importer et valider la photo ou le PDF de la Carte Grise avant de continuer.');
        return;
      }
      setKycError(null);
      setStep(4);
    }
  }

  function simulateScan(doc: KycDocument) {
    setKycError(null);
    setKycDoc({ ...doc, validated: false });
    setIsScanning(true);
    setScanProgress(18);

    [46, 76, 100].forEach((val, idx) => {
      window.setTimeout(() => {
        setScanProgress(val);
        if (val === 100) {
          setIsScanning(false);
          setKycDoc({ ...doc, validated: true });
          onNotify('Fichier reçu localement — contrôle manuel requis avant fabrication');
        }
      }, 240 * (idx + 1));
    });
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    const validation = validateKycUploadFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!validation.valid) {
      setKycError(validation.error);
      return;
    }
    const formattedSize = `${(file.size / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`;
    const uploadedAt = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    if (validation.kind === 'image') {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : null;
        simulateScan({
          name: file.name,
          size: formattedSize,
          type: 'Image HD',
          previewUrl: dataUrl,
          uploadedAt,
          validated: false,
        });
      };
      reader.readAsDataURL(file);
      return;
    }

    simulateScan({
      name: file.name,
      size: formattedSize,
      type: 'PDF',
      previewUrl: null,
      uploadedAt,
      validated: false,
    });
  }

  function handleDemoKyc() {
    simulateScan({
      name: `carte-grise-${plateConfig.number || '48120'}-${plateConfig.prefectureCode}.pdf`,
      size: '1,34 Mo',
      type: 'Spécimen PDF',
      previewUrl: null,
      uploadedAt: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      validated: false,
    });
  }

  function handleSubmitOrder() {
    if (!acceptedCgv) {
      setFormErrors({ cgv: 'Vous devez accepter les CGV spécifiques aux plaques sur-mesure.' });
      return;
    }
    const activePaymentSpec = PAYMENT_METHODS_CONFIG.find((m) => m.id === paymentMethod);
    if (!activePaymentSpec || !activePaymentSpec.operational) {
      setFormErrors({ payment: 'Ce mode de paiement n’est pas disponible en production.' });
      return;
    }
    setFormErrors({});
    const orderId = generateTrackingCode();
    const nowIso = new Date().toISOString();
    const createdAt = new Date().toLocaleDateString('fr-FR') + ' · ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const parcelNumber = 'EN-ATTENTE';
    const paymentTx = createPaymentTransaction({
      orderId,
      amountDh: pricingSnapshot.totalDh,
      paymentMethod,
      nowIso,
    });
    const newOrder: OrderRecord = {
      id: orderId,
      createdAt,
      status: 'received',
      carrier: 'Cathedis (Cat)',
      parcelNumber,
      timeline: buildInitialTimeline(createdAt, 'received', 'Cathedis (Cat)', parcelNumber),
      plate: { ...plateConfig },
      orderingMode,
      customer: {
        fullName: fullName.trim(),
        whatsapp: whatsapp.trim(),
        city,
        address: address.trim(),
      },
      kycDocName: kycDoc?.name ?? 'document-kyc.pdf',
      kycStatus: 'en cours de contrôle',
      documentStatus: 'uploaded',
      documentMeta: buildDefaultDocumentMetadata(nowIso),
      kycPreviewUrl: kycDoc?.previewUrl ?? null,
      kycEncrypted: false,
      isB2b: false,
      options: {
        rivetsKit,
        rivetColor,
        antiVibration,
        extraAccessoryIds: [...selectedExtraAccessoryIds],
      },
      paymentMethod,
      paymentStatus: paymentTx.status,
      merchantTransactionRef: paymentTx.merchantTransactionRef,
      totalDh: pricingSnapshot.totalDh,
      kind: selectedExtraAccessoryIds.length > 0 || cartItems.length > 0 ? 'mixte' : 'plaque',
      orderReason,
      installationRequested: pricingSnapshot.installationRequested,
      priceSnapshot: pricingSnapshot,
    };
    setConfirmedOrder(newOrder);
    onOrderCreated(newOrder, paymentTx);
    onNotify(`Commande ${newOrder.id} enregistrée — document en attente de vérification`);
  }

  function handleNewOrder() {
    setConfirmedOrder(null);
    setStep(1);
    setAcceptedCgv(false);
    setFormErrors({});
  }

  if (confirmedOrder) {
    const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${formatWhatsAppOrderMessage(confirmedOrder)}`;
    return (
      <section id="commande" className="py-16 lg:py-20 border-t border-sand-border dark:border-walnut-border">
        <div className="max-w-4xl mx-auto px-6">
          <div className="rounded-2xl border border-olive/40 bg-white dark:bg-walnut-surface overflow-hidden">
            <div className="p-8 bg-walnut text-ivory text-center border-b border-brass/40">
              <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-olive text-white flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <p className="text-xs font-mono uppercase tracking-widest text-brass-pale mb-2">
                Commande enregistrée · Dossier KYC reçu
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Merci {confirmedOrder.customer.fullName.split(' ')[0]} — Numéro de suivi généré
              </h2>
              <div className="mt-5 inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-walnut-surface border border-brass/60">
                <span className="text-xs text-sand-soft">Code de suivi :</span>
                <span className="font-mono text-2xl font-extrabold tracking-wider text-ivory">
                  {confirmedOrder.id}
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-6 p-5 rounded-xl bg-sand dark:bg-walnut border border-sand-border dark:border-walnut-border flex items-center justify-center">
                  <div className="w-full max-w-[300px]">
                    <PlateSvgRenderer config={confirmedOrder.plate} />
                  </div>
                </div>
                <div className="md:col-span-6 space-y-2 text-sm">
                  <div className="flex justify-between border-b border-sand dark:border-walnut-border pb-2">
                    <span className="text-stone dark:text-sand-soft">Livraison</span>
                    <span className="font-semibold text-charcoal dark:text-ivory">{confirmedOrder.customer.city}</span>
                  </div>
                  <div className="flex justify-between border-b border-sand dark:border-walnut-border pb-2">
                    <span className="text-stone dark:text-sand-soft">Pièce KYC</span>
                    <span className="font-semibold text-olive dark:text-olive-light truncate max-w-[190px]">{confirmedOrder.kycDocName}</span>
                  </div>
                  <div className="flex justify-between border-b border-sand dark:border-walnut-border pb-2">
                    <span className="text-stone dark:text-sand-soft">Paiement</span>
                    <span className="font-semibold text-charcoal dark:text-ivory">
                      {confirmedOrder.paymentMethod === 'cod'
                        ? 'Paiement à la livraison (COD)'
                        : confirmedOrder.paymentMethod === 'transfer'
                          ? 'Virement bancaire'
                          : 'Carte bancaire (CMI)'}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="font-bold text-charcoal dark:text-ivory">Total TTC</span>
                    <span className="font-extrabold text-xl text-burgundy font-tabular">
                      {confirmedOrder.totalDh} DH
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-sand-border dark:border-walnut-border">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-12 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  Confirmer sur WhatsApp ({CONTACT_PHONE_DISPLAY.replace(/\s/g, '')})
                </a>
                <button
                  type="button"
                  onClick={handleNewOrder}
                  className="h-12 px-5 text-sm font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border hover:bg-sand rounded-lg transition-colors"
                >
                  Configurer une autre plaque
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="commande" className="py-16 lg:py-20 border-t border-sand-border dark:border-walnut-border">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-brass-text dark:text-brass-pale mb-2">
            Tunnel de commande sécurisé · KYC Loi 09-08
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-charcoal dark:text-ivory text-balance">
            Finalisez votre commande en 4 étapes simples
          </h2>
        </div>

        {/* Barre d'étapes */}
        <ol className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {STEPS.map((s) => {
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.id < step) setStep(s.id as 1 | 2 | 3 | 4);
                  }}
                  disabled={s.id > step}
                  className={`w-full p-3.5 rounded-xl border text-start flex items-center gap-3 transition-colors ${
                    isActive
                      ? 'bg-walnut text-ivory border-brass'
                      : isDone
                        ? 'bg-white dark:bg-walnut-surface text-olive dark:text-olive-light border-olive/40'
                        : 'bg-sand/60 dark:bg-walnut/60 text-stone dark:text-sand-soft border-sand-border dark:border-walnut-border cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isActive
                        ? 'bg-burgundy text-white'
                        : isDone
                          ? 'bg-olive text-white'
                          : 'bg-sand-border dark:bg-walnut-border text-stone dark:text-sand-soft'
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : s.id}
                  </span>
                  <span className="text-xs font-semibold leading-tight">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Formulaire actif */}
          <div className="lg:col-span-8 rounded-2xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-6 sm:p-8">
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-charcoal dark:text-ivory">
                    Étape 1 : Configuration &amp; Modèle
                  </h3>
                  <p className="text-sm text-stone dark:text-sand-soft mt-1">
                    Vérifiez le modèle sélectionné et ajustez la quantité avant de saisir vos coordonnées.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOrderingModeChange('manual')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      orderingMode === 'manual'
                        ? 'bg-burgundy text-white border-burgundy'
                        : 'bg-ivory dark:bg-walnut border-sand-strong dark:border-walnut-border'
                    }`}
                  >
                    Option 1 · Configurer manuellement
                  </button>
                  <button
                    type="button"
                    onClick={() => onOrderingModeChange('express')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      orderingMode === 'express'
                        ? 'bg-olive text-white border-olive'
                        : 'bg-ivory dark:bg-walnut border-sand-strong dark:border-walnut-border'
                    }`}
                  >
                    Option 2 · Express (Carte Grise)
                  </button>
                </div>

                {orderingMode === 'express' ? (
                  <div className="p-5 rounded-xl bg-olive/10 border border-olive/35 space-y-1.5 text-sm">
                    <p className="font-bold text-charcoal dark:text-ivory">
                      Commande Express activée — aucune saisie d’immatriculation requise
                    </p>
                    <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                      Vous préférez ne pas remplir les informations d’immatriculation ? Téléversez simplement votre carte grise à l’étape 3. Notre équipe vérifiera les informations nécessaires avant tout lancement en fabrication.
                    </p>
                  </div>
                ) : (
                  <div className="p-6 rounded-xl bg-sand dark:bg-walnut border border-sand-border dark:border-walnut-border flex flex-col sm:flex-row items-center gap-6">
                    <div className="w-full max-w-[310px] shrink-0">
                      <PlateSvgRenderer config={plateConfig} />
                    </div>
                    <div className="text-sm space-y-1.5 text-center sm:text-start">
                      <p className="font-bold text-charcoal dark:text-ivory">
                        Immatriculation : {plateConfig.number} | {plateConfig.arabicLetter} | {plateConfig.prefectureCode}
                      </p>
                      <p className="text-xs text-stone dark:text-sand-soft">
                        Bandeau MA international : {plateConfig.internationalBand ? 'Activé (Arrêté 640.26)' : 'Désactivé'}
                      </p>
                      <a
                        href="#configurateur"
                        className="inline-block pt-1 text-xs font-semibold text-olive dark:text-olive-light underline underline-offset-4"
                      >
                        Modifier la plaque dans le configurateur
                      </a>
                    </div>
                  </div>
                )}

                {formErrors.plate && (
                  <p className="text-xs font-semibold text-burgundy">{formErrors.plate}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {([
                    { id: 'unit' as const, label: 'Unité (Avant ou Arrière)', price: getManagedPrice(pricingConfig, plateConfig.format === 'car-rear' ? 'plate-car-rear' : 'plate-car-front', 99) },
                    { id: 'pair' as const, label: 'Paire (Avant + Arrière)', price: getManagedPrice(pricingConfig, 'plate-car-pair', 189) },
                    { id: 'moto' as const, label: 'Moto Norme 2027', price: getManagedPrice(pricingConfig, 'plate-moto', 89) },
                  ]).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() =>
                        onPlateConfigChange({
                          ...plateConfig,
                          quantityMode: q.id,
                          format: q.id === 'moto' ? 'moto' : plateConfig.format === 'moto' ? 'car-front' : plateConfig.format,
                        })
                      }
                      className={`p-4 rounded-xl border text-start transition-colors ${
                        plateConfig.quantityMode === q.id
                          ? 'border-olive bg-olive/8 dark:bg-olive/25'
                          : 'border-sand-border dark:border-walnut-border hover:border-brass'
                      }`}
                    >
                      <span className="block text-sm font-bold text-charcoal dark:text-ivory">{q.price} DH</span>
                      <span className="block text-xs text-stone dark:text-sand-soft mt-0.5">{q.label}</span>
                    </button>
                  ))}
                </div>

                {/* Motif réglementaire de commande */}
                <div>
                  <label htmlFor="order-reason-select" className="block text-xs font-semibold text-charcoal-soft dark:text-sand mb-1.5">
                    Motif de la commande
                  </label>
                  <select
                    id="order-reason-select"
                    value={orderReason}
                    onChange={(e) => setOrderReason(e.target.value as OrderReason)}
                    className="w-full h-11 px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
                  >
                    <option value="norm_640_26">Mise en conformité Arrêté n° 640.26 (circulation internationale / MA intégré)</option>
                    <option value="damaged">Remplacement — Plaque abîmée ou illisible</option>
                    <option value="lost_stolen">Remplacement — Perte ou vol (déclaration requise)</option>
                    <option value="new_vehicle">Première immatriculation / Véhicule neuf</option>
                    <option value="mutation">Mutation / Changement de propriétaire</option>
                  </select>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-bold text-charcoal dark:text-ivory">
                    Étape 2 : Coordonnées de livraison
                  </h3>
                  <p className="text-sm text-stone dark:text-sand-soft mt-1">
                    Expédition rapide sous 24h à 48h ouvrées partout au Maroc.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ord-name" className="block text-xs font-semibold text-charcoal-soft dark:text-sand mb-1.5">
                      Nom complet *
                    </label>
                    <input
                      id="ord-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex : Karim Benali"
                      className="w-full h-11 px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
                    />
                    {formErrors.fullName && <p className="mt-1 text-xs text-burgundy">{formErrors.fullName}</p>}
                  </div>

                  <div>
                    <label htmlFor="ord-wa" className="block text-xs font-semibold text-charcoal-soft dark:text-sand mb-1.5">
                      Téléphone WhatsApp *
                    </label>
                    <input
                      id="ord-wa"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="06 25 10 74 00"
                      className="w-full h-11 px-3.5 text-sm font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
                    />
                    {formErrors.whatsapp && <p className="mt-1 text-xs text-burgundy">{formErrors.whatsapp}</p>}
                  </div>

                  <div>
                    <label htmlFor="ord-city" className="block text-xs font-semibold text-charcoal-soft dark:text-sand mb-1.5">
                      Ville de livraison au Maroc *
                    </label>
                    <select
                      id="ord-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
                    >
                      {MOROCCO_DELIVERY_CITIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ord-addr" className="block text-xs font-semibold text-charcoal-soft dark:text-sand mb-1.5">
                      Adresse exacte de livraison *
                    </label>
                    <textarea
                      id="ord-addr"
                      rows={3}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Quartier, boulevard / rue, immeuble, appartement ou point de repère..."
                      className="w-full p-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
                    />
                    {formErrors.address && <p className="mt-1 text-xs text-burgundy">{formErrors.address}</p>}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-bold text-charcoal dark:text-ivory">
                    Étape 3 : KYC Véhicule — Upload Carte Grise
                  </h3>
                  <p className="text-sm text-stone dark:text-sand-soft mt-1">
                    Obligation légale NARSA : la vérification de la Carte Grise garantit la conformité et l’authenticité de la frappe.
                  </p>
                </div>

                <input
                  ref={fileRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="sr-only"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />

                {!kycDoc ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                      isDragging
                        ? 'border-olive bg-olive/8'
                        : 'border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut hover:border-olive'
                    }`}
                  >
                    <div className="mx-auto mb-3 h-12 w-12 rounded-lg bg-olive/10 text-olive dark:text-olive-light flex items-center justify-center">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-charcoal dark:text-ivory">
                      Déposez la photo ou le PDF de votre Carte Grise
                    </p>
                    <p className="text-xs text-stone dark:text-sand-soft mt-1">
                      PDF, JPG/JPEG ou PNG · 10 Mo max · Photo caméra mobile prise en charge
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="h-10 px-4 text-xs font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg transition-colors"
                      >
                        Choisir un fichier
                      </button>
                      <button
                        type="button"
                        onClick={() => cameraRef.current?.click()}
                        className="h-10 px-4 text-xs font-semibold text-olive dark:text-olive-light bg-white dark:bg-walnut-surface border border-olive/45 hover:bg-olive/10 rounded-lg transition-colors"
                      >
                        Prendre en photo (mobile)
                      </button>
                      <button
                        type="button"
                        onClick={handleDemoKyc}
                        className="h-10 px-4 text-xs font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:bg-sand rounded-lg transition-colors"
                      >
                        Utiliser un spécimen démo
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {kycDoc.previewUrl ? (
                          <img
                            src={kycDoc.previewUrl}
                            alt="Aperçu Carte Grise"
                            className="h-14 w-20 object-cover rounded border border-sand-strong shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-lg bg-brass/15 text-brass-text dark:text-brass-pale flex items-center justify-center shrink-0">
                            <FileCheck2 className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-charcoal dark:text-ivory truncate">{kycDoc.name}</p>
                          <p className="text-xs text-stone dark:text-sand-soft">{kycDoc.type} · {kycDoc.size}</p>
                          {kycDoc.validated && (
                            <p className="text-xs font-semibold text-brass-text dark:text-brass-pale mt-0.5 inline-flex items-center gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Statut : reçu (non vérifié) — contrôle humain requis avant fabrication
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-olive dark:text-olive-light border border-olive/40 rounded-lg hover:bg-olive/10"
                        >
                          Remplacer
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setKycDoc(null);
                            setScanProgress(0);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-charcoal-soft dark:text-ivory hover:text-burgundy border border-sand-strong dark:border-walnut-border rounded-lg"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Retirer
                        </button>
                      </div>
                    </div>
                    {isScanning && (
                      <div className="mt-4">
                        <div className="h-1.5 w-full rounded-full bg-sand-border overflow-hidden">
                          <div className="h-full bg-olive transition-all duration-200" style={{ width: `${scanProgress}%` }} />
                        </div>
                        <p className="text-[11px] text-stone mt-1.5">Chargement et contrôle format/taille... {scanProgress}%</p>
                      </div>
                    )}
                  </div>
                )}

                {kycError && <p className="text-xs font-semibold text-burgundy">{kycError}</p>}

                {/* Avertissement juridique Loi 09-08 & CNDP */}
                <div className="p-4 rounded-xl bg-ivory dark:bg-walnut border border-brass/50 text-xs text-stone dark:text-sand-soft leading-relaxed space-y-1.5">
                  <p className="font-bold text-charcoal dark:text-ivory inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-brass-text" />
                    Protection des données — Loi n° 09-08 (CNDP)
                  </p>
                  <p>
                    <strong>Finalité :</strong> vérification des informations d’immatriculation avant fabrication. Aucun OCR automatique obligatoire : notre équipe contrôle la pièce manuellement (jamais d’URL publique ni d’exposition dans les logs).
                  </p>
                  <p>
                    <strong>Mode MVP actuel :</strong> fichier conservé uniquement dans le navigateur local (<code>localStorage</code>), sans envoi serveur. En production : stockage privé chiffré, contrôle RBAC, politique de purge après livraison et formalités CNDP (F211 / F112 si CNI / F118 si hébergement hors Maroc).
                  </p>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-charcoal dark:text-ivory">
                    Étape 4 : Options, Upsell &amp; Paiement
                  </h3>
                  <p className="text-sm text-stone dark:text-sand-soft mt-1">
                    Ajoutez vos accessoires de montage homologués et choisissez votre mode de règlement.
                  </p>
                </div>

                {/* Upsells */}
                <div className="space-y-3">
                  <label className="flex items-start justify-between gap-4 p-4 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut cursor-pointer">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={rivetsKit}
                        onChange={(e) => {
                          setRivetsKit(e.target.checked);
                          if (!e.target.checked && selectedExtraAccessoryIds.includes('rivets-kit')) {
                            onToggleExtraAccessory('rivets-kit');
                          }
                        }}
                        className="mt-1 rounded border-sand-strong text-olive focus:ring-olive"
                      />
                      <div>
                        <p className="text-sm font-bold text-charcoal dark:text-ivory">
                          Kit rivets + cache-rivets homologués
                        </p>
                        <p className="text-xs text-stone dark:text-sand-soft mt-0.5">
                          4 rivets aluminium anti-corrosion avec cabochons de finition.
                        </p>
                        {rivetsKit && (
                          <div className="mt-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setRivetColor('black');
                              }}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded border ${
                                rivetColor === 'black'
                                  ? 'bg-charcoal text-white border-charcoal'
                                  : 'bg-white text-charcoal border-sand-strong'
                              }`}
                            >
                              Cabochons noirs
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setRivetColor('white');
                              }}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded border ${
                                rivetColor === 'white'
                                  ? 'bg-olive text-white border-olive'
                                  : 'bg-white text-charcoal border-sand-strong'
                              }`}
                            >
                              Cabochons blancs
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-charcoal dark:text-ivory shrink-0">+{rivetsUnitPrice} DH</span>
                  </label>

                  <label className="flex items-start justify-between gap-4 p-4 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut cursor-pointer">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={antiVibration}
                        onChange={(e) => {
                          setAntiVibration(e.target.checked);
                          if (!e.target.checked && selectedExtraAccessoryIds.includes('anti-vibration')) {
                            onToggleExtraAccessory('anti-vibration');
                          }
                        }}
                        className="mt-1 rounded border-sand-strong text-olive focus:ring-olive"
                      />
                      <div>
                        <p className="text-sm font-bold text-charcoal dark:text-ivory">
                          Supports anti-vibration (Paire)
                        </p>
                        <p className="text-xs text-stone dark:text-sand-soft mt-0.5">
                          Mousse néoprène absorbante et maintien renforcé haute vitesse.
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-charcoal dark:text-ivory shrink-0">+{antiVibUnitPrice} DH</span>
                  </label>

                  {/* Pose / Installation — Couverture honnête Oujda uniquement */}
                  <label
                    className={`flex items-start justify-between gap-4 p-4 rounded-xl border bg-ivory dark:bg-walnut ${
                      installationInfo.available
                        ? 'border-brass/60 cursor-pointer'
                        : 'border-sand-border dark:border-walnut-border opacity-80 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={installationRequested && installationInfo.available}
                        disabled={!installationInfo.available}
                        onChange={(e) => setInstallationRequested(e.target.checked)}
                        className="mt-1 rounded border-sand-strong text-burgundy focus:ring-burgundy"
                      />
                      <div>
                        <p className="text-sm font-bold text-charcoal dark:text-ivory flex flex-wrap items-center gap-2">
                          <span>Pose / Installation sur véhicule</span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                              installationInfo.available
                                ? 'bg-olive/12 text-olive dark:text-olive-light border-olive/35'
                                : 'bg-terracotta/12 text-terracotta dark:text-terracotta-pale border-terracotta/35'
                            }`}
                          >
                            {installationInfo.statusLabel}
                          </span>
                        </p>
                        <p className="text-xs text-stone dark:text-sand-soft mt-0.5">
                          {installationInfo.note}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-charcoal dark:text-ivory shrink-0">
                      {installationInfo.available ? `+${installationInfo.feeDh} DH` : 'N/A'}
                    </span>
                  </label>
                </div>

                {/* Mode de paiement (configurable & honnête) */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-charcoal-soft dark:text-sand">
                    Mode de paiement disponible
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {getActiveCustomerPaymentMethods().map((pm) => {
                      const Icon = pm.id === 'cod' ? Truck : Landmark;
                      const active = paymentMethod === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMethod(pm.id)}
                          className={`p-3.5 rounded-xl border text-start transition-colors ${
                            active
                              ? 'border-olive bg-olive/8 dark:bg-olive/25'
                              : 'border-sand-border dark:border-walnut-border hover:border-brass'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <Icon className="h-4 w-4 text-olive dark:text-olive-light" />
                            {pm.badgeFr && (
                              <span className="text-[11px] font-semibold text-brass-text dark:text-brass-pale">
                                {pm.badgeFr}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-charcoal dark:text-ivory">{pm.labelFr}</p>
                          <p className="text-[11px] text-stone dark:text-sand-soft mt-0.5 leading-relaxed">{pm.descriptionFr}</p>
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-3 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border text-[11px] text-stone dark:text-sand-soft flex items-start gap-2">
                    <CreditCard className="h-4 w-4 text-brass-text shrink-0 mt-0.5" />
                    <p>
                      <strong>Carte bancaire en ligne :</strong> actuellement indisponible (aucun compte marchand actif). Une intégration serveur signée (Naps ePay, acquéreur switch CMI ou Payzone VPS) est requise avant activation.
                    </p>
                  </div>
                  {(() => {
                    const selectedSpec = PAYMENT_METHODS_CONFIG.find((m) => m.id === paymentMethod);
                    return selectedSpec ? (
                      <p className="text-[11px] text-stone dark:text-sand-soft">
                        <strong>Instructions :</strong> {selectedSpec.instructionsFr}
                      </p>
                    ) : null;
                  })()}
                  {formErrors.payment && <p className="text-xs font-semibold text-burgundy">{formErrors.payment}</p>}
                </div>

                {/* CGV sur-mesure */}
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-charcoal-soft dark:text-sand">
                  <input
                    type="checkbox"
                    checked={acceptedCgv}
                    onChange={(e) => setAcceptedCgv(e.target.checked)}
                    className="mt-0.5 rounded border-sand-strong text-burgundy focus:ring-burgundy"
                  />
                  <span>
                    J’accepte les Conditions Générales de Vente et reconnais que toute plaque d’immatriculation étant fabriquée sur-mesure à mon numéro, elle est <strong>non remboursable</strong> après lancement en emboutissage.
                  </span>
                </label>
                {formErrors.cgv && <p className="text-xs font-semibold text-burgundy">{formErrors.cgv}</p>}
              </div>
            )}

            {/* Navigation bas de formulaire */}
            <div className="mt-8 pt-6 border-t border-sand-border dark:border-walnut-border flex flex-wrap items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                  className="h-11 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border hover:bg-sand rounded-lg transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Étape précédente
                </button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="h-11 px-6 inline-flex items-center gap-2 text-sm font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg transition-colors"
                >
                  Continuer
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitOrder}
                  className="h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
                >
                  Confirmer ma commande &amp; Générer mon numéro de suivi
                </button>
              )}
            </div>
          </div>

          {/* Récapitulatif latéral persistant */}
          <aside className="lg:col-span-4 rounded-2xl border border-brass/50 bg-white dark:bg-walnut-surface p-6 lg:sticky lg:top-24 space-y-5">
            <div className="flex items-center justify-between border-b border-sand dark:border-walnut-border pb-3">
              <h3 className="text-sm font-bold text-charcoal dark:text-ivory">
                Récapitulatif de commande
              </h3>
              <ShieldCheck className="h-4 w-4 text-olive dark:text-olive-light" />
            </div>

            <div className="p-4 rounded-xl bg-sand dark:bg-walnut flex items-center justify-center">
              <div className="w-full max-w-[260px]">
                <PlateSvgRenderer config={plateConfig} compact />
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-stone dark:text-sand-soft">
                  {plateConfig.quantityMode === 'pair'
                    ? 'Paire (Avant + Arrière)'
                    : plateConfig.quantityMode === 'moto'
                      ? 'Plaque Moto 2027'
                      : 'Plaque Unité'}
                </span>
                <span className="font-mono font-bold text-charcoal dark:text-ivory">{plateSubtotal} DH</span>
              </div>

              {rivetsKit && (
                <div className="flex justify-between">
                  <span className="text-stone dark:text-sand-soft">
                    Kit rivets ({rivetColor === 'black' ? 'noirs' : 'blancs'})
                  </span>
                  <span className="font-mono font-bold text-charcoal dark:text-ivory">+{rivetsUnitPrice} DH</span>
                </div>
              )}

              {antiVibration && (
                <div className="flex justify-between">
                  <span className="text-stone dark:text-sand-soft">Supports anti-vibration</span>
                  <span className="font-mono font-bold text-charcoal dark:text-ivory">+{antiVibUnitPrice} DH</span>
                </div>
              )}

              {selectedExtraAccessoryIds
                .filter((id) => id !== 'rivets-kit' && id !== 'anti-vibration')
                .map((id) => {
                  const item = ACCESSORIES_CATALOG.find((a) => a.id === id);
                  if (!item) return null;
                  const livePrice = getManagedPrice(pricingConfig, id, item.priceDh);
                  return (
                    <div key={id} className="flex justify-between">
                      <span className="text-stone dark:text-sand-soft truncate max-w-[180px]">{item.name}</span>
                      <span className="font-mono font-bold text-charcoal dark:text-ivory">+{livePrice} DH</span>
                    </div>
                  );
                })}

              {cartItems.map((item) => (
                <div key={item.productId} className="flex justify-between gap-2">
                  <span className="text-stone dark:text-sand-soft truncate max-w-[190px]">
                    {item.quantity}× {item.name}
                  </span>
                  <span className="font-mono font-bold text-charcoal dark:text-ivory shrink-0">
                    +{item.priceDh * item.quantity} DH
                  </span>
                </div>
              ))}

              {pricingSnapshot.discountDh > 0 && (
                <div className="flex justify-between text-olive dark:text-olive-light font-semibold">
                  <span>Remise volume (-{pricingSnapshot.volumeDiscountPct}%)</span>
                  <span className="font-mono">-{pricingSnapshot.discountDh} DH</span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="text-stone dark:text-sand-soft">{delivery.zoneLabel}</span>
                <span className="font-mono font-bold text-charcoal dark:text-ivory">+{delivery.feeDh} DH</span>
              </div>

              {pricingSnapshot.installationRequested && pricingSnapshot.installationFeeDh > 0 && (
                <div className="flex justify-between">
                  <span className="text-stone dark:text-sand-soft">Pose confirmée (Oujda)</span>
                  <span className="font-mono font-bold text-charcoal dark:text-ivory">+{pricingSnapshot.installationFeeDh} DH</span>
                </div>
              )}

              <div className="flex justify-between pt-3 border-t border-sand-border dark:border-walnut-border text-sm">
                <span className="font-bold text-charcoal dark:text-ivory">Total TTC (MAD)</span>
                <span className="font-mono font-extrabold text-xl text-burgundy dark:text-brass-pale font-tabular">
                  {grandTotal} DH
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-sand dark:border-walnut-border space-y-1.5 text-[11px] text-stone dark:text-sand-soft">
              <p>• Snapshot tarifaire verrouillé à la commande (v. {pricingSnapshot.pricingEffectiveDate})</p>
              <p>• Pose directe confirmée à Oujda · Autres villes : livraison seule</p>
              <p>• Notifications automatiques SMS/WhatsApp non branchées dans ce prototype</p>
              <p>• Assistance : {CONTACT_PHONE_DISPLAY}</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
