import { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { validateKycUploadFile } from '../../data/plateValidation';
import type { FileUploadPayload } from '../../lib/carteGriseApiClient';
import type { CarteGriseSide } from '../../types/carteGrise';

export interface LocalSelectedFile {
  side: CarteGriseSide;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  previewUrl: string | null;
  contentBase64: string;
}

interface Step1CarteGriseUploadProps {
  recto: LocalSelectedFile | null;
  verso: LocalSelectedFile | null;
  onSelectFile: (side: CarteGriseSide, file: LocalSelectedFile | null) => void;
  onUseSpecimen: () => void;
  onAnalyze: () => void;
  isSubmitting: boolean;
  error: string | null;
  lang: 'fr' | 'ar';
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier sélectionné.'));
    reader.readAsDataURL(file);
  });
}

// Tiny valid 1x1 PNG used purely for the explicit demo specimen preview upload.
const DEMO_SPECIMEN_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export function buildDemoSpecimenFiles(): { recto: LocalSelectedFile; verso: LocalSelectedFile } {
  return {
    recto: {
      side: 'recto',
      fileName: 'specimen-carte-grise-48120-48-recto.png',
      mimeType: 'image/png',
      sizeBytes: 68,
      sizeLabel: 'Spécimen démo',
      previewUrl: null,
      contentBase64: DEMO_SPECIMEN_PNG_BASE64,
    },
    verso: {
      side: 'verso',
      fileName: 'specimen-carte-grise-48120-48-verso.png',
      mimeType: 'image/png',
      sizeBytes: 68,
      sizeLabel: 'Spécimen démo',
      previewUrl: null,
      contentBase64: DEMO_SPECIMEN_PNG_BASE64,
    },
  };
}

export function toUploadPayload(f: LocalSelectedFile): FileUploadPayload {
  return {
    fileName: f.fileName,
    mimeType: f.mimeType,
    contentBase64: f.contentBase64,
  };
}

export function Step1CarteGriseUpload({
  recto,
  verso,
  onSelectFile,
  onUseSpecimen,
  onAnalyze,
  isSubmitting,
  error,
  lang,
}: Step1CarteGriseUploadProps) {
  const isAr = lang === 'ar';
  const [localError, setLocalError] = useState<string | null>(null);
  const rectoRef = useRef<HTMLInputElement>(null);
  const rectoCamRef = useRef<HTMLInputElement>(null);
  const versoRef = useRef<HTMLInputElement>(null);
  const versoCamRef = useRef<HTMLInputElement>(null);

  async function handlePicked(side: CarteGriseSide, file: File | undefined) {
    if (!file) return;
    setLocalError(null);
    const check = validateKycUploadFile({ name: file.name, type: file.type, size: file.size });
    if (!check.valid) {
      setLocalError(check.error);
      return;
    }
    try {
      const dataUrl = await readAsDataUrl(file);
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const mimeType =
        file.type || (check.kind === 'pdf' ? 'application/pdf' : file.name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
      onSelectFile(side, {
        side,
        fileName: file.name,
        mimeType,
        sizeBytes: file.size,
        sizeLabel: `${(file.size / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`,
        previewUrl: check.kind === 'image' ? dataUrl : null,
        contentBase64: base64,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Erreur lecture fichier.');
    }
  }

  function renderSlot(
    side: CarteGriseSide,
    file: LocalSelectedFile | null,
    inputRef: React.RefObject<HTMLInputElement | null>,
    camRef: React.RefObject<HTMLInputElement | null>,
    required: boolean
  ) {
    const title =
      side === 'recto'
        ? isAr
          ? 'الوجه الأمامي (Recto) *'
          : 'Recto de la carte grise *'
        : isAr
          ? 'الوجه الخلفي (Verso — مستحسن)'
          : 'Verso de la carte grise (recommandé)';

    return (
      <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut p-4 sm:p-5 space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="sr-only"
          aria-label={title}
          onChange={(e) => {
            void handlePicked(side, e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <input
          ref={camRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            void handlePicked(side, e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-charcoal dark:text-ivory">{title}</h3>
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
              file
                ? 'bg-olive/15 text-olive dark:text-olive-light border-olive/40'
                : required
                  ? 'bg-burgundy/10 text-burgundy dark:text-alert-soft border-burgundy/30'
                  : 'bg-sand dark:bg-walnut-surface text-stone dark:text-sand-soft border-sand-strong dark:border-walnut-border'
            }`}
          >
            {file
              ? isAr
                ? 'جاهز'
                : 'Ajouté'
              : required
                ? isAr
                  ? 'إجباري'
                  : 'Obligatoire'
                : isAr
                  ? 'مستحسن'
                  : 'Recommandé'}
          </span>
        </div>

        {!file ? (
          <div className="rounded-lg border-2 border-dashed border-sand-strong dark:border-walnut-border bg-white/70 dark:bg-walnut-surface/60 p-5 text-center space-y-3">
            <UploadCloud className="h-7 w-7 mx-auto text-burgundy dark:text-brass-pale" />
            <p className="text-xs text-stone dark:text-sand-soft">
              {isAr
                ? 'PDF أو JPG أو PNG · بحد أقصى 10 ميغابايت'
                : 'PDF, JPG ou PNG · 10 Mo max'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory transition-colors"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {isAr ? 'اختيار ملف' : 'Importer'}
              </button>
              <button
                type="button"
                onClick={() => camRef.current?.click()}
                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-walnut border border-sand-strong dark:border-walnut-border text-charcoal dark:text-ivory hover:border-burgundy transition-colors"
              >
                <Camera className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
                {isAr ? 'صورة' : 'Photo'}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-olive/40 bg-white dark:bg-walnut-surface p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {file.previewUrl ? (
                <img
                  src={file.previewUrl}
                  alt={file.fileName}
                  className="h-14 w-20 object-cover rounded border border-sand-strong shrink-0"
                />
              ) : (
                <div className="h-12 w-12 rounded bg-sand dark:bg-walnut text-burgundy dark:text-brass-pale flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-charcoal dark:text-ivory truncate">
                  {file.fileName}
                </p>
                <p className="text-[11px] text-stone dark:text-sand-soft flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-olive shrink-0" />
                  {file.sizeLabel} · {file.mimeType.split('/')[1]?.toUpperCase()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                aria-label={isAr ? 'استبدال الملف' : `Remplacer le ${side}`}
                className="min-h-[44px] min-w-[44px] px-2.5 text-[11px] font-semibold rounded border border-sand-strong dark:border-walnut-border hover:border-burgundy inline-flex items-center justify-center gap-1"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isAr ? 'استبدال' : 'Remplacer'}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectFile(side, null)}
                aria-label={isAr ? 'حذف الملف' : `Supprimer le ${side}`}
                className="min-h-[44px] min-w-[44px] rounded border border-burgundy/30 text-burgundy dark:text-alert-soft inline-flex items-center justify-center hover:bg-burgundy/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 max-w-3xl">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded bg-burgundy/10 text-burgundy dark:text-brass-pale border border-burgundy/25">
          <ShieldCheck className="h-3.5 w-3.5" />
          {isAr ? 'الخطوة 1 · مدخل إجباري' : 'Étape 1 · Point d’entrée obligatoire'}
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-charcoal dark:text-ivory">
          {isAr ? 'بطاقتكم الرمادية' : 'Votre carte grise'}
        </h2>
        <p className="text-sm sm:text-base text-stone dark:text-sand-soft leading-relaxed">
          {isAr
            ? 'ارفعوا البطاقة الرمادية لإعداد لوحتكم والتحقق تلقائياً من معطيات مركبتكم.'
            : 'Importez votre carte grise pour configurer votre plaque et vérifier automatiquement les informations de votre véhicule.'}
        </p>
      </div>

      {/* Recto & Verso Upload Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderSlot('recto', recto, rectoRef, rectoCamRef, true)}
        {renderSlot('verso', verso, versoRef, versoCamRef, false)}
      </div>

      {/* Demo specimen shortcut (clearly labeled) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-border dark:border-walnut-border bg-sand/60 dark:bg-walnut/70 px-4 py-3 text-xs">
        <span className="text-stone dark:text-sand-soft">
          {isAr
            ? 'للتجربة الفورية دون رفع وثيقة شخصية، يمكنكم استعمال نموذج تجريبي (MOCK_PILOT_DATA).'
            : 'Pour tester immédiatement le parcours sans déposer de document personnel :'}
        </span>
        <button
          type="button"
          onClick={onUseSpecimen}
          className="min-h-[44px] px-3.5 rounded-lg border border-brass bg-white dark:bg-walnut-surface text-brass-text dark:text-brass-pale font-semibold inline-flex items-center gap-1.5 hover:bg-burgundy/5"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {isAr ? 'تحميل نموذج تجريبي' : 'Charger le spécimen démo'}
        </button>
      </div>

      {(localError || error) && (
        <div role="alert" className="p-3 rounded-lg border border-burgundy/40 bg-burgundy/10 text-xs font-semibold text-burgundy dark:text-alert-soft">
          {localError || error}
        </div>
      )}

      {/* Mandatory privacy & compliance notice */}
      <div className="flex items-start gap-2.5 text-xs text-stone dark:text-sand-soft leading-relaxed">
        <Lock className="h-4 w-4 text-brass-text dark:text-brass-pale shrink-0 mt-0.5" />
        <p>
          {isAr
            ? 'إرفاق البطاقة الرمادية إجباري قبل أي إعداد أو طلب لوحة. تُحفظ الوثائق في خزنة خاصة غير عمومية (وصول موقّع ومؤقت فقط) وفق القانون 09-08.'
            : 'La carte grise est obligatoire avant toute configuration ou commande. Les fichiers sont stockés dans un coffre privé (aucun bucket public, accès signé temporaire uniquement — Loi 09-08).'}
        </p>
      </div>

      <div className="flex justify-end pt-2 border-t border-sand dark:border-walnut-border">
        <button
          type="button"
          disabled={!recto || isSubmitting}
          onClick={onAnalyze}
          className="w-full sm:w-auto min-h-[48px] px-7 rounded-lg bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong disabled:cursor-not-allowed text-ivory text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Sparkles className="h-4 w-4" />
          {isSubmitting
            ? isAr
              ? 'جارٍ التحليل والحفظ الخاص…'
              : 'Analyse et stockage privé…'
            : isAr
              ? 'تحليل بطاقتي الرمادية'
              : 'Analyser ma carte grise'}
        </button>
      </div>
    </div>
  );
}
