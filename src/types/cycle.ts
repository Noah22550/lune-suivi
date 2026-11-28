export type UserRole = "primary" | "partner";

export type FlowIntensity = "light" | "medium" | "heavy";

export interface UserProfile {
  id: string;
  role: UserRole;
  display_name: string;
  created_at?: string;
}

export interface CoupleLink {
  id: string;
  primary_user_id: string;
  partner_user_id: string;
  created_at: string;
}

export interface InviteCodeInfo {
  code: string;
  expires_at: string;
}

export interface CycleSettings {
  user_id: string;
  default_cycle_length: number;
  default_period_length: number;
  updated_at?: string;
}

export interface DailyEntry {
  id: string;
  user_id: string;
  entry_date: string; // YYYY-MM-DD
  is_period: boolean;
  flow_intensity: FlowIntensity | null;
  had_intercourse: boolean;
  intercourse_protected: boolean | null;
  symptoms: string[];
  note: string;
  created_at?: string;
  updated_at?: string;
}

export interface DailyEntryDraft {
  entry_date: string;
  is_period: boolean;
  flow_intensity: FlowIntensity | null;
  had_intercourse: boolean;
  intercourse_protected: boolean | null;
  symptoms: string[];
  note: string;
}

export type CyclePhaseId =
  | "menstrual"
  | "follicular"
  | "ovulatory"
  | "luteal"
  | "unknown";

export interface PeriodEpisode {
  startDate: string;
  endDate: string;
  durationDays: number;
  cycleLengthToNext: number | null;
}

export interface CycleSummary {
  hasData: boolean;
  currentCycleDay: number | null;
  phase: CyclePhaseId;
  phaseLabel: string;
  phaseDescription: string;
  isCurrentlyOnPeriod: boolean;
  currentPeriodDay: number | null;
  averageCycleLength: number;
  averagePeriodLength: number;
  computedCycleCount: number;
  nextPeriodStart: string | null;
  daysUntilNextPeriod: number | null;
  estimatedOvulationDay: number;
  episodes: PeriodEpisode[];
  predictedPeriodDates: Set<string>;
}
