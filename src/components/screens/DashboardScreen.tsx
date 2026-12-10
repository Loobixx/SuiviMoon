import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  HeartPulse,
  Scale,
  ShieldCheck,
  Sparkles,
  Syringe,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePetStore } from '../../store/usePetStore';
import {
  calculateAge,
  calculateWeightMetrics,
  computeVaccineStatus,
  formatDateFR,
  formatDateShortFR,
  formatDeltaGrams,
  formatWeight,
  getDewormingRecommendation,
  getNextUpcomingCare,
  getStandardCatWeightAtAge,
} from '../../utils/businessRules';
import type { SoinMedical } from '../../types/models';

export type NavTab = 'dashboard' | 'growth' | 'health' | 'identity';

interface DashboardScreenProps {
  onNavigate: (tab: NavTab) => void;
  onCompleteSoin: (soin: SoinMedical) => void;
  onQuickAction: (action: 'pesee' | 'soin' | 'note') => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onNavigate,
  onCompleteSoin,
  onQuickAction,
}) => {
  const { selectedAnimal, animalPesees, animalSoins } = usePetStore();

  const age = calculateAge(selectedAnimal.dateNaissance);
  const weight = calculateWeightMetrics(animalPesees, selectedAnimal);
  const nextCare = getNextUpcomingCare(animalSoins, selectedAnimal.id);
  const vaccine = computeVaccineStatus(animalSoins, selectedAnimal);
  const deworming = getDewormingRecommendation(selectedAnimal);
  const standardWeight =
    selectedAnimal.espece === 'Chat'
      ? getStandardCatWeightAtAge(age.totalDays, selectedAnimal.sexe)
      : null;

  const chartData = weight.enrichedPesees.map((p) => ({
    label: formatDateShortFR(p.date),
    age: p.ageAtDate.shortLabel,
    poids: p.poids_grammes,
  }));

  const latestObservation =
    weight.enrichedPesees.length > 0
      ? weight.enrichedPesees[weight.enrichedPesees.length - 1]
      : null;

  const dismissKey = `dismiss_clinical_alert_${selectedAnimal.id}`;
  const [alertDismissed, setAlertDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(dismissKey) === 'true';
    } catch {
      return false;
    }
  });

  const clinicalNoteSoin = animalSoins.find((s) =>
    s.notes_medicales.toLowerCase().includes('cœur')
  );

  const handleDismissAlert = () => {
    setAlertDismissed(true);
    try {
      localStorage.setItem(dismissKey, 'true');
    } catch {
      // ignore
    }
  };

  const vaccineBadgeStyle =
    vaccine.status === 'A_JOUR'
      ? 'bg-emerald-50 text-[#1B6B5C] ring-emerald-200'
      : vaccine.status === 'RAPPEL_PROCHE'
        ? 'bg-amber-50 text-amber-800 ring-amber-200'
        : vaccine.status === 'EN_RETARD'
          ? 'bg-rose-50 text-rose-700 ring-rose-200'
          : 'bg-stone-100 text-stone-600 ring-stone-200';

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1B6B5C] via-[#175D50] to-[#11463C] p-6 text-white shadow-lg shadow-emerald-950/10">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 right-24 h-36 w-36 rounded-full bg-amber-300/15 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-3xl shadow-inner ring-1 ring-white/25 backdrop-blur-xs">
              {selectedAnimal.avatarEmoji || '🐾'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight">{selectedAnimal.nom}</h1>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-50 ring-1 ring-white/20">
                  {selectedAnimal.espece} • {selectedAnimal.sexe}
                </span>
              </div>
              <p className="mt-1 text-sm text-emerald-100/90">
                {selectedAnimal.race}
                {selectedAnimal.dateAdoption
                  ? ` • Arrivée le ${formatDateFR(selectedAnimal.dateAdoption)}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onQuickAction('pesee')}
              className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#1B6B5C] shadow-xs transition hover:bg-emerald-50"
            >
              + Pesée
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('soin')}
              className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25"
            >
              + Soin
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('note')}
              className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25"
            >
              + Note rapide
            </button>
          </div>
        </div>
      </section>

      {/* Grille de 4 KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Âge actuel */}
        <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs transition hover:border-stone-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Âge actuel
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-[#1B6B5C]">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-stone-900">{age.label}</p>
          <p className="mt-1 text-xs text-stone-500">
            Né(e) le <strong className="text-stone-700">{formatDateFR(selectedAnimal.dateNaissance)}</strong>
          </p>
          {age.isYoung && (
            <span className="mt-3 inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              Phase de croissance (&lt; 6 mois)
            </span>
          )}
        </div>

        {/* KPI 2: Dernier poids + progression */}
        <div
          onClick={() => onNavigate('growth')}
          className="cursor-pointer rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs transition hover:border-[#1B6B5C]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Dernier poids
            </span>
            <div className="rounded-xl bg-orange-50 p-2 text-[#D97742]">
              <Scale className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="text-2xl font-extrabold text-stone-900">
              {formatWeight(weight.latestWeightG)}
            </p>
            {weight.deltaFromLastG !== null && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  weight.deltaFromLastG >= 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {formatDeltaGrams(weight.deltaFromLastG)}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Gain total :{' '}
            <strong className="text-stone-700">
              {formatDeltaGrams(weight.totalGainFromFirstG)}
            </strong>
          </p>
          {standardWeight && (
            <p className="mt-1.5 rounded-lg bg-indigo-50/80 px-2 py-1 text-[11px] font-semibold text-indigo-800">
              {standardWeight.label} ({age.shortLabel}) :{' '}
              {formatWeight(standardWeight.minG)} – {formatWeight(standardWeight.maxG)}
            </p>
          )}
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] font-medium text-stone-500">
              <span>Objectif {formatWeight(weight.targetMinG)}–{formatWeight(weight.targetMaxG)}</span>
              <span className="font-bold text-[#1B6B5C]">{weight.targetProgressPercent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1B6B5C] to-emerald-400 transition-all duration-500"
                style={{ width: `${weight.targetProgressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* KPI 3: Prochain soin prévu */}
        <div className="flex flex-col justify-between rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs transition hover:border-stone-300">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Prochain soin
              </span>
              <div
                className={`rounded-xl p-2 ${
                  nextCare?.effectiveStatus === 'EN_RETARD'
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-sky-50 text-sky-700'
                }`}
              >
                {nextCare?.effectiveStatus === 'EN_RETARD' ? (
                  <AlertCircle className="h-4 w-4" />
                ) : (
                  <Calendar className="h-4 w-4" />
                )}
              </div>
            </div>

            {nextCare ? (
              <>
                <p className="mt-3 line-clamp-1 text-base font-extrabold text-stone-900">
                  {nextCare.soin.titre}
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Prévu le <strong className="text-stone-700">{formatDateFR(nextCare.soin.date_prevue)}</strong>
                </p>
              </>
            ) : (
              <>
                <p className="mt-3 text-lg font-extrabold text-emerald-700">Carnet à jour</p>
                <p className="mt-1 text-xs text-stone-500">Aucun soin en attente</p>
              </>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            {nextCare ? (
              <>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                    nextCare.daysUntil < 0
                      ? 'bg-rose-50 text-rose-700'
                      : nextCare.daysUntil <= 5
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-sky-50 text-sky-700'
                  }`}
                >
                  {nextCare.daysUntil < 0
                    ? `En retard (${Math.abs(nextCare.daysUntil)} j)`
                    : nextCare.daysUntil === 0
                      ? "Aujourd'hui"
                      : `Dans ${nextCare.daysUntil} j`}
                </span>
                <button
                  type="button"
                  onClick={() => onCompleteSoin(nextCare.soin)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1B6B5C] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#145347]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Fait
                </button>
              </>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Tout est validé
              </span>
            )}
          </div>
        </div>

        {/* KPI 4: Statut vaccinal & Vermifuge */}
        <div
          onClick={() => onNavigate('health')}
          className="cursor-pointer rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs transition hover:border-[#1B6B5C]/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Vaccins & Vermifuge
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-[#1B6B5C]">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>

          <div className="mt-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${vaccineBadgeStyle}`}
            >
              <Syringe className="h-3.5 w-3.5" />
              {vaccine.label}
            </span>
          </div>

          {vaccine.valences.length > 0 && (
            <p className="mt-2 text-xs font-medium text-stone-600">
              {vaccine.valences.join(' • ')}
            </p>
          )}

          <div className="mt-2.5 border-t border-stone-100 pt-2.5 text-xs text-stone-500">
            Vermifuge : <strong className="text-stone-800">{deworming.frequency}</strong>
            <span className="block text-[11px] text-stone-400">{deworming.subtitle}</span>
          </div>
        </div>
      </section>

      {/* Deuxième rangée : Aperçu courbe + Dernière observation / Suivi clinique */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Mini courbe de croissance */}
        <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-xs lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-stone-900">
                <TrendingUp className="h-4 w-4 text-[#1B6B5C]" />
                Évolution du poids
              </h2>
              <p className="text-xs text-stone-500">
                {weight.enrichedPesees.length} pesées enregistrées
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('growth')}
              className="inline-flex items-center gap-1 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-200"
            >
              Voir le journal
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {chartData.length > 0 ? (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashWeightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B6B5C" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1B6B5C" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#78716c' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#78716c' }}
                    axisLine={false}
                    tickLine={false}
                    unit="g"
                  />
                  <Tooltip
                    formatter={(val) => [`${val} g`, 'Poids']}
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #e7e5e4',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="poids"
                    stroke="#1B6B5C"
                    strokeWidth={2.5}
                    fill="url(#dashWeightGrad)"
                    activeDot={{ r: 5, fill: '#D97742', stroke: '#fff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-44 items-center justify-center rounded-2xl bg-stone-50 text-sm text-stone-400">
              Aucune pesée pour le moment.
            </div>
          )}
        </div>

        {/* Dernière observation & Note vétérinaire importante */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-stone-900">Dernière observation</h2>
              {latestObservation && (
                <span className="text-xs font-medium text-stone-400">
                  {formatDateFR(latestObservation.date)}
                </span>
              )}
            </div>
            {latestObservation ? (
              <div className="mt-3 space-y-2.5">
                <p className="text-sm leading-relaxed text-stone-700">
                  {latestObservation.notes || 'Aucune note particulière saisie.'}
                </p>
                {latestObservation.tags_comportement.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {latestObservation.tags_comportement.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-stone-400">Ajoutez votre première note.</p>
            )}
          </div>

          {/* Alerte / Note clinique marquante (masquable en 1 clic) */}
          {clinicalNoteSoin && !alertDismissed && (
            <div className="rounded-3xl border border-amber-200/80 bg-amber-50/70 p-5">
              <div className="flex items-center justify-between gap-2 text-amber-900">
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-4 w-4 text-[#D97742]" />
                  <h2 className="text-sm font-bold">Point d’attention clinique</h2>
                </div>
                <button
                  type="button"
                  onClick={handleDismissAlert}
                  className="rounded-lg p-1 text-amber-700/70 transition hover:bg-amber-200/60 hover:text-amber-950"
                  title="Retirer ce point d'attention"
                  aria-label="Retirer ce point d'attention"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-amber-950/85">
                {clinicalNoteSoin.notes_medicales}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('identity')}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1B6B5C] hover:underline"
              >
                Contacter {selectedAnimal.veterinaireTraitant.clinique || 'le vétérinaire'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
