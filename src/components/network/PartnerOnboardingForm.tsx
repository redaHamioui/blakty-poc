import { useState } from 'react';
import { ArrowLeft, CheckCircle2, FileUp, MapPin, ShieldAlert } from 'lucide-react';
import { partnerApi, type NetworkAuthUser } from '../../lib/partnerApiClient';
import { PILOT_CITY_CENTERS } from '../../lib/partnerNetworkEngine';
import type { PartnerRecord, PartnerServiceFlag } from '../../types/partnerNetwork';
import type { WorkshopClaimPrefill } from '../../types/workshopListing';

interface PartnerOnboardingFormProps {
  onBack: () => void;
  onRegistered: (token: string, user: NetworkAuthUser, partner: PartnerRecord) => void;
  initialPrefill?: WorkshopClaimPrefill | null;
  lang: 'fr' | 'ar';
}

export function PartnerOnboardingForm({
  onBack,
  onRegistered,
  initialPrefill = null,
  lang,
}: PartnerOnboardingFormProps) {
  const isAr = lang === 'ar';
  const [tradeName, setTradeName] = useState(initialPrefill?.tradeName ?? '');
  const [legalName, setLegalName] = useState('');
  const [registrationRef, setRegistrationRef] = useState('');
  const [googlePlaceId] = useState(initialPrefill?.googlePlaceId ?? '');
  const [city, setCity] = useState(initialPrefill?.city ?? 'Oujda');
  const [address, setAddress] = useState(initialPrefill?.address ?? '');
  const [lat, setLat] = useState(
    String(initialPrefill?.lat ?? PILOT_CITY_CENTERS.Oujda.center.lat)
  );
  const [lng, setLng] = useState(
    String(initialPrefill?.lng ?? PILOT_CITY_CENTERS.Oujda.center.lng)
  );
  const [coverageRadiusKm, setCoverageRadiusKm] = useState('15');
  const [phone, setPhone] = useState(initialPrefill?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(initialPrefill?.phone ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('18:30');
  const [dailyCapacity, setDailyCapacity] = useState('12');
  const [deliveryFeeDh, setDeliveryFeeDh] = useState('25');
  const [installationFeeDh, setInstallationFeeDh] = useState('35');
  const [portfolioNote, setPortfolioNote] = useState('');
  const [services, setServices] = useState<Record<PartnerServiceFlag, boolean>>({
    pickup: true,
    delivery: true,
    installation: false,
  });
  const [formatRates, setFormatRates] = useState<PartnerRecord['formatRates']>([
    { format: 'car-front', manufacturingPriceDh: 95, estimatedEtaMinutes: 60, enabled: true },
    { format: 'car-rear', manufacturingPriceDh: 95, estimatedEtaMinutes: 60, enabled: true },
    { format: 'moto', manufacturingPriceDh: 85, estimatedEtaMinutes: 50, enabled: true },
    { format: 'special', manufacturingPriceDh: 120, estimatedEtaMinutes: 120, enabled: false },
  ]);
  const [docPayload, setDocPayload] = useState<{
    label: string;
    fileName: string;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [donePartner, setDonePartner] = useState<PartnerRecord | null>(null);

  function handleDocChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setDocPayload(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Fichier trop volumineux (max 10 Mo).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      setDocPayload({
        label: 'Justificatif d’activité (RC / Auto-entrepreneur)',
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64: result,
      });
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await partnerApi.registerPartner({
        tradeName,
        legalName,
        registrationRef,
        googlePlaceId: googlePlaceId || undefined,
        city,
        address,
        location: { lat: Number(lat), lng: Number(lng) },
        coverageRadiusKm: Number(coverageRadiusKm),
        phone,
        whatsapp: whatsapp || phone,
        email,
        password,
        services,
        formatRates,
        deliveryFeeDh: Number(deliveryFeeDh),
        installationFeeDh: Number(installationFeeDh),
        dailyCapacity: Number(dailyCapacity),
        hours: { openTime, closeTime, closedDays: [0] },
        portfolioNotes: portfolioNote.trim() ? [portfolioNote.trim()] : [],
        verificationDoc: docPayload ?? undefined,
      });
      setDonePartner(res.partner);
      onRegistered(res.token, res.user, res.partner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’inscription.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-ivory dark:bg-walnut text-charcoal dark:text-ivory px-4 py-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            {isAr ? 'عودة' : 'Retour'}
          </button>
          <span className="text-[11px] font-mono text-brass-text dark:text-brass-pale">
            {isAr ? 'انضمام مجاني تجريبي' : 'Inscription pilote gratuite'}
          </span>
        </div>

        <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-2">
          <h1 className="text-xl sm:text-2xl font-extrabold">
            {isAr ? 'سجّل ورشتك في شبكة BLAKTY' : 'Rejoindre le réseau d’ateliers BLAKTY'}
          </h1>
          <p className="text-xs sm:text-sm text-stone dark:text-sand-soft leading-relaxed">
            {isAr
              ? 'بعد التسجيل يبدأ حسابكم بحالة REGISTERED (غير مفعّل بعد). بعد مراجعة الوثائق الخاصة يصبح VERIFIED ثم ACTIVE_PARTNER للظهور في الخريطة.'
              : 'Votre atelier démarre au statut REGISTERED (invisible sur la carte publique). Après contrôle des documents privés par l’équipe BLAKTY, il passe à VERIFIED puis ACTIVE_PARTNER.'}
          </p>
          <div className="p-3 rounded-lg bg-sand/70 dark:bg-walnut border border-sand-strong/60 dark:border-walnut-border flex items-start gap-2 text-[11px] text-stone dark:text-sand-soft">
            <ShieldAlert className="h-4 w-4 text-burgundy dark:text-brass-pale shrink-0 mt-0.5" />
            <span>
              {isAr
                ? 'تنبيه : BLAKTY لا يصنف الورشات الشريكة كـ "معتمدة من NARSA" دون إثبات رسمي متحقق منه.'
                : 'BLAKTY ne présente jamais les ateliers inscrits comme « certifiés NARSA » ou agréés État sans justificatif officiel vérifié.'}
            </span>
          </div>
          {googlePlaceId && (
            <div className="p-3 rounded-lg bg-olive/10 border border-olive/35 text-[11px] text-charcoal dark:text-ivory">
              <strong>{isAr ? 'استلام بطاقة ورشة عامة :' : 'Reprise de fiche pré-remplie :'}</strong>{' '}
              {tradeName} · <code className="font-mono text-olive dark:text-olive-light">place_id: {googlePlaceId}</code>
            </div>
          )}
        </div>

        {donePartner ? (
          <div className="p-6 rounded-xl bg-olive/10 border border-olive/40 space-y-3">
            <div className="flex items-center gap-2 text-olive dark:text-olive-light font-bold">
              <CheckCircle2 className="h-5 w-5" />
              {isAr ? 'تم تسجيل الورشة بنجاح' : 'Dossier atelier enregistré'}
            </div>
            <p className="text-sm">
              <strong>{donePartner.tradeName}</strong> — {isAr ? 'الحالة :' : 'Statut actuel :'}{' '}
              <code className="font-mono font-bold text-burgundy dark:text-brass-pale">
                {donePartner.status}
              </code>
            </p>
            <p className="text-xs text-stone dark:text-sand-soft">
              {isAr
                ? 'الخطوة التالية: يتحقق المشرف من الوثائق الخاصة في لوحة الإدارة لتفعيل ظهور الورشة.'
                : 'Prochaine étape : vérification manuelle des justificatifs privés dans l’administration avant activation sur la carte.'}
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-5 sm:p-6 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-5"
          >
            {error && (
              <div role="alert" className="p-3 rounded-lg bg-burgundy/10 border border-burgundy/40 text-xs font-semibold text-burgundy dark:text-alert-soft">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-semibold">
                <span>{isAr ? 'الاسم التجاري *' : 'Nom commercial *'}</span>
                <input required value={tradeName} onChange={(e) => setTradeName(e.target.value)} className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>{isAr ? 'الاسم القانوني *' : 'Raison sociale / nom légal *'}</span>
                <input required value={legalName} onChange={(e) => setLegalName(e.target.value)} className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>{isAr ? 'رقم السجل التجاري / مقاول ذاتي' : 'Réf. RC / Auto-entrepreneur'}</span>
                <input value={registrationRef} onChange={(e) => setRegistrationRef(e.target.value)} className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>{isAr ? 'المدينة *' : 'Ville *'}</span>
                <select
                  value={city}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCity(next);
                    const c = PILOT_CITY_CENTERS[next]?.center;
                    if (c) {
                      setLat(String(c.lat));
                      setLng(String(c.lng));
                    }
                  }}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut"
                >
                  <option value="Oujda">Oujda</option>
                  <option value="Berkane">Berkane</option>
                  <option value="Nador">Nador</option>
                  <option value="Casablanca">Casablanca</option>
                  <option value="Rabat">Rabat</option>
                  <option value="Tanger">Tanger</option>
                  <option value="Fès">Fès</option>
                  <option value="Marrakech">Marrakech</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs font-semibold sm:col-span-2">
                <span>{isAr ? 'العنوان الكامل *' : 'Adresse atelier *'}</span>
                <input required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
            </div>

            <div className="p-3.5 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory/60 dark:bg-walnut space-y-2">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
                {isAr ? 'الإحداثيات الجغرافية ونطاق التغطية' : 'Coordonnées GPS & rayon de couverture'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="number" step="0.0001" required value={lat} onChange={(e) => setLat(e.target.value)} aria-label="Latitude" placeholder="Lat" className="min-h-[44px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-mono" />
                <input type="number" step="0.0001" required value={lng} onChange={(e) => setLng(e.target.value)} aria-label="Longitude" placeholder="Lng" className="min-h-[44px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-mono" />
                <input type="number" min="3" max="100" required value={coverageRadiusKm} onChange={(e) => setCoverageRadiusKm(e.target.value)} aria-label="Rayon km" placeholder="km" className="min-h-[44px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-semibold">
                <span>{isAr ? 'الهاتف *' : 'Téléphone *'}</span>
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+212..." className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>WhatsApp</span>
                <input type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+212..." className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>{isAr ? 'البريد الإلكتروني (الدخول) *' : 'E-mail de connexion *'}</span>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                <span>{isAr ? 'كلمة المرور (8 أحرف على الأقل) *' : 'Mot de passe (min 8 car.) *'}</span>
                <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
            </div>

            {/* Services, hours, capacity */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {(['pickup', 'delivery', 'installation'] as PartnerServiceFlag[]).map((key) => (
                <label key={key} className="flex items-center gap-2 p-3 rounded-lg border border-sand-border dark:border-walnut-border font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={services[key]}
                    onChange={(e) => setServices({ ...services, [key]: e.target.checked })}
                  />
                  {key === 'pickup' ? (isAr ? 'استلام' : 'Retrait atelier') : key === 'delivery' ? (isAr ? 'توصيل' : 'Livraison') : isAr ? 'تركيب' : 'Pose'}
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
              <label className="block space-y-1 font-semibold">
                <span>{isAr ? 'الفتح' : 'Ouverture'}</span>
                <input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} className="w-full min-h-[40px] px-2 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 font-semibold">
                <span>{isAr ? 'الإغلاق' : 'Fermeture'}</span>
                <input type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} className="w-full min-h-[40px] px-2 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 font-semibold">
                <span>{isAr ? 'الطاقة/يوم' : 'Cap./jour'}</span>
                <input type="number" min="1" value={dailyCapacity} onChange={(e) => setDailyCapacity(e.target.value)} className="w-full min-h-[40px] px-2 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 font-semibold">
                <span>{isAr ? 'توصيل (DH)' : 'Livr. (DH)'}</span>
                <input type="number" min="0" value={deliveryFeeDh} onChange={(e) => setDeliveryFeeDh(e.target.value)} className="w-full min-h-[40px] px-2 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="block space-y-1 font-semibold">
                <span>{isAr ? 'تركيب (DH)' : 'Pose (DH)'}</span>
                <input type="number" min="0" value={installationFeeDh} onChange={(e) => setInstallationFeeDh(e.target.value)} className="w-full min-h-[40px] px-2 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>
            </div>

            {/* Format rates */}
            <div className="space-y-2">
              <p className="text-xs font-bold">{isAr ? 'الأنواع المدعومة والأسعار (DH / وحدة)' : 'Formats supportés & tarifs indicatifs (DH / unité)'}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {formatRates.map((r, idx) => (
                  <div key={r.format} className="p-2.5 rounded-lg border border-sand-border dark:border-walnut-border flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={r.enabled}
                      onChange={(e) => {
                        const copy = [...formatRates];
                        copy[idx] = { ...r, enabled: e.target.checked };
                        setFormatRates(copy);
                      }}
                    />
                    <span className="font-mono font-bold w-20 shrink-0">{r.format}</span>
                    <input
                      type="number"
                      min="40"
                      value={r.manufacturingPriceDh}
                      onChange={(e) => {
                        const copy = [...formatRates];
                        copy[idx] = { ...r, manufacturingPriceDh: Number(e.target.value) };
                        setFormatRates(copy);
                      }}
                      className="w-20 min-h-[34px] px-2 rounded border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut font-mono"
                    />
                    <span className="text-[11px] text-stone">DH</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Portfolio + Private doc upload */}
            <div className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold">
                <span>{isAr ? 'وصف الأعمال / التجهيزات' : 'Portfolio / description de vos équipements'}</span>
                <input value={portfolioNote} onChange={(e) => setPortfolioNote(e.target.value)} placeholder={isAr ? 'مثال: مكبس ألمنيوم + قص ليزر...' : 'Ex. Presse emboutissage alu, gravure rapide…'} className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut" />
              </label>

              <label className="block p-4 rounded-lg border border-dashed border-brass bg-sand/40 dark:bg-walnut cursor-pointer">
                <span className="flex items-center gap-2 text-xs font-bold text-burgundy dark:text-brass-pale">
                  <FileUp className="h-4 w-4" />
                  {isAr ? 'رفع وثيقة إثبات النشاط (PDF/JPG/PNG — خاص)' : 'Justificatif entreprise (PDF/JPG/PNG — coffre-fort privé)'}
                </span>
                <span className="block text-[11px] text-stone dark:text-sand-soft mt-1">
                  {docPayload ? docPayload.fileName : isAr ? 'اختياري في التجربة · حد أقصى 10 Mo' : 'Jamais exposé publiquement · validé par signature binaire · max 10 Mo'}
                </span>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleDocChange} className="sr-only" />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-sm font-bold disabled:opacity-60"
            >
              {submitting
                ? isAr ? 'جارٍ الإرسال…' : 'Envoi du dossier…'
                : isAr ? 'إرسال طلب الانضمام المجاني' : 'Soumettre ma candidature atelier (statut REGISTERED)'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
