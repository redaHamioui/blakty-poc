import { ArrowLeft, ArrowRight, Package, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { MOROCCO_DELIVERY_CITIES } from '../../data/catalog';
import type {
  RecipientSnapshot,
  RequesterSnapshot,
  VehicleHolderSnapshot,
} from '../../types/carteGrise';

interface Step4HolderRequesterProps {
  holder: VehicleHolderSnapshot;
  requester: RequesterSnapshot;
  onChangeRequester: (next: RequesterSnapshot) => void;
  recipient: RecipientSnapshot;
  onChangeRecipient: (next: RecipientSnapshot) => void;
  onBack: () => void;
  onContinue: () => void;
  isSaving: boolean;
  lang: 'fr' | 'ar';
}

export function Step4HolderRequester({
  holder,
  requester,
  onChangeRequester,
  recipient,
  onChangeRecipient,
  onBack,
  onContinue,
  isSaving,
  lang,
}: Step4HolderRequesterProps) {
  const isAr = lang === 'ar';

  const requesterValid = requester.isDifferentFromHolder
    ? requester.fullName.trim().length >= 3 && requester.phone.trim().length >= 8
    : true;

  const recipientValid = recipient.isDifferentFromRequester
    ? recipient.fullName.trim().length >= 3 &&
      recipient.phone.trim().length >= 8 &&
      recipient.address.trim().length >= 5
    : true;

  return (
    <div className="space-y-6">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-bold text-brass-text dark:text-brass-pale">
          {isAr ? 'الخطوة 4 · صاحب البطاقة والطالب' : 'Étape 4 · Titulaire & Demandeur'}
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-charcoal dark:text-ivory">
          {isAr ? 'تحديد صاحب البطاقة وطالب الطلب' : 'Titulaire du véhicule vs. demandeur'}
        </h2>
        <p className="text-sm text-stone dark:text-sand-soft">
          {isAr
            ? 'لا يتم استبدال اسم صاحب البطاقة الرمادية باسم طالب الطلب أبداً، ولا يتم حظر الطلب تلقائياً إذا اختلف الاثنان.'
            : 'Le nom du titulaire inscrit sur la carte grise n’est jamais écrasé par le demandeur. Une commande n’est jamais bloquée automatiquement si le demandeur est différent.'}
        </p>
      </div>

      {/* Read-only Vehicle Holder Snapshot */}
      <div className="rounded-xl border border-olive/40 bg-olive/6 p-4 sm:p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-olive dark:text-olive-light">
          <ShieldCheck className="h-4 w-4" />
          {isAr ? 'صاحب البطاقة الرمادية (محفوظ للقراءة فقط)' : 'Titulaire issu de la carte grise (conservé intact)'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
          <div>
            <p className="text-[11px] text-stone dark:text-sand-soft">
              {isAr ? 'الاسم الكامل' : 'Nom / Raison sociale'}
            </p>
            <p className="font-bold text-charcoal dark:text-ivory">
              {holder.fullName || (isAr ? 'غير مذكور — سيُراجع يدوياً' : 'Non renseigné — vérification opérateur')}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-stone dark:text-sand-soft">
              {isAr ? 'العنوان في البطاقة' : 'Adresse sur carte grise (informative)'}
            </p>
            <p className="text-xs text-charcoal-soft dark:text-sand">
              {holder.address || '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Mandatory exact checkbox */}
      <label className="flex items-start gap-3 p-4 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut cursor-pointer">
        <input
          type="checkbox"
          checked={requester.isDifferentFromHolder}
          onChange={(e) =>
            onChangeRequester({
              ...requester,
              isDifferentFromHolder: e.target.checked,
              relationship: e.target.checked ? requester.relationship : 'titulaire',
            })
          }
          className="mt-1 h-4 w-4 accent-burgundy shrink-0"
        />
        <span className="space-y-0.5">
          <span className="block text-sm font-bold text-charcoal dark:text-ivory">
            {isAr
              ? 'أنا لست مالك المركبة المبيّن في البطاقة الرمادية.'
              : 'Je ne suis pas le propriétaire du véhicule indiqué sur la carte grise.'}
          </span>
          <span className="block text-xs text-stone dark:text-sand-soft">
            {isAr
              ? 'سيتم تسجيل بياناتكم بشكل منفصل كطالب للطلب (مفوض عائلي، شركة، كراج...).'
              : 'Vos coordonnées seront enregistrées séparément en tant que demandeur (famille, gestionnaire de flotte, garage…).'}
          </span>
        </span>
      </label>

      {requester.isDifferentFromHolder && (
        <div className="rounded-xl border border-brass/55 bg-white dark:bg-walnut-surface p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-burgundy dark:text-brass-pale">
            <Users className="h-4 w-4" />
            {isAr ? 'بيانات طالب الطلب (منفصلة عن المالك)' : 'Informations du demandeur (séparées du titulaire)'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold">{isAr ? 'الاسم الكامل للطالب *' : 'Nom complet du demandeur *'}</span>
              <input
                type="text"
                value={requester.fullName}
                onChange={(e) => onChangeRequester({ ...requester, fullName: e.target.value })}
                placeholder={isAr ? 'الاسم الكامل' : 'Ex. : Youssef El Amrani'}
                className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">{isAr ? 'الهاتف / واتساب *' : 'Téléphone / WhatsApp *'}</span>
              <input
                type="tel"
                value={requester.phone}
                onChange={(e) => onChangeRequester({ ...requester, phone: e.target.value })}
                placeholder="06 00 00 00 00"
                className="w-full min-h-[44px] px-3 font-mono text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">{isAr ? 'البريد الإلكتروني' : 'E-mail du demandeur'}</span>
              <input
                type="email"
                value={requester.email}
                onChange={(e) => onChangeRequester({ ...requester, email: e.target.value })}
                placeholder="nom@domaine.ma"
                className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">{isAr ? 'صلة القرابة / التفويض (اختياري)' : 'Lien / qualité (optionnel)'}</span>
              <input
                type="text"
                value={requester.relationship}
                onChange={(e) => onChangeRequester({ ...requester, relationship: e.target.value })}
                placeholder={isAr ? 'مثال: فرد من العائلة، مسير أسطول…' : 'Ex. : conjoint, mandataire, gestionnaire flotte…'}
                className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </label>
          </div>
          <p className="text-[11px] text-stone dark:text-sand-soft flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-olive" />
            {isAr
              ? 'الطلب يُقبل للمراجعة الإنسانية ولا يُرفض تلقائياً. قد يطلب المشغّل إثبات التفويض لاحقاً وفق القوانين السارية.'
              : 'La commande reste acceptée pour revue humaine (aucun blocage automatique). Un justificatif de mandat pourra être demandé par l’opérateur selon la réglementation applicable.'}
          </p>
        </div>
      )}

      {/* Optional separate delivery recipient */}
      <div className="pt-3 border-t border-sand dark:border-walnut-border space-y-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={recipient.isDifferentFromRequester}
            onChange={(e) =>
              onChangeRecipient({ ...recipient, isDifferentFromRequester: e.target.checked })
            }
            className="mt-1 h-4 w-4 accent-burgundy shrink-0"
          />
          <span className="text-sm font-semibold text-charcoal dark:text-ivory">
            {isAr
              ? 'المستلم النهائي للتوصيل شخص آخر (Destinataire — اختياري)'
              : 'Livrer à un destinataire différent (optionnel)'}
          </span>
        </label>

        {recipient.isDifferentFromRequester && (
          <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 flex items-center gap-2 text-xs font-bold text-brass-text dark:text-brass-pale">
              <Package className="h-4 w-4" />
              {isAr ? 'معلومات المستلم (Destinataire)' : 'Coordonnées du destinataire'}
            </div>
            <label className="space-y-1">
              <span className="text-xs font-semibold">{isAr ? 'الاسم الكامل للمستلم *' : 'Nom complet *'}</span>
              <input
                type="text"
                value={recipient.fullName}
                onChange={(e) => onChangeRecipient({ ...recipient, fullName: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">{isAr ? 'الهاتف *' : 'Téléphone *'}</span>
              <input
                type="tel"
                value={recipient.phone}
                onChange={(e) => onChangeRecipient({ ...recipient, phone: e.target.value })}
                className="w-full min-h-[42px] px-3 font-mono text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">{isAr ? 'المدينة' : 'Ville'}</span>
              <select
                value={recipient.city}
                onChange={(e) => onChangeRecipient({ ...recipient, city: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
              >
                {MOROCCO_DELIVERY_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold">{isAr ? 'العنوان *' : 'Adresse de réception *'}</span>
              <input
                type="text"
                value={recipient.address}
                onChange={(e) => onChangeRecipient({ ...recipient, address: e.target.value })}
                className="w-full min-h-[42px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
              />
            </label>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand dark:border-walnut-border">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-sm font-semibold inline-flex items-center gap-2 hover:border-burgundy"
        >
          <ArrowLeft className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
          {isAr ? 'رجوع للخريطة' : 'Retour à la carte'}
        </button>

        <button
          type="button"
          disabled={!requesterValid || !recipientValid || isSaving}
          onClick={onContinue}
          className="min-h-[48px] px-6 rounded-lg bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong disabled:cursor-not-allowed text-ivory text-sm font-bold inline-flex items-center gap-2 transition-colors"
        >
          {isSaving
            ? isAr
              ? 'جارٍ الحفظ…'
              : 'Enregistrement…'
            : isAr
              ? 'معاينة اللوحة المشتقة'
              : 'Voir l’aperçu de ma plaque'}
          <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </div>
  );
}
