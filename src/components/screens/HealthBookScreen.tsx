import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Edit2,
  Pill,
  Plus,
  Repeat,
  ShieldCheck,
  Stethoscope,
  Syringe,
  Trash2,
} from 'lucide-react';
import { usePetStore } from '../../store/usePetStore';
import {
  ALL_CARE_CATEGORIES,
  type CategorieSoin,
  type SoinMedical,
} from '../../types/models';
import {
  computeEffectiveStatus,
  computeVaccineStatus,
  diffDays,
  formatDateFR,
  formatDateISO,
  getDewormingRecommendation,
} from '../../utils/businessRules';

interface HealthBookScreenProps {
  onAddSoin: () => void;
  onEditSoin: (soin: SoinMedical) => void;
  onCompleteSoin: (soin: SoinMedical) => void;
}

type StatusFilter = 'UPCOMING' | 'DONE' | 'ALL';

const CATEGORY_COLORS: Record<CategorieSoin, string> = {
  Vaccin: 'bg-emerald-50 text-[#1B6B5C] ring-emerald-200',
  Vermifuge: 'bg-amber-50 text-amber-800 ring-amber-200',
  Antiparasitaire: 'bg-orange-50 text-orange-800 ring-orange-200',
  Consultation: 'bg-sky-50 text-sky-800 ring-sky-200',
  Chirurgie: 'bg-purple-50 text-purple-800 ring-purple-200',
  Autre: 'bg-stone-100 text-stone-700 ring-stone-200',
};

export const HealthBookScreen: React.FC<HealthBookScreenProps> = ({
  onAddSoin,
  onEditSoin,
  onCompleteSoin,
}) => {
  const { selectedAnimal, animalSoins, deleteSoin } = usePetStore();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('UPCOMING');
  const [categoryFilter, setCategoryFilter] = useState<CategorieSoin | 'ALL'>('ALL');

  const todayStr = formatDateISO(new Date());
  const vaccineStatus = computeVaccineStatus(animalSoins, selectedAnimal);
  const deworming = getDewormingRecommendation(selectedAnimal);

  const enrichedSoins = useMemo(() => {
    return animalSoins.map((s) => ({
      ...s,
      effectiveStatus: computeEffectiveStatus(s),
      daysUntil: diffDays(todayStr, s.date_prevue),
    }));
  }, [animalSoins, todayStr]);

  const upcomingCount = enrichedSoins.filter((s) => s.effectiveStatus !== 'FAIT').length;
  const overdueCount = enrichedSoins.filter((s) => s.effectiveStatus === 'EN_RETARD').length;
  const doneCount = enrichedSoins.filter((s) => s.effectiveStatus === 'FAIT').length;

  const filteredSoins = useMemo(() => {
    return enrichedSoins
      .filter((s) => {
        if (statusFilter === 'UPCOMING' && s.effectiveStatus === 'FAIT') return false;
        if (statusFilter === 'DONE' && s.effectiveStatus !== 'FAIT') return false;
        if (categoryFilter !== 'ALL' && s.categorie !== categoryFilter) return false;
        return true;
      })
      .sort((a, b) =>
        statusFilter === 'DONE'
          ? (b.date_realisee || b.date_prevue).localeCompare(a.date_realisee || a.date_prevue)
          : a.date_prevue.localeCompare(b.date_prevue)
      );
  }, [enrichedSoins, statusFilter, categoryFilter]);

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Carnet de Santé & Soins
          </h1>
          <p className="text-sm text-stone-500">
            Vaccins, vermifuges, antiparasitaires et consultations de {selectedAnimal.nom}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddSoin}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1B6B5C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145347]"
        >
          <Plus className="h-4 w-4" />
          Ajouter un soin
        </button>
      </div>

      {/* Synthèse Vaccinale & Vermifuge */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Statut vaccinal global
              </p>
              <div className="mt-2 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#1B6B5C]" />
                <span className="text-lg font-extrabold text-stone-900">
                  {vaccineStatus.label}
                </span>
              </div>
              <p className="mt-1 text-xs text-stone-500">{vaccineStatus.detail}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-[#1B6B5C]">
              <Syringe className="h-5 w-5" />
            </div>
          </div>
          {vaccineStatus.valences.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {vaccineStatus.valences.map((v) => (
                <span
                  key={v}
                  className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#1B6B5C]"
                >
                  {v}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Règle vermifuge intelligente
              </p>
              <p className="mt-2 text-lg font-extrabold text-stone-900">
                {deworming.frequency}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {deworming.subtitle} — proposition automatique de la prochaine échéance dès
                validation.
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-2.5 text-[#D97742]">
              <Repeat className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Filtres Statut & Catégories */}
      <div className="space-y-3">
        <div className="inline-flex rounded-2xl bg-stone-200/60 p-1">
          <button
            type="button"
            onClick={() => setStatusFilter('UPCOMING')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              statusFilter === 'UPCOMING'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            À venir ({upcomingCount})
            {overdueCount > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">
                {overdueCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('DONE')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              statusFilter === 'DONE'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Historique / Fait ({doneCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              statusFilter === 'ALL'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Tout ({enrichedSoins.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              categoryFilter === 'ALL'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
            }`}
          >
            Toutes catégories
          </button>
          {ALL_CARE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? 'bg-[#1B6B5C] text-white'
                  : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Liste des soins */}
      <div className="space-y-3">
        {filteredSoins.map((soin) => {
          const isOverdue = soin.effectiveStatus === 'EN_RETARD';
          const isDone = soin.effectiveStatus === 'FAIT';

          return (
            <article
              key={soin.id}
              className={`rounded-2xl border bg-white p-4 shadow-xs transition ${
                isOverdue
                  ? 'border-rose-300 bg-rose-50/20'
                  : 'border-stone-200/80 hover:border-stone-300'
              }`}
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${
                        CATEGORY_COLORS[soin.categorie]
                      }`}
                    >
                      {soin.categorie}
                    </span>

                    {isDone ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Fait le {formatDateFR(soin.date_realisee || soin.date_prevue)}
                      </span>
                    ) : isOverdue ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                        <AlertTriangle className="h-3 w-3" />
                        En retard ({Math.abs(soin.daysUntil)} j)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                        <CalendarClock className="h-3 w-3" />
                        {soin.daysUntil === 0
                          ? "Prévu aujourd'hui"
                          : `Dans ${soin.daysUntil} j (${formatDateFR(soin.date_prevue)})`}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-stone-900">{soin.titre}</h3>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
                    {soin.produit_utilise && (
                      <span className="inline-flex items-center gap-1 font-medium text-stone-700">
                        <Pill className="h-3.5 w-3.5 text-[#D97742]" />
                        {soin.produit_utilise}
                      </span>
                    )}
                    {soin.praticien && (
                      <span className="inline-flex items-center gap-1">
                        <Stethoscope className="h-3.5 w-3.5 text-stone-400" />
                        {soin.praticien}
                      </span>
                    )}
                    {soin.recurrence_jours && (
                      <span className="inline-flex items-center gap-1">
                        <Repeat className="h-3.5 w-3.5 text-stone-400" />
                        Tous les {soin.recurrence_jours} j
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!isDone && (
                    <button
                      type="button"
                      onClick={() => onCompleteSoin(soin)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B6B5C] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#145347]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Marquer comme fait
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditSoin(soin)}
                    className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                    title="Modifier"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Supprimer ce soin du carnet ?')) {
                        deleteSoin(soin.id);
                      }
                    }}
                    className="rounded-lg p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {soin.notes_medicales && (
                <p className="mt-3 rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs leading-relaxed text-stone-700">
                  {soin.notes_medicales}
                </p>
              )}
            </article>
          );
        })}

        {filteredSoins.length === 0 && (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-8 text-center text-sm text-stone-500">
            Aucun soin dans cette vue.
          </div>
        )}
      </div>
    </div>
  );
};
