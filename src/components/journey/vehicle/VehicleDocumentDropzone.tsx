/**
 * Carte Grise drag-and-drop / camera upload dropzone and specimen selector.
 */
import type { RefObject } from "react";
import { AlertCircle, Camera, FileText, Lock, Trash2, UploadCloud } from "lucide-react";
import type { DocumentExtractionResult, KycDocument } from "../../../types/order";

interface VehicleDocumentDropzoneProps {
  isAr: boolean;
  fileRef: RefObject<HTMLInputElement | null>;
  cameraRef: RefObject<HTMLInputElement | null>;
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
  isUploading: boolean;
  uploadProgress: number;
  setUploadProgress: (v: number) => void;
  uploadError: string | null;
  kycDoc: KycDocument | null;
  extraction: DocumentExtractionResult | null;
  onRemoveDoc: () => void;
  onClearExtraction: () => void;
  onFile: (file: File | undefined) => void;
  onUseSpecimen: () => void;
  onSkipToManual: () => void;
}

export function VehicleDocumentDropzone({
  isAr, fileRef, cameraRef, isDragging, setIsDragging, isUploading, uploadProgress,
  setUploadProgress, uploadError, kycDoc, extraction, onRemoveDoc, onClearExtraction, onFile, onUseSpecimen, onSkipToManual
}: VehicleDocumentDropzoneProps) {
  const handleFile = onFile;
  const handleUseSpecimen = onUseSpecimen;
  const onChangeExtraction = (_v: null) => onClearExtraction();
  return (
      <div className="space-y-3">
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="sr-only"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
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
            className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
              isDragging
                ? 'border-burgundy bg-burgundy/5'
                : 'border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut hover:border-burgundy'
            }`}
          >
            <UploadCloud className="h-8 w-8 mx-auto text-burgundy dark:text-brass-pale mb-3" />
            <p className="text-sm sm:text-base font-semibold text-charcoal dark:text-ivory">
              {isAr
                ? 'اسحبوا البطاقة الرمادية هنا أو اختاروا ملفاً'
                : 'Déposez votre carte grise ici (PDF, JPG ou PNG)'}
            </p>
            <p className="text-xs text-stone dark:text-sand-soft mt-1">
              {isAr
                ? 'بحد أقصى 10 ميغابايت · يدعم التصوير بكاميرا الهاتف'
                : '10 Mo maximum · Photo mobile prise en charge'}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
              >
                <UploadCloud className="h-4 w-4" />
                {isAr ? 'اختيار ملف' : 'Ajouter un fichier'}
              </button>
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors"
              >
                <Camera className="h-4 w-4 text-burgundy dark:text-brass-pale" />
                {isAr ? 'التقاط صورة' : 'Prendre une photo'}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-stone dark:text-sand-soft">
              <button
                type="button"
                onClick={handleUseSpecimen}
                className="underline underline-offset-4 hover:text-burgundy dark:hover:text-brass-pale"
              >
                {isAr ? 'تجربة بنموذج تجريبي' : 'Tester avec un spécimen démo'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onSkipToManual}
                className="underline underline-offset-4 hover:text-burgundy dark:hover:text-brass-pale"
              >
                {isAr ? 'الطلب مباشرة بدون بطاقة رمادية' : 'Commander sans carte grise'}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {kycDoc.previewUrl ? (
                  <img
                    src={kycDoc.previewUrl}
                    alt={isAr ? 'معاينة البطاقة الرمادية' : 'Aperçu de votre carte grise'}
                    className="h-14 w-20 object-cover rounded-lg border border-sand-strong shrink-0"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-lg bg-sand dark:bg-walnut-surface text-burgundy dark:text-brass-pale flex items-center justify-center shrink-0">
                    <FileText className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-charcoal dark:text-ivory truncate">
                    {kycDoc.name}
                  </p>
                  <p className="text-xs text-stone dark:text-sand-soft">
                    {kycDoc.type} · {kycDoc.size} · {kycDoc.validated ? (isAr ? 'مرفق محلياً (قيد التحقق البشري)' : 'Joint (vérification manuelle requise)') : (isAr ? 'جارٍ التحميل...' : 'Chargement...')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="min-h-[40px] px-3 text-xs font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg"
                >
                  {isAr ? 'استبدال' : 'Remplacer'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRemoveDoc();
                    onChangeExtraction(null);
                    setUploadProgress(0);
                  }}
                  aria-label={isAr ? 'حذف الوثيقة' : 'Supprimer la carte grise'}
                  className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy dark:text-terracotta-pale bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isAr ? 'حذف' : 'Supprimer'}
                </button>
              </div>
            </div>

            {isUploading && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-sand-border dark:bg-walnut-border overflow-hidden">
                  <div
                    className="h-full bg-burgundy transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-stone dark:text-sand-soft">
                  {isAr ? 'جارٍ فحص صيغة الملف وحجمه...' : 'Vérification du format et de la taille...'} {uploadProgress}%
                </p>
              </div>
            )}

            {extraction && !isUploading && (
              <p className="text-xs text-stone dark:text-sand-soft flex items-start gap-2 pt-2 border-t border-sand-border dark:border-walnut-border">
                <AlertCircle className="h-4 w-4 text-brass-text dark:text-brass-pale shrink-0 mt-0.5" />
                <span>{isAr ? extraction.messageAr : extraction.messageFr}</span>
              </p>
            )}
          </div>
        )}

        {uploadError && (
          <p className="text-xs font-semibold text-burgundy dark:text-terracotta-pale" role="alert">
            {uploadError}
          </p>
        )}

        {/* Note confidentialité concise et honnête */}
        <p className="text-xs text-stone dark:text-sand-soft flex items-start gap-2 leading-relaxed">
          <Lock className="h-3.5 w-3.5 text-brass-text dark:text-brass-pale shrink-0 mt-0.5" />
          <span>
            {isAr
              ? 'حماية المعطيات (القانون 09-08): في هذه النسخة التجريبية، تبقى الوثيقة داخل المتصفح فقط ولا تُرسل لأي خادم عام. في الإنتاج الفعلي: تخزين خاص مشفر، صلاحيات محدودة، فحص فيروسات وإجراءات اللجنة الوطنية (CNDP).'
              : 'Confidentialité (Loi 09-08) : dans cet aperçu, votre fichier reste uniquement dans votre navigateur. Avant mise en service commerciale : coffre-fort serveur privé chiffré, accès restreint, antivirus, purge automatique et formalités CNDP.'}
          </span>
        </p>
      </div>

  );
}
