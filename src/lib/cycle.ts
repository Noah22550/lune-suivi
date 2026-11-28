import type {
  CyclePhaseId,
  CycleSettings,
  CycleSummary,
  DailyEntry,
  PeriodEpisode,
} from "../types/cycle";

const MONTHS_FR = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

const MONTHS_SHORT_FR = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

const DAYS_FR = [
  "Dimanche",
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
];

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayIso(): string {
  return formatIsoDate(new Date());
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysIso(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  dt.setDate(dt.getDate() + days);
  return formatIsoDate(dt);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split("-").map(Number);
  const [y2, m2, d2] = toIso.split("-").map(Number);
  return Math.round(
    (Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000
  );
}

export function formatFrenchLongDate(iso: string): string {
  const dt = parseIsoDate(iso);
  return `${DAYS_FR[dt.getDay()]} ${dt.getDate()} ${MONTHS_FR[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function formatFrenchShortDate(iso: string): string {
  const dt = parseIsoDate(iso);
  return `${dt.getDate()} ${MONTHS_SHORT_FR[dt.getMonth()]}`;
}

export function formatFrenchMonthYear(year: number, monthIndex: number): string {
  const m = MONTHS_FR[monthIndex] ?? "";
  return `${m.charAt(0).toUpperCase()}${m.slice(1)} ${year}`;
}

export interface CalendarCell {
  iso: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0);
  const lastOfMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = lastOfMonth.getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(year, monthIndex, 1 + (i - startOffset), 12, 0, 0);
    cells.push({
      iso: formatIsoDate(dt),
      dayNumber: dt.getDate(),
      inCurrentMonth: dt.getMonth() === monthIndex,
    });
  }
  return cells;
}

const MIN_PLAUSIBLE_CYCLE = 18;
const MAX_PLAUSIBLE_CYCLE = 60;
const MIN_PLAUSIBLE_PERIOD = 2;
const MAX_PLAUSIBLE_PERIOD = 12;
const MAX_GAP_SAME_EPISODE = 3;
const RECENT_CYCLES_WINDOW = 6;
const PREDICTION_CYCLES_AHEAD = 12;

export function extractPeriodEpisodes(entries: DailyEntry[]): PeriodEpisode[] {
  const periodDates = Array.from(
    new Set(entries.filter((e) => e.is_period).map((e) => e.entry_date))
  ).sort();

  if (periodDates.length === 0) return [];

  const raw: { startDate: string; endDate: string }[] = [];
  let start = periodDates[0];
  let end = periodDates[0];

  for (let i = 1; i < periodDates.length; i++) {
    const next = periodDates[i];
    if (diffDaysIso(end, next) <= MAX_GAP_SAME_EPISODE) {
      end = next;
    } else {
      raw.push({ startDate: start, endDate: end });
      start = next;
      end = next;
    }
  }
  raw.push({ startDate: start, endDate: end });

  return raw.map((ep, idx) => {
    const nextEp = raw[idx + 1];
    return {
      startDate: ep.startDate,
      endDate: ep.endDate,
      durationDays: diffDaysIso(ep.startDate, ep.endDate) + 1,
      cycleLengthToNext: nextEp ? diffDaysIso(ep.startDate, nextEp.startDate) : null,
    };
  });
}

const PHASE_META: Record<CyclePhaseId, { label: string; description: string }> = {
  menstrual: {
    label: "Phase menstruelle",
    description: "Période des règles — repos, douceur et écoute du corps.",
  },
  follicular: {
    label: "Phase folliculaire",
    description: "L'énergie remonte progressivement après les règles.",
  },
  ovulatory: {
    label: "Phase ovulatoire",
    description: "Fenêtre d'ovulation estimée au milieu du cycle.",
  },
  luteal: {
    label: "Phase lutéale",
    description: "Deuxième partie du cycle, jusqu'aux prochaines règles.",
  },
  unknown: {
    label: "En attente de données",
    description: "Ajoutez les premiers jours de règles pour lancer les prédictions.",
  },
};

export function getPhaseForCycleDay(
  cycleDay: number,
  averageCycleLength: number,
  averagePeriodLength: number,
  isConfirmedPeriodDay: boolean
): CyclePhaseId {
  if (isConfirmedPeriodDay) return "menstrual";
  if (cycleDay < 1) return "unknown";
  if (cycleDay <= averagePeriodLength) return "menstrual";

  const ovulationDay = Math.max(averagePeriodLength + 2, averageCycleLength - 14);
  if (cycleDay < ovulationDay - 2) return "follicular";
  if (cycleDay <= ovulationDay + 1) return "ovulatory";
  return "luteal";
}

export function calculateCycleSummary(
  entries: DailyEntry[],
  settings: Pick<CycleSettings, "default_cycle_length" | "default_period_length">,
  todayIso: string = getTodayIso()
): CycleSummary {
  const defaultCycle = Math.min(45, Math.max(18, settings.default_cycle_length || 28));
  const defaultPeriod = Math.min(12, Math.max(2, settings.default_period_length || 5));

  const episodes = extractPeriodEpisodes(entries);
  const confirmedSet = new Set(
    entries.filter((e) => e.is_period).map((e) => e.entry_date)
  );

  if (episodes.length === 0) {
    return {
      hasData: false,
      currentCycleDay: null,
      phase: "unknown",
      phaseLabel: PHASE_META.unknown.label,
      phaseDescription: PHASE_META.unknown.description,
      isCurrentlyOnPeriod: false,
      currentPeriodDay: null,
      averageCycleLength: defaultCycle,
      averagePeriodLength: defaultPeriod,
      computedCycleCount: 0,
      nextPeriodStart: null,
      daysUntilNextPeriod: null,
      estimatedOvulationDay: Math.max(defaultPeriod + 2, defaultCycle - 14),
      episodes: [],
      predictedPeriodDates: new Set<string>(),
    };
  }

  const validIntervals = episodes
    .map((ep) => ep.cycleLengthToNext)
    .filter(
      (len): len is number =>
        len !== null && len >= MIN_PLAUSIBLE_CYCLE && len <= MAX_PLAUSIBLE_CYCLE
    )
    .slice(-RECENT_CYCLES_WINDOW);

  const averageCycleLength =
    validIntervals.length > 0
      ? Math.round(
          validIntervals.reduce((acc, v) => acc + v, 0) / validIntervals.length
        )
      : defaultCycle;

  const completedDurations = episodes
    .filter((ep) => diffDaysIso(ep.endDate, todayIso) >= 2)
    .map((ep) => ep.durationDays)
    .filter((d) => d >= MIN_PLAUSIBLE_PERIOD && d <= MAX_PLAUSIBLE_PERIOD)
    .slice(-RECENT_CYCLES_WINDOW);

  const averagePeriodLength =
    completedDurations.length >= 2
      ? Math.round(
          completedDurations.reduce((acc, v) => acc + v, 0) /
            completedDurations.length
        )
      : defaultPeriod;

  const pastOrCurrent = episodes.filter((ep) => ep.startDate <= todayIso);
  const ref =
    pastOrCurrent.length > 0
      ? pastOrCurrent[pastOrCurrent.length - 1]
      : episodes[episodes.length - 1];

  const currentCycleDay =
    ref.startDate <= todayIso ? diffDaysIso(ref.startDate, todayIso) + 1 : null;

  const isConfirmedToday = confirmedSet.has(todayIso);
  const daysSinceEnd = diffDaysIso(ref.endDate, todayIso);
  const isOngoing =
    isConfirmedToday ||
    (currentCycleDay !== null &&
      currentCycleDay <= averagePeriodLength &&
      daysSinceEnd <= 2 &&
      daysSinceEnd >= 0);

  const phase: CyclePhaseId =
    currentCycleDay !== null
      ? getPhaseForCycleDay(
          currentCycleDay,
          averageCycleLength,
          averagePeriodLength,
          isConfirmedToday
        )
      : "unknown";

  const predicted = new Set<string>();
  const latest = episodes[episodes.length - 1];
  if (latest.durationDays < averagePeriodLength) {
    for (let d = 0; d < averagePeriodLength; d++) {
      const iso = addDaysIso(latest.startDate, d);
      if (!confirmedSet.has(iso) && iso >= todayIso) predicted.add(iso);
    }
  }

  const nextPeriodStart = addDaysIso(ref.startDate, averageCycleLength);
  const daysUntilNextPeriod = diffDaysIso(todayIso, nextPeriodStart);

  for (let c = 1; c <= PREDICTION_CYCLES_AHEAD; c++) {
    const start = addDaysIso(ref.startDate, c * averageCycleLength);
    for (let d = 0; d < averagePeriodLength; d++) {
      const iso = addDaysIso(start, d);
      if (!confirmedSet.has(iso)) predicted.add(iso);
    }
  }

  return {
    hasData: true,
    currentCycleDay,
    phase,
    phaseLabel: PHASE_META[phase].label,
    phaseDescription: PHASE_META[phase].description,
    isCurrentlyOnPeriod: isOngoing,
    currentPeriodDay: isOngoing ? currentCycleDay : null,
    averageCycleLength,
    averagePeriodLength,
    computedCycleCount: validIntervals.length,
    nextPeriodStart,
    daysUntilNextPeriod,
    estimatedOvulationDay: Math.max(
      averagePeriodLength + 2,
      averageCycleLength - 14
    ),
    episodes: [...episodes].reverse(),
    predictedPeriodDates: predicted,
  };
}

export function getCycleDayForDate(
  targetIso: string,
  episodesNewestFirst: PeriodEpisode[]
): number | null {
  for (const ep of episodesNewestFirst) {
    if (ep.startDate <= targetIso) {
      return diffDaysIso(ep.startDate, targetIso) + 1;
    }
  }
  return null;
}

export function isEntryEmpty(draft: {
  is_period: boolean;
  had_intercourse: boolean;
  symptoms: string[];
  note: string;
}): boolean {
  return (
    !draft.is_period &&
    !draft.had_intercourse &&
    draft.symptoms.length === 0 &&
    draft.note.trim().length === 0
  );
}
