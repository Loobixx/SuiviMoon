import type { Animal, PeseeObservation, Sexe, SoinMedical, StatutSoin } from '../types/models';

export interface AgeInfo {
  totalDays: number;
  weeks: number;
  remainingDays: number;
  months: number;
  years: number;
  remainingMonths: number;
  isYoung: boolean; // < 6 mois
  label: string;
  shortLabel: string;
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateFR(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateShortFR(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
}

export function addDaysISO(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatDateISO(d);
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const a = parseLocalDate(fromDateStr);
  const b = parseLocalDate(toDateStr);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

/**
 * Règle métier 1 : Calcul dynamique de l'âge
 * < 6 mois : semaines et jours / mois (ex. "17 sem (4 mois)" ou "6 sem (42 j)")
 * >= 6 mois : mois et années
 */
export function calculateAge(birthDateStr: string, referenceDate: Date = new Date()): AgeInfo {
  const birth = parseLocalDate(birthDateStr);
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const totalDays = Math.max(0, Math.floor((ref.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24)));
  const weeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;

  let months = (ref.getFullYear() - birth.getFullYear()) * 12 + (ref.getMonth() - birth.getMonth());
  if (ref.getDate() < birth.getDate()) {
    months = Math.max(0, months - 1);
  }
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  const isYoung = months < 6;

  let label: string;
  let shortLabel: string;

  if (isYoung) {
    if (months >= 2) {
      label = `${weeks} sem (${months} mois)`;
    } else {
      label = `${weeks} sem (${totalDays} j)`;
    }
    shortLabel = `${weeks} sem`;
  } else if (years < 1) {
    label = `${months} mois`;
    shortLabel = `${months} m`;
  } else if (remainingMonths === 0) {
    label = `${years} ${years > 1 ? 'ans' : 'an'}`;
    shortLabel = label;
  } else {
    label = `${years} ${years > 1 ? 'ans' : 'an'} ${remainingMonths} mois`;
    shortLabel = `${years}a ${remainingMonths}m`;
  }

  return {
    totalDays,
    weeks,
    remainingDays,
    months,
    years,
    remainingMonths,
    isYoung,
    label,
    shortLabel,
  };
}

export interface EnrichedPesee extends PeseeObservation {
  ageAtDate: AgeInfo;
  deltaFromPrevious: number | null;
}

export interface WeightMetrics {
  enrichedPesees: EnrichedPesee[];
  latestWeightG: number | null;
  latestDate: string | null;
  deltaFromLastG: number | null;
  totalGainFromFirstG: number | null;
  firstWeightG: number | null;
  targetMinG: number;
  targetMaxG: number;
  targetMidG: number;
  targetProgressPercent: number;
}

/**
 * Règle métier 2 : Calcul des variations de poids
 */
export function calculateWeightMetrics(
  pesees: PeseeObservation[],
  animal: Animal
): WeightMetrics {
  const sorted = [...pesees]
    .filter((p) => p.animal_id === animal.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  const enrichedPesees: EnrichedPesee[] = sorted.map((p, index) => {
    const prev = index > 0 ? sorted[index - 1] : null;
    return {
      ...p,
      ageAtDate: calculateAge(animal.dateNaissance, parseLocalDate(p.date)),
      deltaFromPrevious: prev ? p.poids_grammes - prev.poids_grammes : null,
    };
  });

  const first = enrichedPesees[0] ?? null;
  const latest = enrichedPesees[enrichedPesees.length - 1] ?? null;
  const targetMinG = animal.poidsAdulteCibleMinG || 4000;
  const targetMaxG = animal.poidsAdulteCibleMaxG || 4500;
  const targetMidG = Math.round((targetMinG + targetMaxG) / 2);

  const targetProgressPercent = latest
    ? Math.min(100, Math.round((latest.poids_grammes / targetMidG) * 100))
    : 0;

  return {
    enrichedPesees,
    latestWeightG: latest ? latest.poids_grammes : null,
    latestDate: latest ? latest.date : null,
    deltaFromLastG: latest ? latest.deltaFromPrevious : null,
    totalGainFromFirstG:
      first && latest && enrichedPesees.length > 1
        ? latest.poids_grammes - first.poids_grammes
        : null,
    firstWeightG: first ? first.poids_grammes : null,
    targetMinG,
    targetMaxG,
    targetMidG,
    targetProgressPercent,
  };
}

export function formatWeight(grams: number | null): string {
  if (grams === null || Number.isNaN(grams)) return '—';
  if (grams >= 1000) {
    return `${(grams / 1000).toLocaleString('fr-FR', {
      minimumFractionDigits: grams % 1000 === 0 ? 1 : 2,
      maximumFractionDigits: 2,
    })} kg`;
  }
  return `${Math.round(grams).toLocaleString('fr-FR')} g`;
}

export function formatDeltaGrams(delta: number | null): string {
  if (delta === null) return 'Base départ';
  const sign = delta > 0 ? '+' : '';
  return `${sign}${Math.round(delta).toLocaleString('fr-FR')} g`;
}

/**
 * Règle métier 3a : Passage automatique au statut EN_RETARD
 */
export function computeEffectiveStatus(soin: SoinMedical, today: Date = new Date()): StatutSoin {
  if (soin.statut === 'FAIT') return 'FAIT';
  const todayStr = formatDateISO(today);
  if (soin.date_prevue < todayStr) {
    return 'EN_RETARD';
  }
  return 'A_FAIRE';
}

/**
 * Règle métier 3b : Proposition de la prochaine échéance pour un soin récurrent
 * Vermifuge : 1 fois / mois (< 6 mois) puis tous les 3 mois (adulte)
 */
export function getRecommendedRecurrenceDays(
  soin: Pick<SoinMedical, 'categorie' | 'recurrence_jours' | 'titre'>,
  animal: Animal,
  referenceDate: Date = new Date()
): number | null {
  const age = calculateAge(animal.dateNaissance, referenceDate);

  if (soin.categorie === 'Vermifuge') {
    return age.isYoung ? 30 : 90;
  }
  if (soin.recurrence_jours && soin.recurrence_jours > 0) {
    return soin.recurrence_jours;
  }
  if (soin.categorie === 'Antiparasitaire') {
    return 30;
  }
  if (soin.categorie === 'Vaccin') {
    if (soin.titre.toLowerCase().includes('primo')) {
      return 365; // Rappel annuel après primo-vaccin 2
    }
    return 365;
  }
  return null;
}

export function buildNextRecurringCare(
  completedSoin: SoinMedical,
  animal: Animal,
  completedDate: string
): Omit<SoinMedical, 'id'> | null {
  const days = getRecommendedRecurrenceDays(completedSoin, animal, parseLocalDate(completedDate));
  if (!days) return null;

  const nextDate = addDaysISO(completedDate, days);
  let nextTitle = completedSoin.titre;

  if (completedSoin.categorie === 'Vaccin' && completedSoin.titre.toLowerCase().includes('primo')) {
    nextTitle = 'Rappel vaccinal annuel';
  } else if (completedSoin.categorie === 'Vermifuge') {
    const nextAge = calculateAge(animal.dateNaissance, parseLocalDate(nextDate));
    nextTitle = nextAge.isYoung ? 'Vermifuge mensuel (chaton)' : 'Vermifuge trimestriel';
  } else if (completedSoin.categorie === 'Antiparasitaire') {
    nextTitle = 'Antiparasitaire mensuel';
  }

  return {
    animal_id: animal.id,
    categorie: completedSoin.categorie,
    titre: nextTitle,
    date_prevue: nextDate,
    date_realisee: null,
    statut: 'A_FAIRE',
    produit_utilise: completedSoin.produit_utilise || null,
    praticien: completedSoin.praticien || null,
    notes_medicales: `Planifié automatiquement (+${days} j après ${formatDateFR(completedDate)})`,
    recurrence_jours: days,
  };
}

export interface UpcomingCareInfo {
  soin: SoinMedical;
  effectiveStatus: StatutSoin;
  daysUntil: number; // négatif si en retard
}

export function getNextUpcomingCare(
  soins: SoinMedical[],
  animalId: string,
  today: Date = new Date()
): UpcomingCareInfo | null {
  const todayStr = formatDateISO(today);
  const pending = soins
    .filter((s) => s.animal_id === animalId && s.statut !== 'FAIT')
    .sort((a, b) => a.date_prevue.localeCompare(b.date_prevue));

  if (pending.length === 0) return null;
  const next = pending[0];
  return {
    soin: next,
    effectiveStatus: computeEffectiveStatus(next, today),
    daysUntil: diffDays(todayStr, next.date_prevue),
  };
}

export interface VaccineStatusInfo {
  status: 'A_JOUR' | 'RAPPEL_PROCHE' | 'EN_RETARD' | 'NON_RENSEIGNE';
  label: string;
  detail: string;
  valences: string[];
  nextDueDate?: string;
}

/**
 * Règle métier 4 : Statut vaccinal global
 */
export function computeVaccineStatus(
  soins: SoinMedical[],
  animal: Animal,
  today: Date = new Date()
): VaccineStatusInfo {
  const todayStr = formatDateISO(today);
  const vaccines = soins.filter((s) => s.animal_id === animal.id && s.categorie === 'Vaccin');
  const valences = animal.valencesVaccinales || [];

  if (vaccines.length === 0) {
    return {
      status: 'NON_RENSEIGNE',
      label: 'Non renseigné',
      detail: 'Aucun vaccin enregistré',
      valences,
    };
  }

  const pendingVaccines = vaccines
    .filter((v) => v.statut !== 'FAIT')
    .sort((a, b) => a.date_prevue.localeCompare(b.date_prevue));

  if (pendingVaccines.length > 0) {
    const next = pendingVaccines[0];
    const days = diffDays(todayStr, next.date_prevue);
    if (days < 0) {
      return {
        status: 'EN_RETARD',
        label: 'En retard',
        detail: `${next.titre} (${Math.abs(days)} j de retard)`,
        valences,
        nextDueDate: next.date_prevue,
      };
    }
    if (days <= 30) {
      return {
        status: 'RAPPEL_PROCHE',
        label: 'Rappel proche',
        detail: `${next.titre} dans ${days} j`,
        valences,
        nextDueDate: next.date_prevue,
      };
    }
    return {
      status: 'A_JOUR',
      label: 'Protégé / À jour',
      detail: `Prochain rappel le ${formatDateFR(next.date_prevue)}`,
      valences,
      nextDueDate: next.date_prevue,
    };
  }

  const doneVaccines = vaccines
    .filter((v) => v.statut === 'FAIT')
    .sort((a, b) => (b.date_realisee || b.date_prevue).localeCompare(a.date_realisee || a.date_prevue));

  const latestDone = doneVaccines[0];
  return {
    status: 'A_JOUR',
    label: 'Protégé / À jour',
    detail: `Dernier : ${latestDone.titre} (${formatDateFR(latestDone.date_realisee || latestDone.date_prevue)})`,
    valences,
  };
}

export function getDewormingRecommendation(animal: Animal, today: Date = new Date()) {
  const age = calculateAge(animal.dateNaissance, today);
  if (age.isYoung) {
    return {
      frequency: '1 fois / mois',
      subtitle: `Jusqu'aux 6 mois (${animal.espece === 'Chat' ? 'chaton' : 'jeune'})`,
      intervalDays: 30,
    };
  }
  return {
    frequency: 'Tous les 3 mois',
    subtitle: 'Rythme adulte recommandé',
    intervalDays: 90,
  };
}

export interface StandardWeightRange {
  minG: number;
  idealG: number;
  maxG: number;
  range: [number, number];
  label: string;
}

/**
 * Courbe de croissance vétérinaire de référence pour un chat européen femelle (en grammes)
 * Points clés par âge en jours (de la naissance à l'âge adulte 12 mois+).
 */
const FEMALE_CAT_GROWTH_CURVE: { days: number; minG: number; idealG: number; maxG: number }[] = [
  { days: 0, minG: 85, idealG: 100, maxG: 120 },
  { days: 14, minG: 200, idealG: 250, maxG: 300 },
  { days: 28, minG: 350, idealG: 430, maxG: 520 },
  { days: 42, minG: 500, idealG: 600, maxG: 720 },
  { days: 56, minG: 680, idealG: 820, maxG: 980 },
  { days: 70, minG: 880, idealG: 1050, maxG: 1250 },
  { days: 84, minG: 1080, idealG: 1300, maxG: 1550 },
  { days: 112, minG: 1450, idealG: 1750, maxG: 2100 },
  { days: 140, minG: 1800, idealG: 2150, maxG: 2550 },
  { days: 168, minG: 2100, idealG: 2500, maxG: 2950 },
  { days: 224, minG: 2650, idealG: 3100, maxG: 3600 },
  { days: 280, minG: 3050, idealG: 3550, maxG: 4100 },
  { days: 365, minG: 3300, idealG: 3900, maxG: 4500 },
];

export function getStandardCatWeightAtAge(
  ageDays: number,
  sexe: Sexe = 'Femelle'
): StandardWeightRange {
  const clampedDays = Math.max(0, ageDays);
  const factor = sexe === 'Mâle' ? 1.12 : 1;
  const label = sexe === 'Mâle' ? 'Norme chat mâle' : 'Norme chat femelle';

  const last = FEMALE_CAT_GROWTH_CURVE[FEMALE_CAT_GROWTH_CURVE.length - 1];
  if (clampedDays >= last.days) {
    const minG = Math.round(last.minG * factor);
    const idealG = Math.round(last.idealG * factor);
    const maxG = Math.round(last.maxG * factor);
    return { minG, idealG, maxG, range: [minG, maxG], label };
  }

  let lower = FEMALE_CAT_GROWTH_CURVE[0];
  let upper = last;
  for (let i = 0; i < FEMALE_CAT_GROWTH_CURVE.length - 1; i++) {
    const a = FEMALE_CAT_GROWTH_CURVE[i];
    const b = FEMALE_CAT_GROWTH_CURVE[i + 1];
    if (clampedDays >= a.days && clampedDays <= b.days) {
      lower = a;
      upper = b;
      break;
    }
  }

  const ratio =
    upper.days === lower.days ? 0 : (clampedDays - lower.days) / (upper.days - lower.days);
  const lerp = (a: number, b: number) => Math.round((a + (b - a) * ratio) * factor);

  const minG = lerp(lower.minG, upper.minG);
  const idealG = lerp(lower.idealG, upper.idealG);
  const maxG = lerp(lower.maxG, upper.maxG);

  return { minG, idealG, maxG, range: [minG, maxG], label };
}

