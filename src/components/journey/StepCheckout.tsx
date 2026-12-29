import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Landmark,
  MessageCircle,
  Truck,
} from 'lucide-react';
import {
  ACCESSORIES_CATALOG,
  CONTACT_PHONE_DISPLAY,
  MOROCCO_DELIVERY_CITIES,
  WHATSAPP_NUMBER,
  buildInitialTimeline,
  formatWhatsAppOrderMessage,
  generateTrackingCode,
} from '../../data/catalog';
import {
  computeOrderPricingSnapshot,
  getInstallationAvailability,
  getManagedPrice,
  type CommercialPricingConfig,
} from '../../data/pricingConfig';
import { buildDefaultDocumentMetadata } from '../../lib/documentWorkflow';
import {
  PAYMENT_METHODS_CONFIG,
  createPaymentTransaction,
  getActiveCustomerPaymentMethods,
} from '../../lib/payments';
import type {
  CartItem,
  EligibilityAssessment,
  KycDocument,
  OrderReason,
  OrderRecord,
  OrderingMode,
  PaymentMethod,
  PaymentTransaction,
  PlateConfig,
  RivetCapColor,
  VehicleEligibilityInput,
} from '../../types/order';
import { PlateSvgRenderer } from '../PlateSvgRenderer';

interface StepCheckoutProps {
  plateConfig: PlateConfig;
  vehicle: VehicleEligibilityInput;
  assessment: EligibilityAssessment;
  kycDoc: KycDocument | null;
  pricingConfig: CommercialPricingConfig;
  selectedExtraAccessoryIds: string[];
  onToggleExtraAccessory: (id: string) => void;
  cartItems: CartItem[];
  onBack: () => void;
  onOrderCreated: (order: OrderRecord, transaction: PaymentTransaction) => void;
  onResetJourney: () => void;
  onNotify: (msg: string) => void;
  lang: 'fr' | 'ar';
}

function mapReasonFromVehicle(vehicle: VehicleEligibilityInput): OrderReason {
  if (vehicle.registrationSituation === 'new_morocco') return 'new_vehicle';
  if (vehicle.administrativeOperation === 'ownership_transfer') return 'mutation';
  if (vehicle.administrativeOperation === 'damaged_illegible') return 'damaged';
  if (vehicle.administrativeOperation === 'lost_stolen') return 'lost_stolen';
  return 'norm_640_26';
}

export function StepCheckout({
  plateConfig,
  vehicle,
  assessment,
  kycDoc,
  pricingConfig,
  selectedExtraAccessoryIds,
  onToggleExtraAccessory,
  cartItems,
  onBack,
  onOrderCreated,
  onResetJourney,
  onNotify,
  lang,
}: StepCheckoutProps) {
  const isAr = lang === 'ar';
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('Oujda');
  const [address, setAddress] = useState('');
  const [rivetsKit, setRivetsKit] = useState(false);
  const [rivetColor, setRivetColor] = useState<RivetCapColor>('black');
  const [antiVibration, setAntiVibration] = useState(false);
  const [installationRequested, setInstallationRequested] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [acceptedCgv, setAcceptedCgv] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (selectedExtraAccessoryIds.includes('rivets-kit')) setRivetsKit(true);
    if (selectedExtraAccessoryIds.includes('anti-vibration')) setAntiVibration(true);
  }, [selectedExtraAccessoryIds]);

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

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 3) {
      next.fullName = isAr ? 'يُرجى إدخال الاسم الكامل.' : 'Indiquez votre nom complet.';
    }
    const cleanPhone = whatsapp.replace(/[\s\-().]/g, '');
    if (!/^(\+212|00212|0)[5-7]\d{8}$/.test(cleanPhone)) {
      next.whatsapp = isAr
        ? 'رقم واتساب مغربي غير صالح (مثال: 06 25 10 74 00).'
        : 'Numéro marocain invalide (ex. : 06 25 10 74 00).';
    }
    if (address.trim().length < 8) {
      next.address = isAr
        ? 'يُرجى كتابة عنوان واضح للتوصيل.'
        : 'Indiquez une adresse précise (quartier, rue, N°).';
    }
    if (!acceptedCgv) {
      next.cgv = isAr
        ? 'يُرجى الموافقة على شروط البيع الخاصة باللوحات المصنعة حسب الطلب.'
        : 'Veuillez accepter les conditions de vente pour les plaques sur-mesure.';
    }
    const activePaymentSpec = PAYMENT_METHODS_CONFIG.find((m) => m.id === paymentMethod);
    if (!activePaymentSpec || !activePaymentSpec.operational) {
      next.payment = isAr
        ? 'طريقة الدفع هذه غير متاحة حالياً.'
        : 'Ce mode de paiement n’est pas encore activé.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    const orderId = generateTrackingCode();
    const nowIso = new Date().toISOString();
    const createdAt = `${new Date().toLocaleDateString('fr-FR')} · ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    const parcelNumber = 'EN-ATTENTE';
    const paymentTx = createPaymentTransaction({
      orderId,
      amountDh: pricingSnapshot.totalDh,
      paymentMethod,
      nowIso,
    });
    const orderingMode: OrderingMode = kycDoc ? 'express' : 'manual';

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
      kycDocName: kycDoc?.name ?? 'En attente d’envoi',
      kycStatus: 'en cours de contrôle',
      documentStatus: kycDoc ? 'uploaded' : 'pending_upload',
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
      orderReason: mapReasonFromVehicle(vehicle),
      installationRequested: pricingSnapshot.installationRequested,
      priceSnapshot: pricingSnapshot,
      eligibilitySnapshot: assessment,
    };

    setConfirmedOrder(newOrder);
    onOrderCreated(newOrder, paymentTx);
    onNotify(
      isAr
        ? `تم تسجيل طلبكم ${newOrder.id} — قيد المراجعة`
        : `Commande ${newOrder.id} enregistrée — vérification en attente`
    );
  }

  if (confirmedOrder) {
    const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${formatWhatsAppOrderMessage(confirmedOrder)}`;
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-olive/40 bg-olive/6 p-6 sm:p-8 text-center space-y-3">
          <CheckCircle2 className="h-10 w-10 text-olive dark:text-olive-light mx-auto" />
          <h2 className="text-2xl font-bold text-charcoal dark:text-ivory">
            {isAr
              ? `شكراً ${confirmedOrder.customer.fullName.split(' ')[0]} — تم تسجيل طلبكم`
              : `Merci ${confirmedOrder.customer.fullName.split(' ')[0]}, votre demande est enregistrée`}
          </h2>
          <p className="text-sm text-stone dark:text-sand-soft">
            {isAr ? 'رمز التتبع :' : 'Numéro de suivi :'}
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-burgundy dark:text-brass-pale tracking-wider">
            {confirmedOrder.id}
          </p>
        </div>

        {/* États indépendants et honnêtes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut">
            <p className="text-stone dark:text-sand-soft">
              {isAr ? 'البطاقة الرمادية' : 'Document carte grise'}
            </p>
            <p className="font-semibold text-charcoal dark:text-ivory mt-0.5">
              {confirmedOrder.documentStatus === 'uploaded'
                ? isAr
                  ? 'مستلم · قيد التحقق البشري'
                  : 'Reçu · vérification à faire'
                : isAr
                  ? 'في انتظار الإرسال'
                  : 'À transmettre avant fabrication'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut">
            <p className="text-stone dark:text-sand-soft">{isAr ? 'التصنيع' : 'Fabrication'}</p>
            <p className="font-semibold text-charcoal dark:text-ivory mt-0.5">
              {isAr ? 'موقوف لحين التحقق' : 'En attente de validation'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut">
            <p className="text-stone dark:text-sand-soft">{isAr ? 'الدفع' : 'Paiement'}</p>
            <p className="font-semibold text-charcoal dark:text-ivory mt-0.5">
              {confirmedOrder.paymentMethod === 'cod'
                ? isAr
                  ? 'عند الاستلام (غير مدفوع بعد)'
                  : 'À la livraison (en attente)'
                : isAr
                  ? 'تحويل بنكي (في انتظار الاستلام)'
                  : 'Virement (en attente)'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut">
            <p className="text-stone dark:text-sand-soft">{isAr ? 'المبلغ' : 'Total TTC'}</p>
            <p className="font-mono text-base font-bold text-burgundy dark:text-brass-pale tabular-nums mt-0.5">
              {confirmedOrder.totalDh} DH
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            {isAr
              ? `تأكيد عبر واتساب (${CONTACT_PHONE_DISPLAY})`
              : `Confirmer sur WhatsApp (${CONTACT_PHONE_DISPLAY})`}
          </a>
          <button
            type="button"
            onClick={onResetJourney}
            className="min-h-[48px] px-5 text-sm font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors"
          >
            {isAr ? 'بدء طلب جديد' : 'Nouvelle vérification'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Formulaire de commande */}
      <div className="lg:col-span-8 space-y-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal dark:text-ivory">
            {isAr ? 'إتمام الطلب والتوصيل' : 'Finalisez votre commande'}
          </h2>
          <p className="mt-1.5 text-sm text-stone dark:text-sand-soft">
            {isAr
              ? 'أدخلوا عنوان التوصيل واختاروا طريقة الدفع المتاحة.'
              : 'Renseignez vos coordonnées de livraison et choisissez votre mode de paiement.'}
          </p>
        </div>

        {/* Coordonnées */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="ck-name"
              className="block text-sm font-semibold text-charcoal dark:text-ivory"
            >
              {isAr ? 'الاسم الكامل *' : 'Nom complet *'}
            </label>
            <input
              id="ck-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={isAr ? 'مثال: كريم بنعلي' : 'Ex. : Karim Benali'}
              className="w-full min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
            />
            {errors.fullName && (
              <p className="text-xs text-burgundy dark:text-terracotta-pale" role="alert">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ck-phone"
              className="block text-sm font-semibold text-charcoal dark:text-ivory"
            >
              {isAr ? 'رقم واتساب *' : 'Téléphone / WhatsApp *'}
            </label>
            <input
              id="ck-phone"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="06 25 10 74 00"
              className="w-full min-h-[46px] px-3.5 font-mono text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
            />
            {errors.whatsapp && (
              <p className="text-xs text-burgundy dark:text-terracotta-pale" role="alert">
                {errors.whatsapp}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ck-city"
              className="block text-sm font-semibold text-charcoal dark:text-ivory"
            >
              {isAr ? 'مدينة التوصيل *' : 'Ville de livraison *'}
            </label>
            <select
              id="ck-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
            >
              {MOROCCO_DELIVERY_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <label
              htmlFor="ck-addr"
              className="block text-sm font-semibold text-charcoal dark:text-ivory"
            >
              {isAr ? 'عنوان التوصيل *' : 'Adresse de livraison *'}
            </label>
            <textarea
              id="ck-addr"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={
                isAr
                  ? 'الحي، الشارع، رقم الإقامة أو نقطة دالة...'
                  : 'Quartier, rue, immeuble ou point de repère...'
              }
              className="w-full p-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
            />
            {errors.address && (
              <p className="text-xs text-burgundy dark:text-terracotta-pale" role="alert">
                {errors.address}
              </p>
            )}
          </div>
        </div>

        {/* Options utiles */}
        <div className="space-y-3 pt-4 border-t border-sand-border dark:border-walnut-border">
          <h3 className="text-base font-bold text-charcoal dark:text-ivory">
            {isAr ? 'خيارات التركيب والتثبيت' : 'Options de fixation et de pose'}
          </h3>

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
                className="mt-1 h-4 w-4 rounded border-sand-strong"
              />
              <div>
                <span className="block text-sm font-semibold text-charcoal dark:text-ivory">
                  {isAr ? 'طقم مسامير التثبيت مع الأغطية' : 'Kit rivets avec cabochons'}
                </span>
                {rivetsKit && (
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setRivetColor('black');
                      }}
                      className={`px-2.5 py-1 text-xs font-semibold rounded border ${
                        rivetColor === 'black'
                          ? 'bg-charcoal text-white border-charcoal'
                          : 'bg-white text-charcoal border-sand-strong'
                      }`}
                    >
                      {isAr ? 'أسود' : 'Noirs'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setRivetColor('white');
                      }}
                      className={`px-2.5 py-1 text-xs font-semibold rounded border ${
                        rivetColor === 'white'
                          ? 'bg-burgundy text-white border-burgundy'
                          : 'bg-white text-charcoal border-sand-strong'
                      }`}
                    >
                      {isAr ? 'أبيض' : 'Blancs'}
                    </button>
                  </div>
                )}
              </div>
            </div>
            <span className="font-mono text-sm font-bold shrink-0 tabular-nums">
              +{rivetsUnitPrice} DH
            </span>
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
                className="mt-1 h-4 w-4 rounded border-sand-strong"
              />
              <span className="text-sm font-semibold text-charcoal dark:text-ivory">
                {isAr ? 'دعامات مانعة للاهتزاز (زوج)' : 'Supports anti-vibration (paire)'}
              </span>
            </div>
            <span className="font-mono text-sm font-bold shrink-0 tabular-nums">
              +{antiVibUnitPrice} DH
            </span>
          </label>

          <label
            className={`flex items-start justify-between gap-4 p-4 rounded-xl border bg-ivory dark:bg-walnut ${
              installationInfo.available
                ? 'border-brass/60 cursor-pointer'
                : 'border-sand-border dark:border-walnut-border opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={installationRequested && installationInfo.available}
                disabled={!installationInfo.available}
                onChange={(e) => setInstallationRequested(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-sand-strong"
              />
              <div>
                <span className="block text-sm font-semibold text-charcoal dark:text-ivory">
                  {isAr ? 'التركيب على المركبة (وجدة فقط)' : 'Pose sur véhicule (Oujda uniquement)'}
                </span>
                <span className="block text-xs text-stone dark:text-sand-soft mt-0.5">
                  {installationInfo.note}
                </span>
              </div>
            </div>
            <span className="font-mono text-sm font-bold shrink-0 tabular-nums">
              {installationInfo.available ? `+${installationInfo.feeDh} DH` : '—'}
            </span>
          </label>
        </div>

        {/* Paiement */}
        <div className="space-y-3 pt-4 border-t border-sand-border dark:border-walnut-border">
          <h3 className="text-base font-bold text-charcoal dark:text-ivory">
            {isAr ? 'طريقة الدفع' : 'Mode de paiement'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {getActiveCustomerPaymentMethods().map((pm) => {
              const Icon = pm.id === 'cod' ? Truck : Landmark;
              const active = paymentMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`p-4 rounded-xl border text-start transition-colors ${
                    active
                      ? 'border-burgundy bg-burgundy/5'
                      : 'border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut hover:border-brass'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="h-4 w-4 text-burgundy dark:text-brass-pale" />
                    <span className="text-sm font-bold text-charcoal dark:text-ivory">
                      {pm.labelFr}
                    </span>
                  </div>
                  <p className="text-xs text-stone dark:text-sand-soft">{pm.descriptionFr}</p>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-stone dark:text-sand-soft flex items-start gap-2">
            <CreditCard className="h-4 w-4 text-brass-text shrink-0 mt-0.5" />
            <span>
              {isAr
                ? 'الدفع بالبطاقة البنكية عبر الإنترنت غير مفعّل بعد في هذه النسخة.'
                : 'Paiement par carte bancaire en ligne non activé pour le moment (contrat prestataire requis).'}
            </span>
          </p>
          {errors.payment && (
            <p className="text-xs text-burgundy" role="alert">
              {errors.payment}
            </p>
          )}
        </div>

        {/* CGV */}
        <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-charcoal-soft dark:text-sand">
          <input
            type="checkbox"
            checked={acceptedCgv}
            onChange={(e) => setAcceptedCgv(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-sand-strong"
          />
          <span>
            {isAr
              ? 'أوافق على شروط البيع وأقرّ بأن اللوحات المصنّعة حسب الطلب غير قابلة للاسترجاع بعد بدء التصنيع.'
              : 'J’accepte les conditions de vente : toute plaque fabriquée sur-mesure est non remboursable après lancement en fabrication.'}
          </span>
        </label>
        {errors.cgv && (
          <p className="text-xs font-semibold text-burgundy dark:text-terracotta-pale" role="alert">
            {errors.cgv}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-4 inline-flex items-center gap-2 text-sm font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors"
          >
            <ArrowLeft className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
            {isAr ? 'الرجوع للوحة' : 'Modifier la plaque'}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[48px] px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
          >
            {isAr ? 'تأكيد الطلب' : 'Confirmer ma commande'}
          </button>
        </div>
      </div>

      {/* Récapitulatif latéral avec statuts séparés */}
      <aside className="lg:col-span-4 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut p-5 space-y-5 lg:sticky lg:top-24">
        <h3 className="text-sm font-bold text-charcoal dark:text-ivory">
          {isAr ? 'ملخص طلبكم' : 'Récapitulatif'}
        </h3>

        <div className="p-3 rounded-lg bg-sand dark:bg-walnut-surface flex items-center justify-center">
          <div className="w-full max-w-[230px]">
            <PlateSvgRenderer config={plateConfig} compact />
          </div>
        </div>

        {/* États indépendants */}
        <div className="space-y-1.5 text-xs pb-3 border-b border-sand-border dark:border-walnut-border">
          <div className="flex justify-between gap-2">
            <span className="text-stone dark:text-sand-soft">{isAr ? 'الأهلية :' : 'Éligibilité :'}</span>
            <span className="font-semibold text-end">
              {assessment.status === 'required'
                ? isAr ? 'مطلوبة' : 'Requise'
                : assessment.status === 'not_required'
                  ? isAr ? 'غير إجبارية' : 'Non obligatoire'
                  : isAr ? 'مراجعة يدوية' : 'À vérifier'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-stone dark:text-sand-soft">{isAr ? 'الوثيقة :' : 'Carte grise :'}</span>
            <span className="font-semibold text-end">
              {kycDoc ? (isAr ? 'مرفقة (للمراجعة)' : 'Jointe (non vérifiée)') : isAr ? 'غير مرفقة بعد' : 'À envoyer'}
            </span>
          </div>
        </div>

        {/* Lignes tarifaires */}
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-stone dark:text-sand-soft">
              {plateConfig.quantityMode === 'pair'
                ? isAr ? 'زوج لوحات' : 'Paire de plaques'
                : plateConfig.quantityMode === 'moto'
                  ? isAr ? 'لوحة دراجة' : 'Plaque moto'
                  : isAr ? 'لوحة واحدة' : 'Plaque unité'}
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {pricingSnapshot.plateSubtotalDh} DH
            </span>
          </div>

          {rivetsKit && (
            <div className="flex justify-between">
              <span className="text-stone dark:text-sand-soft">
                {isAr ? 'مسامير التثبيت' : `Rivets (${rivetColor === 'black' ? 'noirs' : 'blancs'})`}
              </span>
              <span className="font-mono font-semibold tabular-nums">+{rivetsUnitPrice} DH</span>
            </div>
          )}

          {antiVibration && (
            <div className="flex justify-between">
              <span className="text-stone dark:text-sand-soft">
                {isAr ? 'دعامات مانعة للاهتزاز' : 'Anti-vibration'}
              </span>
              <span className="font-mono font-semibold tabular-nums">+{antiVibUnitPrice} DH</span>
            </div>
          )}

          {cartItems.map((item) => (
            <div key={item.productId} className="flex justify-between gap-2">
              <span className="text-stone dark:text-sand-soft truncate">
                {item.quantity}× {item.name}
              </span>
              <span className="font-mono font-semibold shrink-0 tabular-nums">
                +{item.priceDh * item.quantity} DH
              </span>
            </div>
          ))}

          <div className="flex justify-between">
            <span className="text-stone dark:text-sand-soft">{pricingSnapshot.deliveryZoneLabel}</span>
            <span className="font-mono font-semibold tabular-nums">
              +{pricingSnapshot.deliveryFeeDh} DH
            </span>
          </div>

          {pricingSnapshot.installationRequested && pricingSnapshot.installationFeeDh > 0 && (
            <div className="flex justify-between">
              <span className="text-stone dark:text-sand-soft">{isAr ? 'تركيب وجدة' : 'Pose Oujda'}</span>
              <span className="font-mono font-semibold tabular-nums">
                +{pricingSnapshot.installationFeeDh} DH
              </span>
            </div>
          )}

          <div className="flex justify-between items-baseline pt-3 border-t border-sand-border dark:border-walnut-border">
            <span className="text-sm font-bold text-charcoal dark:text-ivory">
              {isAr ? 'المجموع' : 'Total TTC'}
            </span>
            <span className="font-mono text-2xl font-extrabold text-burgundy dark:text-brass-pale tabular-nums">
              {pricingSnapshot.totalDh} DH
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
