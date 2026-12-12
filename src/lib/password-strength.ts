export type StrengthLevel = "weak" | "fair" | "good" | "strong" | "very-strong";

export type StrengthLabel = { ar: string; en: string };

export const STRENGTH_LABELS: Record<StrengthLevel, StrengthLabel> = {
  "weak": { ar: "ضعيفة", en: "Weak" },
  "fair": { ar: "مقبولة", en: "Fair" },
  "good": { ar: "جيدة", en: "Good" },
  "strong": { ar: "قوية", en: "Strong" },
  "very-strong": { ar: "قوية جداً", en: "Very Strong" },
};

export const STRENGTH_COLORS: Record<StrengthLevel, string> = {
  "weak": "bg-red-500",
  "fair": "bg-orange-500",
  "good": "bg-yellow-500",
  "strong": "bg-green-500",
  "very-strong": "bg-emerald-500",
};

export interface PasswordStrengthResult {
  level: StrengthLevel;
  score: number;
  label: StrengthLabel;
}

export function checkPasswordStrength(password: string): PasswordStrengthResult {
  let score = 0;

  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (password.length >= 14) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;

  let level: StrengthLevel;
  if (score <= 1) level = "weak";
  else if (score === 2) level = "fair";
  else if (score === 3) level = "good";
  else if (score === 4) level = "strong";
  else level = "very-strong";

  return { level, score, label: STRENGTH_LABELS[level] };
}
