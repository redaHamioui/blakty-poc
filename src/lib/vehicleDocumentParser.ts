import type { DocumentExtractionResult, ExtractedFieldMeta, VehicleEligibilityInput } from '../types/order.ts';

/**
 * Extracteur prudent côté navigateur (MVP sans service OCR serveur actif).
 * - Ne prétend JAMAIS qu'un OCR cloud ou IA est actif s'il n'existe pas.
 * - Extrait uniquement les indices fiables évidents dans un nom de fichier structuré
 *   (ex: `carte-grise-48120-48.pdf`) et indique explicitement au client que la
 *   vérification et le complément manuel restent nécessaires.
 */
export function attemptLocalVehicleDocumentExtraction(
  fileName: string
): DocumentExtractionResult {
  const fields: Partial<Record<keyof VehicleEligibilityInput, ExtractedFieldMeta>> = {};
  const match = fileName.match(/(\d{1,5})[-_\s]([1-9]\d?)\.(pdf|jpe?g|png)$/i);

  if (match) {
    const candidateNumber = match[1];
    const candidateCode = Number(match[2]);
    if (Number(candidateNumber) >= 1 && Number(candidateNumber) <= 99999) {
      fields.registrationNumber = {
        value: candidateNumber,
        source: 'extracted',
        confidence: 'low',
      };
    }
    if (candidateCode >= 1 && candidateCode <= 86) {
      fields.prefectureCode = {
        value: String(candidateCode),
        source: 'extracted',
        confidence: 'low',
      };
    }
  }

  const hasAny = Object.keys(fields).length > 0;

  if (hasAny) {
    return {
      ocrAvailable: false,
      status: 'extracted_partial',
      messageFr:
        'Certains champs ont été préremplis à partir du document (confiance limitée — à vérifier). La lecture automatique complète (OCR serveur) n’est pas active dans cette version.',
      messageAr:
        'تم ملء بعض الخانات بشكل أولي (يُرجى التحقق منها). القراءة الآلية الكاملة غير مفعّلة في هذه النسخة.',
      fields,
    };
  }

  return {
    ocrAvailable: false,
    status: 'unavailable_manual_required',
    messageFr:
      'Votre document est bien joint. La lecture automatique (OCR) n’étant pas encore activée, complétez les quelques informations ci-dessous en 30 secondes.',
    messageAr:
      'تم إرفاق وثيقتكم بنجاح. بما أن القراءة الآلية غير مفعّلة بعد، يُرجى إكمال المعلومات المختصرة أسفله.',
    fields: {},
  };
}
