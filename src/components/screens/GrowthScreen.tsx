import React, { useMemo, useState } from 'react';
import {
  Edit2,
  Plus,
  Scale,
  Tag,
  Trash2,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePetStore } from '../../store/usePetStore';
import {
  calculateAge,
  calculateWeightMetrics,
  formatDateFR,
  formatDeltaGrams,
  formatWeight,
  getStandardCatWeightAtAge,
} from '../../utils/businessRules';
import { ALL_BEHAVIOR_TAGS, type PeseeObservation, type TagComportement } from '../../types/models';

interface GrowthScreenProps {
  onAddPesee: () => void;
  onEditPesee: (pesee: PeseeObservation) => void;
}

export const GrowthScreen: React.FC<GrowthScreenProps> = ({ onAddPesee, onEditPesee }) => {
  const { selectedAnimal, animalPesees, deletePesee } = usePetStore();
  const [selectedTag, setSelectedTag] = useState<TagComportement | 'ALL'>('ALL');
  const [showTargetLine, setShowTargetLine] = useState(false);
  const [showNormalCurve, setShowNormalCurve] = useState(true);

  const isCat = selectedAnimal.espece === 'Chat';
  const currentAge = useMemo(
    () => calculateAge(selectedAnimal.dateNaissance),
    [selectedAnimal.dateNaissance]
  );
  const currentStandard = useMemo(
    () => (isCat ? getStandardCatWeightAtAge(currentAge.totalDays, selectedAnimal.sexe) : null),
    [isCat, currentAge.totalDays, selectedAnimal.sexe]
  );

  const metrics = useMemo(
    () => calculateWeightMetrics(animalPesees, selectedAnimal),
    [animalPesees, selectedAnimal]
  );

  const chartData = metrics.enrichedPesees.map((p) => {
    const std = isCat
      ? getStandardCatWeightAtAge(p.ageAtDate.totalDays, selectedAnimal.sexe)
      : null;
    return {
      date: formatDateFR(p.date),
      ageLabel: p.ageAtDate.shortLabel,
      ageFull: p.ageAtDate.label,
      poids: p.poids_grammes,
      delta: formatDeltaGrams(p.deltaFromPrevious),
      normaleIdeale: std?.idealG ?? null,
      normaleMin: std?.minG ?? null,
      normaleMax: std?.maxG ?? null,
      normaleZone: std ? [std.minG, std.maxG] : null,
    };
  });

  const filteredHistory = useMemo(() => {
    const reversed = [...metrics.enrichedPesees].reverse();
    if (selectedTag === 'ALL') return reversed;
    return reversed.filter((p) => p.tags_comportement.includes(selectedTag));
  }, [metrics.enrichedPesees, selectedTag]);

  return (
    <div className="space-y-6 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Croissance & Journal
          </h1>
          <p className="text-sm text-stone-500">
            Suivi pondéral, alimentation et observations quotidiennes de {selectedAnimal.nom}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddPesee}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1B6B5C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145347]"
        >
          <Plus className="h-4 w-4" />
          Ajouter une pesée
        </button>
      </div>

      {/* Synthèse pondérale */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            1re pesée
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-stone-900">
            {formatWeight(metrics.firstWeightG)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Dernier poids
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-[#1B6B5C]">
            {formatWeight(metrics.latestWeightG)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Gain total
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-700">
            {formatDeltaGrams(metrics.totalGainFromFirstG)}
          </p>
        </div>
        {currentStandard && (
          <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              {currentStandard.label} ({currentAge.shortLabel})
            </p>
            <p className="mt-1.5 text-lg font-extrabold text-indigo-950">
              {formatWeight(currentStandard.minG)} – {formatWeight(currentStandard.maxG)}
            </p>
            <p className="text-[11px] text-indigo-600/90">
              Moyenne : ~{formatWeight(currentStandard.idealG)}
            </p>
          </div>
        )}
        <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Objectif adulte
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-stone-900">
            {metrics.targetProgressPercent}%
          </p>
          <p className="text-[11px] text-stone-400">
            {formatWeight(metrics.targetMinG)} – {formatWeight(metrics.targetMaxG)}
          </p>
        </div>
      </div>

      {/* Graphique interactif */}
      <section className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-stone-900">
              <TrendingUp className="h-4 w-4 text-[#1B6B5C]" />
              Courbe de poids selon l’âge
            </h2>
            <p className="text-xs text-stone-500">
              Survolez un point pour consulter l’âge exact, la variation et la norme
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isCat && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-50/80 px-3 py-1.5 text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200 transition hover:bg-indigo-100/70">
                <input
                  type="checkbox"
                  checked={showNormalCurve}
                  onChange={(e) => setShowNormalCurve(e.target.checked)}
                  className="h-3.5 w-3.5 accent-indigo-600"
                />
                Courbe normale ({selectedAnimal.sexe === 'Mâle' ? 'chat mâle' : 'chat femelle'})
              </label>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-600 ring-1 ring-stone-200 transition hover:bg-stone-100">
              <input
                type="checkbox"
                checked={showTargetLine}
                onChange={(e) => setShowTargetLine(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1B6B5C]"
              />
              Cible adulte ({formatWeight(metrics.targetMidG)})
            </label>
          </div>
        </div>

        {chartData.length > 0 ? (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 12, right: 16, left: -10, bottom: 4 }}>
                  <defs>
                    <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B6B5C" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1B6B5C" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0eeeb" vertical={false} />
                  <XAxis
                    dataKey="ageLabel"
                    tick={{ fontSize: 12, fill: '#78716c' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#78716c' }}
                    axisLine={false}
                    tickLine={false}
                    domain={showTargetLine ? [0, metrics.targetMaxG + 300] : ['auto', 'auto']}
                    unit=" g"
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload;
                      return (
                        <div className="rounded-2xl border border-stone-200 bg-white p-3 shadow-lg">
                          <p className="text-xs font-bold text-stone-900">
                            {item.date} • {item.ageFull}
                          </p>
                          <p className="mt-1 text-base font-extrabold text-[#1B6B5C]">
                            {item.poids.toLocaleString('fr-FR')} g
                          </p>
                          <p className="text-xs font-medium text-stone-500">
                            Évolution : {item.delta}
                          </p>
                          {isCat && showNormalCurve && item.normaleIdeale && (
                            <div className="mt-2 border-t border-stone-100 pt-1.5 text-xs text-indigo-700">
                              <p className="font-semibold">
                                Norme {selectedAnimal.sexe === 'Mâle' ? 'mâle' : 'femelle'} :{' '}
                                {item.normaleMin.toLocaleString('fr-FR')} –{' '}
                                {item.normaleMax.toLocaleString('fr-FR')} g
                              </p>
                              <p className="text-[11px] text-indigo-500">
                                Moyenne attendue : {item.normaleIdeale.toLocaleString('fr-FR')} g
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  {showTargetLine && (
                    <ReferenceLine
                      y={metrics.targetMidG}
                      stroke="#D97742"
                      strokeDasharray="6 4"
                      label={{
                        value: `Cible adulte (~${formatWeight(metrics.targetMidG)})`,
                        position: 'insideTopRight',
                        fill: '#D97742',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  )}
                  {isCat && showNormalCurve && (
                    <>
                      <Area
                        type="monotone"
                        dataKey="normaleZone"
                        stroke="none"
                        fill="#6366F1"
                        fillOpacity={0.13}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="normaleIdeale"
                        stroke="#6366F1"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={false}
                        activeDot={{ r: 4, fill: '#6366F1' }}
                      />
                    </>
                  )}
                  <Area
                    type="monotone"
                    dataKey="poids"
                    stroke="#1B6B5C"
                    strokeWidth={3}
                    fill="url(#growthFill)"
                    dot={{ r: 4, fill: '#1B6B5C', stroke: '#fff', strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: '#D97742', stroke: '#fff', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            {isCat && showNormalCurve && (
              <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] font-medium text-stone-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1B6B5C]" />
                  Poids de {selectedAnimal.nom}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-indigo-500" />
                  Courbe normale moyenne ({selectedAnimal.sexe === 'Mâle' ? 'chat mâle' : 'chat femelle'})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-4 rounded-xs bg-indigo-500/20" />
                  Zone de poids normal (min – max)
                </span>
              </div>
            )}
          </>
        ) : (
          <div className="flex h-52 items-center justify-center rounded-2xl bg-stone-50 text-sm text-stone-400">
            Enregistrez une première pesée pour afficher la courbe.
          </div>
        )}
      </section>

      {/* Filtres par tag comportemental */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-stone-900">
            Historique chronologique ({filteredHistory.length})
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedTag('ALL')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                selectedTag === 'ALL'
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
              }`}
            >
              Tout
            </button>
            {ALL_BEHAVIOR_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  selectedTag === tag
                    ? 'bg-[#1B6B5C] text-white'
                    : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>

        {/* Liste des pesées */}
        <div className="space-y-3">
          {filteredHistory.map((entry) => (
            <article
              key={entry.id}
              className="group rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs transition hover:border-stone-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-emerald-50 text-[#1B6B5C]">
                    <Scale className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-stone-900">
                        {entry.poids_grammes.toLocaleString('fr-FR')} g
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          entry.deltaFromPrevious === null
                            ? 'bg-stone-100 text-stone-600'
                            : entry.deltaFromPrevious >= 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {formatDeltaGrams(entry.deltaFromPrevious)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500">
                      <strong className="text-stone-700">{formatDateFR(entry.date)}</strong> • Âge :{' '}
                      {entry.ageAtDate.label}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-100 sm:opacity-70 sm:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => onEditPesee(entry)}
                    className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                    title="Modifier"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Supprimer cette entrée de pesée ?')) {
                        deletePesee(entry.id);
                      }
                    }}
                    className="rounded-lg p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {(entry.alimentation || entry.notes || entry.tags_comportement.length > 0) && (
                <div className="mt-3 space-y-2 border-t border-stone-100 pt-3">
                  {entry.alimentation && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-stone-600">
                      <Utensils className="h-3.5 w-3.5 text-[#D97742]" />
                      {entry.alimentation}
                    </p>
                  )}
                  {entry.notes && (
                    <p className="text-sm leading-relaxed text-stone-700">{entry.notes}</p>
                  )}
                  {entry.tags_comportement.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Tag className="h-3 w-3 text-stone-400" />
                      {entry.tags_comportement.map((tag) => (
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
              )}
            </article>
          ))}

          {filteredHistory.length === 0 && (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-8 text-center text-sm text-stone-500">
              Aucune entrée ne correspond à ce filtre.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
