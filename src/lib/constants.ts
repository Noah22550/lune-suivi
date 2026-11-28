import type { FlowIntensity } from "../types/cycle";

export interface SymptomOption {
  id: string;
  label: string;
  emoji: string;
}

export const SYMPTOM_OPTIONS: SymptomOption[] = [
  { id: "cramps", label: "Crampes", emoji: "😣" },
  { id: "fatigue", label: "Fatigue", emoji: "😴" },
  { id: "headache", label: "Maux de tête", emoji: "🤕" },
  { id: "bloating", label: "Ballonnements", emoji: "🫧" },
  { id: "body_ache", label: "Douleurs dos / poitrine", emoji: "🩹" },
  { id: "cravings", label: "Faim / Fringales", emoji: "🍫" },
  { id: "cuddles", label: "Envie de câlins", emoji: "🤗" },
  { id: "need_calm", label: "Besoin de calme", emoji: "🕊️" },
  { id: "irritability", label: "Irritabilité", emoji: "⚡" },
  { id: "sensitive", label: "Sensibilité", emoji: "🥹" },
  { id: "happy", label: "Bonne humeur", emoji: "☀️" },
  { id: "high_energy", label: "Énergie au top", emoji: "✨" },
];

export const SYMPTOM_MAP: Record<string, SymptomOption> = Object.fromEntries(
  SYMPTOM_OPTIONS.map((s) => [s.id, s])
);

export function getSymptomDisplay(key: string): { label: string; emoji: string } {
  const found = SYMPTOM_MAP[key];
  if (found) return { label: found.label, emoji: found.emoji };
  return { label: key, emoji: "•" };
}

export const FLOW_OPTIONS: {
  value: FlowIntensity;
  label: string;
  drops: number;
}[] = [
  { value: "light", label: "Léger", drops: 1 },
  { value: "medium", label: "Moyen", drops: 2 },
  { value: "heavy", label: "Abondant", drops: 3 },
];

export const FLOW_LABELS: Record<FlowIntensity, string> = {
  light: "Flux léger",
  medium: "Flux moyen",
  heavy: "Flux abondant",
};

export const WEEKDAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
