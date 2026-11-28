import { addDaysIso, getTodayIso } from "./cycle";
import type {
  CycleSettings,
  DailyEntry,
  InviteCodeInfo,
  UserProfile,
} from "../types/cycle";

export interface DemoCoupleState {
  primaryProfile: UserProfile;
  partnerProfile: UserProfile;
  isLinked: boolean;
  inviteCode: InviteCodeInfo | null;
  settings: CycleSettings;
  entries: DailyEntry[];
}

const DEMO_PRIMARY_ID = "demo-primary-camille";
const DEMO_PARTNER_ID = "demo-partner-lucas";

export function createDemoInviteCode(): InviteCodeInfo {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return {
    code,
    expires_at: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
  };
}

export function createSeedDemoState(todayIso: string = getTodayIso()): DemoCoupleState {
  const p3Start = addDaysIso(todayIso, -11);
  const p2Start = addDaysIso(todayIso, -40);
  const p1Start = addDaysIso(todayIso, -68);

  const makeEntry = (iso: string, overrides: Partial<DailyEntry>): DailyEntry => ({
    id: `demo-${iso}`,
    user_id: DEMO_PRIMARY_ID,
    entry_date: iso,
    is_period: false,
    flow_intensity: null,
    had_intercourse: false,
    intercourse_protected: null,
    symptoms: [],
    note: "",
    ...overrides,
  });

  const flows = ["light", "medium", "heavy", "medium", "light"] as const;
  const entries: DailyEntry[] = [];

  flows.forEach((flow, idx) => {
    entries.push(
      makeEntry(addDaysIso(p1Start, idx), { is_period: true, flow_intensity: flow })
    );
    entries.push(
      makeEntry(addDaysIso(p2Start, idx), { is_period: true, flow_intensity: flow })
    );
    entries.push(
      makeEntry(addDaysIso(p3Start, idx), {
        is_period: true,
        flow_intensity: flow,
        symptoms: idx === 0 ? ["cramps", "fatigue", "need_calm"] : [],
        note: idx === 0 ? "Mal au ventre aujourd'hui, besoin de calme." : "",
      })
    );
  });

  entries.push(
    makeEntry(addDaysIso(todayIso, -5), {
      had_intercourse: true,
      intercourse_protected: true,
      symptoms: ["happy"],
    }),
    makeEntry(addDaysIso(todayIso, -2), {
      had_intercourse: true,
      intercourse_protected: true,
      symptoms: ["cuddles", "happy"],
    }),
    makeEntry(todayIso, {
      symptoms: ["fatigue", "cuddles", "need_calm"],
      note: "Petite fatigue aujourd'hui, envie de calme et d'un film ce soir.",
    })
  );

  return {
    primaryProfile: { id: DEMO_PRIMARY_ID, role: "primary", display_name: "Camille" },
    partnerProfile: { id: DEMO_PARTNER_ID, role: "partner", display_name: "Lucas" },
    isLinked: true,
    inviteCode: null,
    settings: {
      user_id: DEMO_PRIMARY_ID,
      default_cycle_length: 28,
      default_period_length: 5,
    },
    entries: entries.sort((a, b) => a.entry_date.localeCompare(b.entry_date)),
  };
}
