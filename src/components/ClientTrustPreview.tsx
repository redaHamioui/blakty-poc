import { CheckCircle2, FileCheck2, MapPin, ShieldCheck } from 'lucide-react';
import { BlaktyCompactBadge } from './BlaktyLogos';

export function ClientTrustPreview() {
  return (
    <div className="rounded-xl border border-brass/55 bg-white dark:bg-walnut-surface overflow-hidden">
      {/* En-tête officiel institutionnel + oriental maîtrisé */}
      <div className="px-6 py-4 bg-ivory dark:bg-walnut border-b border-sand-border dark:border-walnut-border flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BlaktyCompactBadge variant="light" className="h-9 w-auto dark:hidden" />
          <BlaktyCompactBadge variant="dark" className="h-9 w-auto hidden dark:block" />
          <div className="h-6 w-[1px] bg-sand-strong dark:bg-walnut-border hidden sm:block" aria-hidden="true" />
          <div className="text-xs leading-tight">
            <p className="font-bold text-charcoal dark:text-ivory">
              Portail d’Homologation &amp; Suivi Dossier
            </p>
            <p className="text-stone dark:text-sand-soft">
              Référence Arrêté ministériel n° 640.26 · NARSA
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-brass-text dark:text-brass-pale bg-brass/12 border border-brass/40 rounded whitespace-nowrap">
            <MapPin className="h-3.5 w-3.5" />
            Préfecture 48 · Oujda-Angad
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-olive dark:text-olive-light bg-olive/10 dark:bg-olive/30 border border-olive/25 dark:border-olive/60 rounded whitespace-nowrap">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Dossier vérifié
          </span>
        </div>
      </div>

      {/* Corps du récapitulatif client sur fond documentaire clair */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone dark:text-sand-soft font-tabular">
            <span className="font-mono font-semibold text-charcoal dark:text-ivory">
              Dossier BK-2026-048120
            </span>
            <span aria-hidden="true">·</span>
            <span>Immatriculation : 48120 - أ - 48</span>
            <span aria-hidden="true">·</span>
            <span>Oriental</span>
          </div>
          <h4 className="text-lg font-bold text-charcoal dark:text-ivory">
            Votre Carte Grise est validée — fabrication prête pour expédition
          </h4>
          <p className="text-sm text-stone dark:text-sand-soft leading-relaxed max-w-2xl">
            Cet aperçu démontre la hiérarchie institutionnelle : fond papier ivoire reposant, confirmation en Vert Atlas (#3B5B40), badge d’authenticité en Or Zellige (#7E622E) et action prioritaire isolée en Rouge Royal (#7A1F2B) sans collision visuelle.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-5 text-xs text-stone dark:text-sand-soft">
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="h-3.5 w-3.5 text-olive dark:text-olive-light" />
              Recto / Verso vérifiés
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-brass-text dark:text-brass-pale" />
              Traitement conforme CNDP
            </span>
          </div>
        </div>

        <div className="md:col-span-4 md:border-s md:border-sand-border dark:md:border-walnut-border md:ps-6 flex flex-col gap-3">
          <div className="p-3.5 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border">
            <p className="text-[11px] font-medium text-stone dark:text-sand-soft">Statut production</p>
            <p className="text-sm font-bold text-olive dark:text-olive-light mt-0.5">Emboutissage autorisé</p>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-sand-border dark:bg-walnut-border overflow-hidden">
              <div className="h-full w-4/5 bg-olive" />
            </div>
          </div>

          <a
            href="#code"
            className="h-10 px-4 inline-flex items-center justify-center text-xs font-semibold text-white bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors whitespace-nowrap"
          >
            Consulter les tokens v2
          </a>
        </div>
      </div>
    </div>
  );
}
