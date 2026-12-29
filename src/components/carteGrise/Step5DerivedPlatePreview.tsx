import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Edit3, Eye, ShieldCheck } from 'lucide-react';
import { PLATE_FORMATS } from '../../data/catalog';
import { findRegionForPrefectureCode } from '../../data/moroccoRegionsHierarchy';
import type { DerivedPlateSpec, VehicleHolderSnapshot, RequesterSnapshot } from '../../types/carteGrise';
import type { PlateConfig } from '../../types/order';
import { PlateSvgRenderer } from '../PlateSvgRenderer';

interface Step5DerivedPlatePreviewProps {
  plateConfig: PlateConfig;
  spec: DerivedPlateSpec;
  holder: VehicleHolderSnapshot;
  requester: RequesterSnapshot;
  onCorrectInfo: () => void;
  onBack: () => void;
  onContinue: () => void;
  lang: 'fr' | 'ar';
}

export function Step5DerivedPlatePreview({
  plateConfig,
  spec,
  holder,
  requester,
  onCorrectInfo,
  onBack,
  onContinue,
  lang,
}: Step5DerivedPlatePreviewProps) {
  const isAr = lang === 'ar';
  const [perspective3d, setPerspective3d] = useState(true);
  const formatMeta = PLATE_FORMATS.find((f) => f.id === spec.format) ?? PLATE_FORMATS[0];
  const region = findRegionForPrefectureCode(spec.prefectureCode);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-bold text-brass-text dark:text-brass-pale">
            {isAr ? 'الخطوة 5 · معاينة اللوحة المشتقة' : 'Étape 5 · Aperçu dérivé de votre carte grise'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-charcoal dark:text-ivory">
            {isAr ? 'معاينة لوحتكم المعتمدة' : 'Votre plaque calculée automatiquement'}
          </h2>
          <p className="text-sm text-stone dark:text-sand-soft">
            {isAr
              ? 'تم اشتقاق الصيغة والرمز والأرقام حصرياً من ملف البطاقة الرمادية المُراجع أعلاه (دون إدخال مستقل).'
              : 'Le format, le code préfecture et la séquence sont dérivés exclusivement de votre dossier validé (aucune saisie manuelle parallèle).'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPerspective3d((v) => !v)}
            className="min-h-[38px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-xs font-semibold inline-flex items-center gap-1.5 hover:border-burgundy"
          >
            <Eye className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
            {perspective3d ? 'Vue 2D' : 'Vue 3D'}
          </button>
          <button
            type="button"
            onClick={onCorrectInfo}
            className="min-h-[38px] px-3 rounded-lg border border-burgundy/40 text-burgundy dark:text-brass-pale text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-burgundy/5"
          >
            <Edit3 className="h-3.5 w-3.5" />
            {isAr ? 'تصحيح المعلومات' : 'Corriger les informations'}
          </button>
        </div>
      </div>

      {/* Derived 2D/3D Plate Preview Stage */}
      <div className="rounded-2xl border border-sand-border dark:border-walnut-border bg-sand dark:bg-walnut p-6 sm:p-10 flex flex-col items-center justify-center gap-5">
        <div
          className={`w-full max-w-[460px] transition-transform duration-300 ${
            perspective3d ? 'drop-shadow-xl [transform:perspective(900px)_rotateX(7deg)_rotateY(-4deg)]' : ''
          }`}
        >
          <PlateSvgRenderer config={plateConfig} />
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-olive dark:text-olive-light">
          <ShieldCheck className="h-3.5 w-3.5" />
          {isAr
            ? `مرتبط بملف البطاقة الرمادية: ${spec.derivedFromDossierId ?? 'محلي'}`
            : `Dérivé strictement du dossier : ${spec.derivedFromDossierId ?? 'En cours'}`}
        </span>
      </div>

      {/* Derived specs summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut">
          <p className="text-stone dark:text-sand-soft">{isAr ? 'الصيغة' : 'Format'}</p>
          <p className="font-bold mt-0.5">{formatMeta.title}</p>
          <p className="text-[11px] text-stone dark:text-sand-soft">{formatMeta.dimensions}</p>
        </div>
        <div className="p-3.5 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut">
          <p className="text-stone dark:text-sand-soft">{isAr ? 'التسلسل' : 'Séquence'}</p>
          <p dir="ltr" className="font-mono text-base font-extrabold text-burgundy dark:text-brass-pale mt-0.5">
            {spec.number} | <bdi>{spec.arabicLetter}</bdi> | {spec.prefectureCode}
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut">
          <p className="text-stone dark:text-sand-soft">{isAr ? 'الجهة الإدارية' : 'Région confirmée'}</p>
          <p className="font-bold mt-0.5">
            {region ? (isAr ? region.nameAr : region.nameFr) : `Code ${spec.prefectureCode}`}
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut">
          <p className="text-stone dark:text-sand-soft">{isAr ? 'صاحب البطاقة / الطالب' : 'Titulaire / Demandeur'}</p>
          <p className="font-bold mt-0.5 truncate">{holder.fullName || 'À vérifier'}</p>
          {requester.isDifferentFromHolder && (
            <p className="text-[11px] text-brass-text dark:text-brass-pale truncate">
              {isAr ? `الطالب: ${requester.fullName}` : `Demandeur : ${requester.fullName}`}
            </p>
          )}
        </div>
      </div>

      {spec.needsHumanVerification && (
        <div className="p-3 rounded-lg bg-brass/15 border border-brass/50 text-xs text-charcoal dark:text-ivory flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-brass-text shrink-0" />
          <span>
            {isAr
              ? 'يتطلب هذا الملف مراجعة بشرية قبل التصنيع النهائي.'
              : 'La fabrication restera bloquée jusqu’à validation humaine (VERIFIED) de votre carte grise par BLAKTY.'}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand dark:border-walnut-border">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-sm font-semibold inline-flex items-center gap-2 hover:border-burgundy"
        >
          <ArrowLeft className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
          {isAr ? 'رجوع' : 'Retour'}
        </button>

        <button
          type="button"
          onClick={onContinue}
          className="min-h-[48px] px-6 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-sm font-bold inline-flex items-center gap-2 transition-colors"
        >
          {isAr ? 'اختيار طريقة الاستلام والطلب' : 'Choisir mon mode de commande'}
          <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </div>
  );
}
