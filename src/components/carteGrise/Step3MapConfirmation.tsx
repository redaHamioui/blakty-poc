import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Info, Lock } from 'lucide-react';
import {
  type PrefectureRecord,
  type RegionRecord,
} from '../../data/moroccoRegionsHierarchy';
import type { RegionCheckResult } from '../../types/carteGrise';
import type { PlateConfig } from '../../types/order';
import { MoroccoInteractiveMap } from '../MoroccoInteractiveMap';

interface Step3MapConfirmationProps {
  selectedRegionId: string;
  selectedPrefectureCode: number | null;
  onSelectRegion: (regionId: string) => void;
  onSelectPrefecture: (pref: PrefectureRecord, region: RegionRecord) => void;
  regionCheck: RegionCheckResult;
  overrideReason: string;
  onChangeOverrideReason: (val: string) => void;
  plateConfigPreview: PlateConfig;
  onBack: () => void;
  onContinue: () => void;
  onOpenFindEngraver?: () => void;
  lang: 'fr' | 'ar';
}

export function Step3MapConfirmation({
  selectedRegionId,
  selectedPrefectureCode,
  onSelectRegion,
  onSelectPrefecture,
  regionCheck,
  overrideReason,
  onChangeOverrideReason,
  plateConfigPreview,
  onBack,
  onContinue,
  onOpenFindEngraver,
  lang,
}: Step3MapConfirmationProps) {
  const isAr = lang === 'ar';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-bold text-brass-text dark:text-brass-pale">
            {isAr
              ? 'الخطوة 3 · التأكيد الإداري على خريطة المغرب'
              : 'Étape 3 · Confirmation administrative (Carte du Maroc)'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-charcoal dark:text-ivory">
            {isAr ? 'تطابق الجهة ورمز المدينة' : 'Confirmez la région administrative'}
          </h2>
          <p className="text-xs sm:text-sm text-stone dark:text-sand-soft">
            {isAr
              ? 'تتم مقارنة اختياركم على الخريطة الإدارية بالرمز المستخرج من البطاقة الرمادية فقط (وليست خريطة الورشات).'
              : 'Votre sélection est comparée au code issu de la carte grise. Cette carte administrative est distincte de la carte des graveurs proches.'}
          </p>
        </div>

        {onOpenFindEngraver && (
          <button
            type="button"
            onClick={onOpenFindEngraver}
            className="text-xs font-semibold underline underline-offset-4 text-burgundy dark:text-brass-pale shrink-0"
          >
            {isAr ? 'البحث عن ورشة قريبة (خريطة أخرى)' : 'Voir les ateliers proches (carte dédiée)'}
          </button>
        )}
      </div>

      {/* Consistency Check Banner */}
      <div
        role={regionCheck.status === 'mismatch' ? 'alert' : 'status'}
        className={`rounded-xl border p-4 flex items-start gap-3 text-sm ${
          regionCheck.status === 'mismatch'
            ? 'bg-burgundy/10 border-burgundy/50 text-burgundy dark:text-alert-soft'
            : regionCheck.status === 'match'
              ? 'bg-olive/10 border-olive/45 text-olive-dark dark:text-olive-light'
              : 'bg-sand dark:bg-walnut border-brass/60 text-charcoal dark:text-ivory'
        }`}
      >
        {regionCheck.status === 'mismatch' ? (
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
        ) : regionCheck.status === 'match' ? (
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
        ) : (
          <Info className="h-5 w-5 text-brass-text dark:text-brass-pale shrink-0 mt-0.5" />
        )}
        <div className="space-y-1 flex-1">
          <p className="font-bold leading-snug">
            {isAr ? regionCheck.messageAr : regionCheck.messageFr}
          </p>
          <p className="text-xs opacity-90">{regionCheck.legalBasisNoteFr}</p>

          {regionCheck.status === 'mismatch' && regionCheck.overrideAllowed && (
            <label className="block pt-2 space-y-1">
              <span className="text-xs font-semibold">
                {isAr ? 'سبب التجاوز القانوني (مطلوب):' : 'Motif de dérogation (obligatoire) :'}
              </span>
              <input
                type="text"
                value={overrideReason}
                onChange={(e) => onChangeOverrideReason(e.target.value)}
                placeholder={isAr ? 'مثال: توثيق نقل ملكية…' : 'Précisez la base réglementaire vérifiée…'}
                className="w-full min-h-[40px] px-3 rounded-lg border border-burgundy/40 bg-white dark:bg-walnut-surface text-xs text-charcoal dark:text-ivory"
              />
            </label>
          )}
        </div>
      </div>

      {/* Single authoritative Morocco Administrative Map */}
      <div className="rounded-2xl border border-sand-border dark:border-walnut-border bg-ivory/50 dark:bg-walnut/50 p-2 sm:p-4 overflow-hidden">
        <MoroccoInteractiveMap
          selectedRegionId={selectedRegionId}
          selectedPrefectureCode={selectedPrefectureCode}
          onSelectRegion={onSelectRegion}
          onSelectPrefecture={onSelectPrefecture}
          plateConfig={plateConfigPreview}
          lang={lang}
          mode="embedded"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand dark:border-walnut-border">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-sm font-semibold inline-flex items-center gap-2 hover:border-burgundy"
        >
          <ArrowLeft className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
          {isAr ? 'تعديل المعلومات' : 'Corriger les informations'}
        </button>

        <button
          type="button"
          disabled={regionCheck.blocked || !selectedPrefectureCode}
          onClick={onContinue}
          className="min-h-[48px] px-6 rounded-lg bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong disabled:cursor-not-allowed text-ivory text-sm font-bold inline-flex items-center gap-2 transition-colors"
        >
          {regionCheck.blocked && <Lock className="h-4 w-4" />}
          {regionCheck.blocked
            ? isAr
              ? 'موقوف — تصحيح التطابق مطلوب'
              : 'Progression bloquée (incohérence)'
            : isAr
              ? 'متابعة (صاحب البطاقة / الطالب)'
              : 'Continuer (Titulaire / Demandeur)'}
          {!regionCheck.blocked && <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />}
        </button>
      </div>
    </div>
  );
}
