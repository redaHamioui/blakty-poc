import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  History,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { carteGriseApi } from '../../lib/carteGriseApiClient';
import { SkeletonTable } from '../ui/Skeleton';
import {
  CARTE_GRISE_FIELD_LABELS_FR,
  CARTE_GRISE_STATUS_META,
  VALID_CARTE_GRISE_TRANSITIONS,
} from '../../lib/carteGriseWorkflow';
import type { AdminRole } from '../../types/adminPlatform';
import type {
  CarteGriseDocStatus,
  CarteGriseDossier,
  CarteGriseFieldKey,
  CarteGriseFileRecord,
} from '../../types/carteGrise';

interface AdminVehicleDocumentsPanelProps {
  token: string;
  role: AdminRole;
  onNotify: (msg: string) => void;
  onMutated?: () => void;
}

const ALL_STATUSES: Array<'ALL' | CarteGriseDocStatus> = [
  'ALL',
  'UPLOADED',
  'PROCESSING',
  'REVIEW_REQUIRED',
  'VERIFIED',
  'REJECTED',
  'REPLACED',
];

export function AdminVehicleDocumentsPanel({
  token,
  role,
  onNotify,
  onMutated,
}: AdminVehicleDocumentsPanelProps) {
  const [dossiers, setDossiers] = useState<CarteGriseDossier[]>([]);
  const [allowOverrideFlag, setAllowOverrideFlag] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | CarteGriseDocStatus>('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<{
    url: string;
    originalName: string;
    mimeType: string;
    side: string;
    ttlSeconds: number;
  } | null>(null);

  const canMutate = role === 'admin' || role === 'operator_kyc';
  const canPurge = role === 'admin';

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await carteGriseApi.listAdminDossiers(token, statusFilter, query);
      setDossiers(res.dossiers);
      setAllowOverrideFlag(res.allowRegulatoryOverride);
      if (res.dossiers.length > 0 && (!selectedId || !res.dossiers.some((d) => d.id === selectedId))) {
        setSelectedId(res.dossiers[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement documents véhicule.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter]);

  const selected = useMemo(
    () => dossiers.find((d) => d.id === selectedId) ?? null,
    [dossiers, selectedId]
  );

  async function handleOpenSignedFile(dossier: CarteGriseDossier, file: CarteGriseFileRecord) {
    setError(null);
    try {
      const res = await carteGriseApi.issueSignedFileUrl(token, dossier.id, file.id);
      setViewer({
        url: res.url,
        originalName: res.originalName,
        mimeType: res.mimeType,
        side: `${file.side} v${file.version}`,
        ttlSeconds: res.ttlSeconds,
      });
      onNotify(`Accès privé temporaire émis (${res.ttlSeconds}s)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Impossible d’ouvrir le fichier privé.';
      setError(msg);
      onNotify(msg);
    }
  }

  async function handleTransition(dossier: CarteGriseDossier, nextStatus: CarteGriseDocStatus) {
    setBusy(true);
    setError(null);
    try {
      const res = await carteGriseApi.transitionAdminDossier(token, dossier.id, nextStatus, reason);
      setDossiers((prev) => prev.map((d) => (d.id === dossier.id ? res.dossier : d)));
      setReason('');
      onMutated?.();
      onNotify(`${dossier.id} → ${nextStatus}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Transition refusée.';
      setError(msg);
      onNotify(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handlePurge(dossier: CarteGriseDossier) {
    setBusy(true);
    setError(null);
    try {
      const res = await carteGriseApi.purgeAdminDossier(token, dossier.id);
      setDossiers((prev) => prev.map((d) => (d.id === dossier.id ? res.dossier : d)));
      setViewer(null);
      onMutated?.();
      onNotify(`${dossier.id} : ${res.purgedCount} fichier(s) purgé(s)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Purge refusée.';
      setError(msg);
      onNotify(msg);
    } finally {
      setBusy(false);
    }
  }

  const fieldKeys = Object.keys(CARTE_GRISE_FIELD_LABELS_FR) as CarteGriseFieldKey[];

  return (
    <div className="space-y-5">
      {/* Header & Regulatory Flag Status */}
      <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-extrabold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-burgundy dark:text-brass-pale" />
            Documents du véhicule (Coffre privé · Accès signé temporaire)
          </h2>
          <p className="text-xs text-stone dark:text-sand-soft">
            Revue recto/verso, comparaison OCR vs. valeurs finales, séparation titulaire/demandeur/destinataire et audit immuable.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded border border-brass/50 bg-sand dark:bg-walnut text-brass-deep dark:text-brass-pale shrink-0">
          <Lock className="h-3 w-3" />
          ALLOW_REGULATORY_OVERRIDE = {String(allowOverrideFlag)}
        </span>
      </div>

      {/* Filters */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex flex-col sm:flex-row gap-2.5">
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <Search className="h-4 w-4 text-brass-text absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Dossier CG-..., commande BK-..., plaque, titulaire ou demandeur"
            className="w-full h-10 ps-9 pe-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
        </form>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | CarteGriseDocStatus)}
          className="h-10 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
        >
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st === 'ALL' ? 'Tous les statuts' : `${st} (${CARTE_GRISE_STATUS_META[st].labelFr})`}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-burgundy/10 border border-burgundy/40 text-xs font-semibold text-burgundy dark:text-alert-soft">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={4} cols={5} />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left list */}
          <div className="xl:col-span-4 space-y-2.5">
            {dossiers.length === 0 ? (
              <p className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border text-xs text-stone">
                Aucun dossier correspondant.
              </p>
            ) : (
              dossiers.map((d) => {
                const active = d.id === selectedId;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(d.id);
                      setViewer(null);
                      setReason('');
                    }}
                    className={`w-full text-start p-3.5 rounded-xl border transition-colors space-y-1.5 ${
                      active
                        ? 'bg-white dark:bg-walnut-surface border-burgundy ring-1 ring-burgundy/30'
                        : 'bg-white dark:bg-walnut-surface border-sand-border dark:border-walnut-border hover:border-brass'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold">{d.id}</span>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${CARTE_GRISE_STATUS_META[d.status].badgeClass}`}>
                        {d.status}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate">
                      {d.reviewedFields.registrationNumber ?? '—'} | {d.reviewedFields.arabicLetter ?? '—'} | {d.reviewedFields.prefectureCode ?? '—'}
                      {d.orderId ? ` · ${d.orderId}` : ''}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-stone dark:text-sand-soft">
                      <span className="truncate">{d.vehicleHolder.fullName || 'Titulaire non lu'}</span>
                      {d.manuallyCorrectedFields.length > 0 && (
                        <span className="text-brass-text dark:text-brass-pale font-bold shrink-0">
                          {d.manuallyCorrectedFields.length} diff
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right detail viewer */}
          <div className="xl:col-span-8">
            {!selected ? (
              <div className="p-8 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border text-center text-xs text-stone">
                Sélectionnez un dossier carte grise pour inspecter les documents, le diff OCR et les parties.
              </div>
            ) : (
              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-4 sm:p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sand dark:border-walnut-border">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-mono text-sm font-extrabold">{selected.id}</h3>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${CARTE_GRISE_STATUS_META[selected.status].badgeClass}`}>
                        {selected.status}
                      </span>
                      {selected.dataOrigin === 'MOCK_PILOT_DATA' && (
                        <span className="px-1.5 py-0.5 rounded border border-brass/50 text-[11px] font-mono text-brass-text dark:text-brass-pale">
                          MOCK_PILOT_DATA
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone dark:text-sand-soft mt-0.5">
                      Rétention : {selected.retentionDays} jours · expire le{' '}
                      {new Date(selected.retentionExpiresAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  {canPurge && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handlePurge(selected)}
                      className="min-h-[34px] px-3 rounded-lg border border-burgundy/40 text-burgundy dark:text-alert-soft text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-burgundy/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Purger (Loi 09-08)
                    </button>
                  )}
                </div>

                {/* Recto / Verso / Replaced Files */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold">Fichiers privés (Recto / Verso / Historique REPLACED)</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {[selected.rectoFile, selected.versoFile, ...selected.fileHistory]
                      .filter((f): f is CarteGriseFileRecord => Boolean(f))
                      .map((f) => (
                        <div
                          key={f.id}
                          className={`p-3 rounded-lg border text-xs space-y-2 ${
                            f.status === 'REPLACED'
                              ? 'bg-sand/50 dark:bg-walnut/50 border-dashed border-sand-strong'
                              : 'bg-ivory dark:bg-walnut border-sand-border dark:border-walnut-border'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold uppercase text-[11px]">
                              {f.side} v{f.version}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded border text-[11px] font-bold ${CARTE_GRISE_STATUS_META[f.status].badgeClass}`}>
                              {f.purgedAt ? 'PURGÉ' : f.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="h-4 w-4 text-burgundy dark:text-brass-pale shrink-0" />
                            <span className="truncate font-mono text-[11px]">{f.originalName}</span>
                          </div>
                          {canMutate && !f.purgedAt && (
                            <button
                              type="button"
                              onClick={() => void handleOpenSignedFile(selected, f)}
                              className="w-full min-h-[32px] rounded border border-burgundy/35 text-burgundy dark:text-brass-pale text-[11px] font-semibold inline-flex items-center justify-center gap-1 hover:bg-burgundy/5"
                            >
                              <Eye className="h-3 w-3" />
                              Voir (lien signé 120s)
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                </div>

                {/* Full-resolution signed preview panel */}
                {viewer && (
                  <div className="rounded-xl border border-burgundy/40 bg-ivory dark:bg-walnut p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold truncate">
                        Aperçu sécurisé — {viewer.originalName} ({viewer.side}, TTL {viewer.ttlSeconds}s)
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={viewer.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline text-burgundy dark:text-brass-pale font-semibold"
                        >
                          Original <ExternalLink className="h-3 w-3" />
                        </a>
                        <button type="button" onClick={() => setViewer(null)} aria-label="Fermer aperçu">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <iframe
                      title={`Aperçu ${viewer.originalName}`}
                      src={viewer.url}
                      className="w-full h-64 rounded-lg border border-sand-border bg-white"
                    />
                  </div>
                )}

                {/* Separated Titulaire / Demandeur / Destinataire cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-olive/6 border border-olive/35 space-y-1">
                    <p className="text-[11px] font-bold uppercase text-olive dark:text-olive-light">
                      Titulaire (carte grise)
                    </p>
                    <p className="font-bold">{selected.vehicleHolder.fullName || 'Non lu'}</p>
                    <p className="text-[11px] text-stone dark:text-sand-soft">
                      {selected.vehicleHolder.address || 'Adresse non renseignée'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-brass/10 border border-brass/45 space-y-1">
                    <p className="text-[11px] font-bold uppercase text-brass-text dark:text-brass-pale">
                      Demandeur {selected.requester.isDifferentFromHolder ? '(différent)' : '(= titulaire)'}
                    </p>
                    <p className="font-bold">{selected.requester.fullName || '—'}</p>
                    <p className="text-[11px] font-mono">{selected.requester.phone || '—'}</p>
                    {selected.requester.relationship && (
                      <p className="text-[11px] text-stone dark:text-sand-soft">{selected.requester.relationship}</p>
                    )}
                  </div>
                  <div className="p-3 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border space-y-1">
                    <p className="text-[11px] font-bold uppercase text-stone dark:text-sand-soft">
                      Destinataire (livraison)
                    </p>
                    {selected.recipient ? (
                      <>
                        <p className="font-bold">{selected.recipient.fullName}</p>
                        <p className="text-[11px] font-mono">{selected.recipient.phone}</p>
                        <p className="text-[11px] text-stone dark:text-sand-soft">
                          {selected.recipient.city} — {selected.recipient.address}
                        </p>
                      </>
                    ) : (
                      <p className="text-stone dark:text-sand-soft">Identique au demandeur</p>
                    )}
                  </div>
                </div>

                {/* Side-by-side OCR vs Final values with edit highlights */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold flex items-center gap-2">
                    Comparaison OCR brut vs. Valeurs finales
                    {selected.manuallyCorrectedFields.length > 0 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-brass/20 text-brass-deep dark:text-brass-pale">
                        {selected.manuallyCorrectedFields.length} champ(s) corrigé(s)
                      </span>
                    )}
                  </h4>
                  <div className="overflow-x-auto rounded-lg border border-sand-border dark:border-walnut-border">
                    <table className="w-full text-xs text-start min-w-[540px]">
                      <thead className="bg-sand dark:bg-walnut text-[11px] text-stone dark:text-sand-soft">
                        <tr>
                          <th className="px-3 py-2">Champ</th>
                          <th className="px-3 py-2">OCR brut</th>
                          <th className="px-3 py-2">Valeur finale</th>
                          <th className="px-3 py-2">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand dark:divide-walnut-border">
                        {fieldKeys.map((key) => {
                          const raw = selected.ocrExtraction.fields[key]?.rawOcrValue;
                          const cur = selected.reviewedFields[key];
                          const rawStr = raw === null || raw === undefined || raw === '' ? null : String(raw);
                          const curStr = cur === null || cur === undefined || cur === '' ? null : String(cur);
                          const edited = rawStr !== curStr;
                          return (
                            <tr
                              key={key}
                              className={edited ? 'bg-brass/12 dark:bg-brass/15' : ''}
                            >
                              <td className="px-3 py-2 font-semibold">{CARTE_GRISE_FIELD_LABELS_FR[key]}</td>
                              <td className="px-3 py-2 font-mono text-stone dark:text-sand-soft">
                                {rawStr ?? 'MISSING'}
                              </td>
                              <td className={`px-3 py-2 font-mono ${edited ? 'font-bold text-burgundy dark:text-brass-pale' : ''}`}>
                                {curStr ?? '—'}
                              </td>
                              <td className="px-3 py-2 text-[11px] font-bold">
                                {edited ? (
                                  <span className="text-brass-text dark:text-brass-pale">MODIFIÉ</span>
                                ) : curStr === null ? (
                                  <span className="text-burgundy dark:text-alert-soft">MISSING</span>
                                ) : (
                                  <span className="text-olive dark:text-olive-light">OCR</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Region consistency check summary */}
                <div className="p-3 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut flex items-start gap-2 text-xs">
                  {selected.regionCheck.status === 'mismatch' ? (
                    <AlertTriangle className="h-4 w-4 text-burgundy shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-olive shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-bold">Contrôle région : {selected.regionCheck.status.toUpperCase()}</p>
                    <p className="text-stone dark:text-sand-soft">{selected.regionCheck.messageFr}</p>
                  </div>
                </div>

                {/* Operator status transition controls */}
                {canMutate && VALID_CARTE_GRISE_TRANSITIONS[selected.status].length > 0 && (
                  <div className="p-4 rounded-xl bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border space-y-3">
                    <p className="text-xs font-bold">Décision opérateur &amp; transition</p>
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Note ou motif de rejet (obligatoire pour REJECTED, min 4 car.)"
                      className="w-full h-9 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
                    />
                    <div className="flex flex-wrap gap-2">
                      {VALID_CARTE_GRISE_TRANSITIONS[selected.status].map((next) => {
                        const isReject = next === 'REJECTED';
                        const isVerify = next === 'VERIFIED';
                        return (
                          <button
                            key={next}
                            type="button"
                            disabled={busy}
                            onClick={() => void handleTransition(selected, next)}
                            className={`min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                              isVerify
                                ? 'bg-olive text-white hover:bg-olive-dark'
                                : isReject
                                  ? 'bg-burgundy text-white hover:bg-burgundy-dark'
                                  : 'bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy'
                            }`}
                          >
                            {isVerify && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {isReject && <XCircle className="h-3.5 w-3.5" />}
                            → {next}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Immutable Audit Log */}
                <div className="space-y-2 pt-2 border-t border-sand dark:border-walnut-border">
                  <h4 className="text-xs font-bold flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5 text-brass-text" />
                    Journal d’audit immuable ({selected.auditTrail.length})
                  </h4>
                  <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {selected.auditTrail.map((a) => (
                      <div
                        key={a.id}
                        className="p-2.5 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                      >
                        <div>
                          <span className="font-bold">{a.action}</span> ·{' '}
                          <span className="text-brass-text dark:text-brass-pale">{a.actor} ({a.role})</span>
                          <p className="text-stone dark:text-sand-soft">{a.diffSummary}</p>
                        </div>
                        <span className="font-mono text-[11px] text-stone dark:text-sand-soft shrink-0">
                          {new Date(a.timestamp).toLocaleString('fr-FR')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
