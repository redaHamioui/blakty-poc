import { useRef, useState } from 'react';
import { validateKycUploadFile } from '../../data/plateValidation';
import { attemptLocalVehicleDocumentExtraction } from '../../lib/vehicleDocumentParser';
import type {
  DocumentExtractionResult,
  KycDocument,
  VehicleEligibilityInput,
} from '../../types/order';
import { VehicleDetailsForm } from './vehicle/VehicleDetailsForm';
import { VehicleDocumentDropzone } from './vehicle/VehicleDocumentDropzone';

interface StepVehicleProps {
  vehicle: VehicleEligibilityInput;
  onChangeVehicle: (next: VehicleEligibilityInput) => void;
  kycDoc: KycDocument | null;
  onChangeKycDoc: (doc: KycDocument | null) => void;
  extraction: DocumentExtractionResult | null;
  onChangeExtraction: (res: DocumentExtractionResult | null) => void;
  confirmed: boolean;
  onChangeConfirmed: (val: boolean) => void;
  onContinue: () => void;
  onSkipToManual: () => void;
  requireDocument?: boolean;
  lang: 'fr' | 'ar';
}

export function StepVehicle({
  vehicle,
  onChangeVehicle,
  kycDoc,
  onChangeKycDoc,
  extraction,
  onChangeExtraction,
  confirmed,
  onChangeConfirmed,
  onContinue,
  onSkipToManual,
  requireDocument = true,
  lang,
}: StepVehicleProps) {
  const isAr = lang === 'ar';
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  function updateField<K extends keyof VehicleEligibilityInput>(
    key: K,
    value: VehicleEligibilityInput[K]
  ) {
    setFormError(null);
    onChangeConfirmed(false);
    const next: VehicleEligibilityInput = { ...vehicle, [key]: value };

    // Réinitialiser les champs conditionnels devenus non pertinents
    if (key === 'registrationSituation' && value !== 'existing_morocco') {
      next.administrativeOperation = 'none';
      next.currentPlateFormat = '';
      next.intendedUse = '';
    }
    if (key === 'registrationSituation' && value !== 'imported') {
      next.countryOfRegistration = '';
    }
    if (key === 'administrativeOperation' && value !== 'none') {
      next.currentPlateFormat = value === 'damaged_illegible' ? vehicle.currentPlateFormat : '';
    }
    if (key === 'vehicleCategory' && (value === 'trailer_over_750' || value === 'special_other')) {
      next.currentPlateFormat = '';
      next.intendedUse = '';
    }
    onChangeVehicle(next);
  }

  function processUploadedDoc(doc: KycDocument) {
    setUploadError(null);
    setIsUploading(true);
    setUploadProgress(25);
    onChangeKycDoc({ ...doc, validated: false });

    const steps = [60, 100];
    steps.forEach((pct, idx) => {
      window.setTimeout(() => {
        setUploadProgress(pct);
        if (pct === 100) {
          setIsUploading(false);
          const readyDoc: KycDocument = { ...doc, validated: true };
          onChangeKycDoc(readyDoc);
          const ext = attemptLocalVehicleDocumentExtraction(doc.name);
          onChangeExtraction(ext);

          if (ext.fields.registrationNumber?.value || ext.fields.prefectureCode?.value) {
            onChangeVehicle({
              ...vehicle,
              registrationNumber:
                ext.fields.registrationNumber?.value ?? vehicle.registrationNumber,
              prefectureCode: ext.fields.prefectureCode?.value
                ? Number(ext.fields.prefectureCode.value)
                : vehicle.prefectureCode,
            });
          }
        }
      }, 180 * (idx + 1));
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
      setUploadError(validation.error);
      return;
    }

    const sizeLabel = `${(file.size / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`;
    const uploadedAt = new Date().toLocaleTimeString(isAr ? 'ar-MA' : 'fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (validation.kind === 'image') {
      const reader = new FileReader();
      reader.onload = () => {
        processUploadedDoc({
          name: file.name,
          size: sizeLabel,
          type: 'Image',
          previewUrl: typeof reader.result === 'string' ? reader.result : null,
          uploadedAt,
          validated: false,
        });
      };
      reader.onerror = () => {
        setUploadError(
          isAr
            ? 'تعذّرت قراءة هذا الملف. يُرجى تجربة صورة أخرى أو متابعة الإدخال اليدوي.'
            : 'Impossible de lire ce fichier. Essayez une autre image ou complétez le formulaire manuellement.'
        );
      };
      reader.readAsDataURL(file);
      return;
    }

    processUploadedDoc({
      name: file.name,
      size: sizeLabel,
      type: 'PDF',
      previewUrl: null,
      uploadedAt,
      validated: false,
    });
  }

  function handleUseSpecimen() {
    processUploadedDoc({
      name: 'carte-grise-48120-48.pdf',
      size: '1,24 Mo',
      type: isAr ? 'نموذج تجريبي PDF' : 'Spécimen PDF',
      previewUrl: null,
      uploadedAt: new Date().toLocaleTimeString(isAr ? 'ar-MA' : 'fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      validated: false,
    });
  }

  function handleSubmit() {
    if (requireDocument && !kycDoc) {
      setFormError(
        isAr
          ? 'إرفاق البطاقة الرمادية مطلوب لإجراء التحقق من الأهلية. لطلب لوحة مباشرة بدون بطاقة رمادية، اختر «طلب لوحة مباشرة».'
          : 'Veuillez ajouter votre carte grise pour lancer la vérification d’éligibilité. Pour commander sans carte grise, choisissez « Commander une plaque ».'
      );
      return;
    }
    if (!vehicle.vehicleCategory) {
      setFormError(
        isAr
          ? 'يُرجى اختيار نوع المركبة للمتابعة.'
          : 'Veuillez sélectionner le type de véhicule pour vérifier votre situation.'
      );
      return;
    }
    if (
      (vehicle.vehicleCategory === 'normal_car' ||
        vehicle.vehicleCategory === 'moped_light_2_3') &&
      !vehicle.registrationSituation
    ) {
      setFormError(
        isAr
          ? 'يُرجى تحديد وضعية تسجيل المركبة.'
          : 'Veuillez indiquer la situation actuelle de votre véhicule.'
      );
      return;
    }
    if (!confirmed) {
      setFormError(
        isAr
          ? 'يُرجى تأكيد صحة المعلومات قبل الانتقال إلى نتيجة الأهلية.'
          : 'Veuillez confirmer ces informations avant de consulter votre résultat d’éligibilité.'
      );
      return;
    }
    setFormError(null);
    onContinue();
  }

  const isExistingCar =
    vehicle.vehicleCategory === 'normal_car' &&
    vehicle.registrationSituation === 'existing_morocco';

  const showPlateFormatField =
    isExistingCar &&
    (vehicle.administrativeOperation === 'none' ||
      vehicle.administrativeOperation === 'damaged_illegible');

  const showIntendedUseField =
    isExistingCar &&
    vehicle.administrativeOperation === 'none' &&
    (vehicle.currentPlateFormat === 'old_domestic_arabic' ||
      vehicle.currentPlateFormat === 'old_international_separate_ma');

  const regNumExtracted = extraction?.fields.registrationNumber?.source === 'extracted';
  const prefExtracted = extraction?.fields.prefectureCode?.source === 'extracted';

  return (
    <div className="space-y-8">
      {/* En-tête simple de l'étape */}
      <div className="max-w-2xl">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal dark:text-ivory">
          {isAr ? 'البطاقة الرمادية لمركبتكم' : 'Votre carte grise'}
        </h2>
        <p className="mt-2 text-sm sm:text-base text-stone dark:text-sand-soft leading-relaxed">
          {isAr
            ? 'أضيفوا البطاقة الرمادية لتسهيل ملء معلومات مركبتكم تلقائياً والتحقق مما إذا كنتم فعلاً بحاجة إلى لوحة جديدة.'
            : 'Ajoutez votre carte grise pour préremplir automatiquement les informations de votre véhicule.'}
        </p>
      </div>

      <VehicleDocumentDropzone
        isAr={isAr}
        fileRef={fileRef}
        cameraRef={cameraRef}
        isDragging={isDragging}
        setIsDragging={setIsDragging}
        isUploading={isUploading}
        uploadProgress={uploadProgress}
        setUploadProgress={setUploadProgress}
        uploadError={uploadError}
        kycDoc={kycDoc}
        extraction={extraction}
        onRemoveDoc={() => onChangeKycDoc(null)}
        onClearExtraction={() => onChangeExtraction(null)}
        onFile={handleFile}
        onUseSpecimen={handleUseSpecimen}
        onSkipToManual={onSkipToManual}
      />
      <VehicleDetailsForm
        isAr={isAr}
        vehicle={vehicle}
        confirmed={confirmed}
        formError={formError}
        setFormError={setFormError}
        showPlateFormatField={showPlateFormatField}
        showIntendedUseField={showIntendedUseField}
        regNumExtracted={regNumExtracted}
        prefExtracted={prefExtracted}
        updateField={updateField}
        onChangeConfirmed={onChangeConfirmed}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
