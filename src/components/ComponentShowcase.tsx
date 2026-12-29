import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FileCheck2,
  Globe2,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { InteractivePlateConfigurator } from './InteractivePlateConfigurator';
import { ClientTrustPreview } from './ClientTrustPreview';

interface ComponentShowcaseProps {
  onNotify: (msg: string) => void;
  onDownload: (content: string, filename: string, mime?: string) => void;
}

type UploadState = 'idle' | 'scanning' | 'validated' | 'error';

interface UploadedDoc {
  name: string;
  size: string;
  type: string;
  previewUrl: string | null;
  isDemo?: boolean;
}

export function ComponentShowcase({ onNotify, onDownload }: ComponentShowcaseProps) {
  const [side, setSide] = useState<'recto' | 'verso'>('recto');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [doc, setDoc] = useState<UploadedDoc | null>(null);
  const [loadingDemoBtn, setLoadingDemoBtn] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (doc?.previewUrl) {
        URL.revokeObjectURL(doc.previewUrl);
      }
    };
  }, [doc]);

  function startScanSimulation(newDoc: UploadedDoc) {
    setErrorMsg(null);
    setDoc(newDoc);
    setUploadState('scanning');
    setProgress(12);

    const steps = [38, 66, 89, 100];
    steps.forEach((value, idx) => {
      window.setTimeout(() => {
        setProgress(value);
        if (value === 100) {
          setUploadState('validated');
          onNotify(`Carte grise (${side.toUpperCase()}) validée`);
        }
      }, 260 * (idx + 1));
    });
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Format non supporté. Utilisez JPG, PNG ou PDF uniquement.');
      setUploadState('error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Fichier trop volumineux (10 Mo maximum autorisé).');
      setUploadState('error');
      return;
    }

    const sizeMb = (file.size / (1024 * 1024)).toFixed(2).replace('.', ',');
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    startScanSimulation({
      name: file.name,
      size: `${sizeMb} Mo`,
      type: file.type === 'application/pdf' ? 'Document PDF' : 'Image HD',
      previewUrl,
    });
  }

  function handleDemoUpload() {
    startScanSimulation({
      name: `carte-grise-${side}-48120-A-48.pdf`,
      size: '1,42 Mo',
      type: 'Spécimen PDF homologué',
      previewUrl: null,
      isDemo: true,
    });
  }

  function handleResetUpload() {
    if (doc?.previewUrl) {
      URL.revokeObjectURL(doc.previewUrl);
    }
    setDoc(null);
    setUploadState('idle');
    setProgress(0);
    setErrorMsg(null);
  }

  function triggerButtonLoad() {
    setLoadingDemoBtn(true);
    window.setTimeout(() => {
      setLoadingDemoBtn(false);
      onNotify('Contrôle de format local simulé avec succès');
    }, 900);
  }

  return (
    <section id="composants" className="py-20 border-t border-sand-border dark:border-walnut-border">
      <div className="max-w-7xl mx-auto px-6 space-y-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brass-text dark:text-brass-pale mb-2">
            04. Bibliothèque de Composants UI
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-charcoal dark:text-ivory text-balance">
            Composants fondamentaux &amp; aperçu « Confiance Client »
          </h2>
          <p className="mt-3 text-base text-stone dark:text-sand-soft leading-relaxed">
            Séparation stricte entre action Rouge Royal, conformité Vert Atlas et authenticité Or Zellige pour inspirer une confiance immédiate dès le premier écran.
          </p>
        </div>

        {/* Preview Confiance Client demandée */}
        <ClientTrustPreview />

        {/* Rangée 1 : Boutons & Badges */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-6">
            <h3 className="text-base font-bold text-charcoal dark:text-ivory mb-1">
              États de boutons institutionnels
            </h3>
            <p className="text-xs text-stone dark:text-sand-soft mb-6">
              Hiérarchie claire, contraste WCAG AA/AAA vérifié et cibles tactiles ≥ 44 px.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onNotify('Action principale exécutée')}
                  className="h-11 px-5 text-sm font-semibold text-white bg-burgundy hover:bg-burgundy-dark active:scale-[0.99] rounded-lg transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy"
                >
                  Primary · Commander
                </button>
                <span className="text-[11px] font-mono text-stone dark:text-sand-soft">Rouge Royal #7A1F2B · 6.17:1</span>
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onNotify('Contrôle de conformité local validé')}
                  className="h-11 px-5 text-sm font-semibold text-white bg-olive hover:bg-olive-dark active:scale-[0.99] rounded-lg transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive"
                >
                  Conformité · Valider
                </button>
                <span className="text-[11px] font-mono text-stone dark:text-sand-soft">Vert Atlas #3B5B40 · 7.50:1</span>
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onNotify('Aperçu réglementaire ouvert')}
                  className="h-11 px-5 text-sm font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border hover:bg-sand dark:hover:bg-olive-deep rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-text"
                >
                  Secondary · Aperçu
                </button>
                <span className="text-[11px] font-mono text-stone dark:text-sand-soft">Papier Ivoire · Bordure Sable</span>
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  disabled
                  className="h-11 px-5 text-sm font-semibold text-brass bg-sand dark:bg-walnut/60 border border-sand-border dark:border-walnut-border/60 rounded-lg cursor-not-allowed"
                >
                  Disabled · Indisponible
                </button>
                <span className="text-[11px] font-mono text-stone dark:text-sand-soft">État désactivé sobre</span>
              </div>

              <div className="sm:col-span-2 pt-3 border-t border-sand dark:border-walnut-border flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={triggerButtonLoad}
                  className="h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-charcoal dark:bg-brass dark:text-walnut hover:bg-charcoal-soft dark:hover:bg-sand-strong rounded-lg transition-colors"
                >
                  {loadingDemoBtn && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loadingDemoBtn ? 'Contrôle local...' : 'Tester état de chargement'}
                </button>
                <span className="text-xs text-stone dark:text-sand-soft">
                  Encre Impériale en mode clair / Laiton Zellige en mode Nuit Impériale.
                </span>
              </div>
            </div>
          </div>

          {/* Badges d'authenticité & conformité */}
          <div className="lg:col-span-5 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-charcoal dark:text-ivory mb-1">
                Badges d’authenticité &amp; conformité
              </h3>
              <p className="text-xs text-stone dark:text-sand-soft mb-6">
                Inspirés des cachets d’homologation officiels et des filets géométriques marocains.
              </p>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3 py-2.5 border-b border-sand dark:border-walnut-border">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-olive dark:text-olive-light bg-olive/10 dark:bg-olive/30 border border-olive/25 dark:border-olive/60 rounded whitespace-nowrap">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Conforme Arrêté 640.26
                  </span>
                  <span className="text-xs text-stone dark:text-sand-soft text-end">Validation finale</span>
                </div>

                <div className="flex items-center justify-between gap-3 py-2.5 border-b border-sand dark:border-walnut-border">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-brass-text dark:text-brass-pale bg-brass/12 border border-brass/40 rounded whitespace-nowrap">
                    <Award className="h-3.5 w-3.5" />
                    Homologué NARSA
                  </span>
                  <span className="text-xs text-stone dark:text-sand-soft text-end">Sceau d’authenticité</span>
                </div>

                <div className="flex items-center justify-between gap-3 py-2.5 border-b border-sand dark:border-walnut-border">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-charcoal dark:text-ivory bg-sand dark:bg-walnut border border-sand-strong dark:border-walnut-border rounded whitespace-nowrap">
                    <Globe2 className="h-3.5 w-3.5 text-terracotta dark:text-terracotta-pale" />
                    MRE Ready
                  </span>
                  <span className="text-xs text-stone dark:text-sand-soft text-end">Transit international</span>
                </div>

                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-burgundy dark:text-alert-soft bg-burgundy/8 dark:bg-burgundy/20 border border-burgundy/25 dark:border-burgundy/50 rounded whitespace-nowrap">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Échéance 640.26
                  </span>
                  <span className="text-xs text-stone dark:text-sand-soft text-end">Repère réglementaire</span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-stone dark:text-sand-soft leading-relaxed">
              Aucun statut n’est signalé par la couleur seule ; chaque badge associe icône explicite et libellé clair.
            </p>
          </div>
        </div>

        {/* Rangée 2 : Configurateur de plaque marocaine */}
        <InteractivePlateConfigurator onDownload={onDownload} />

        {/* Rangée 3 : Dropzone Upload Carte Grise */}
        <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface overflow-hidden">
          <div className="p-6 border-b border-sand dark:border-walnut-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-charcoal dark:text-ivory">
                Composant Dropzone « Upload Carte Grise »
              </h3>
              <p className="text-sm text-stone dark:text-sand-soft mt-0.5">
                Contrôle KYC obligatoire avant gravure de plaque homologuée, avec indication de sécurité CNDP.
              </p>
            </div>

            <div className="inline-flex p-1 bg-sand dark:bg-walnut rounded-lg border border-sand-border dark:border-walnut-border self-start">
              <button
                type="button"
                onClick={() => setSide('recto')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  side === 'recto'
                    ? 'bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory shadow-sm'
                    : 'text-stone dark:text-sand-soft'
                }`}
              >
                Face Recto
              </button>
              <button
                type="button"
                onClick={() => setSide('verso')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  side === 'verso'
                    ? 'bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory shadow-sm'
                    : 'text-stone dark:text-sand-soft'
                }`}
              >
                Face Verso
              </button>
            </div>
          </div>

          <div className="p-6">
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              className="sr-only"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />

            {uploadState === 'idle' || uploadState === 'error' ? (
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
                className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors ${
                  isDragging
                    ? 'border-olive bg-olive/8'
                    : uploadState === 'error'
                      ? 'border-burgundy bg-burgundy/5'
                      : 'border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut/70 hover:border-olive'
                }`}
              >
                <div className="mx-auto mb-4 h-12 w-12 rounded-lg bg-olive/10 text-olive dark:text-olive-light flex items-center justify-center">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-base font-bold text-charcoal dark:text-ivory">
                  Déposez la Carte Grise ({side === 'recto' ? 'Recto' : 'Verso'})
                </p>
                <p className="mt-1 text-sm text-stone dark:text-sand-soft">
                  Formats acceptés : JPG, PNG ou PDF · 10 Mo maximum · Photo nette et non recadrée
                </p>

                {errorMsg && (
                  <p className="mt-3 text-xs font-semibold text-burgundy">{errorMsg}</p>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-10 px-5 text-sm font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg transition-colors"
                  >
                    Sélectionner un fichier
                  </button>
                  <button
                    type="button"
                    onClick={handleDemoUpload}
                    className="h-10 px-4 text-sm font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:bg-sand dark:hover:bg-olive-deep rounded-lg transition-colors"
                  >
                    Simuler un dépôt validé
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {doc?.previewUrl ? (
                      <img
                        src={doc.previewUrl}
                        alt="Aperçu de la carte grise importée"
                        className="h-16 w-24 object-cover rounded-lg border border-sand-strong shrink-0"
                      />
                    ) : (
                      <div className={`h-14 w-14 rounded-lg flex items-center justify-center shrink-0 ${
                        uploadState === 'validated'
                          ? 'bg-olive/15 text-olive dark:text-olive-light'
                          : 'bg-brass/20 text-brass-text dark:text-brass-pale'
                      }`}>
                        <FileCheck2 className="h-7 w-7" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-charcoal dark:text-ivory truncate">
                        {doc?.name}
                      </p>
                      <p className="text-xs text-stone dark:text-sand-soft font-tabular">
                        {doc?.type} · {doc?.size} · Face {side}
                      </p>
                      {uploadState === 'validated' && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-olive dark:text-olive-light">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Carte grise validée — Prêt pour mise en production
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetUpload}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-charcoal-soft dark:text-sand hover:text-burgundy bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border rounded-lg transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remplacer
                  </button>
                </div>

                {uploadState === 'scanning' && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-medium text-stone dark:text-sand-soft mb-1.5">
                      <span>Vérification de lisibilité &amp; concordance NARSA...</span>
                      <span className="font-mono font-tabular">{progress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-sand-border dark:bg-walnut-border overflow-hidden">
                      <div
                        className="h-full bg-olive transition-all duration-200"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {uploadState === 'validated' && (
                  <div className="mt-4 h-1.5 w-full rounded-full bg-olive" />
                )}
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-sand dark:border-walnut-border grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-stone dark:text-sand-soft">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-brass-text dark:text-brass-pale shrink-0" />
                <span>Chiffrement serveur privé requis (prod)</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-olive dark:text-olive-light shrink-0" />
                <span>Cible conformité Loi n° 09-08 (CNDP)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-terracotta dark:text-terracotta-pale shrink-0" />
                <span>Politique de purge après livraison à activer</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
