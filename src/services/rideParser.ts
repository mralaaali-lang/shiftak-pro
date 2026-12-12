export interface ParsedRide {
  type: "ride";
  appName: "uber" | "didi" | "indrive" | "careem";
  fare: number;
  paymentMethod: "cash" | "card";
  distanceKm: number | null;
}

export interface MaintenanceSuggestion {
  type: "maintenance_suggestion";
  category: "oil_change" | "fuel";
  confidence: number;
}

export type ParsedMessage = ParsedRide | MaintenanceSuggestion | null;

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function extractNumber(text: string): number | null {
  const normalized = text
    .replace(/[٠-٩]/g, (d) => {
      const idx = ARABIC_DIGITS.indexOf(d);
      return idx >= 0 ? String(idx) : d;
    })
    .replace(/[۰-۹]/g, (d) => {
      const idx = PERSIAN_DIGITS.indexOf(d);
      return idx >= 0 ? String(idx) : d;
    });
  const matches = normalized.match(/(\d+(?:[.,]\d+)?)/g);
  if (!matches) return null;
  const nums = matches.map((m) => parseFloat(m.replace(",", "."))).filter((n) => !isNaN(n) && isFinite(n));
  return nums.length > 0 ? nums[0] : null;
}

const APP_PATTERNS: { regex: RegExp; name: ParsedRide["appName"] }[] = [
  { regex: /[اأ]وب\s*ر|uber/i, name: "uber" },
  { regex: /دي\s*دي|didi/i, name: "didi" },
  { regex: /إن\s*درايف|ان\s*درايف|indrive/i, name: "indrive" },
  { regex: /كريم|careem/i, name: "careem" },
];

function detectAppName(text: string): ParsedRide["appName"] | null {
  const lower = text.toLowerCase();
  for (const { regex, name } of APP_PATTERNS) {
    if (regex.test(lower)) {
      const excludesFood = !/(eats|food|طلبات|food)/i.test(lower);
      return excludesFood ? name : null;
    }
  }
  return null;
}

function detectPaymentMethod(text: string): "cash" | "card" {
  const lower = text.toLowerCase();
  if (/نقد[اي]|كاش|cash/i.test(lower)) return "cash";
  if (/card|فيزا|credit|بطاق/i.test(lower)) return "card";
  return "cash";
}

function detectDistance(text: string): number | null {
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(?:كم|km|كيلو)/i);
  if (!match) return null;
  return parseFloat(match[1].replace(",", "."));
}

export function parseRideText(text: string): ParsedMessage {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const appName = detectAppName(trimmed);
  if (!appName) {
    const lower = trimmed.toLowerCase();
    const hasOil = /زيت|غيار|تزييت/i.test(lower);
    const hasFuel = /بنزين|تفويل|فولت|سولار|غاز/i.test(lower);
    if (hasOil)
      return { type: "maintenance_suggestion", category: "oil_change", confidence: hasOil && hasFuel ? 0.6 : 0.85 };
    if (hasFuel)
      return { type: "maintenance_suggestion", category: "fuel", confidence: 0.8 };
    return null;
  }

  const fare = extractNumber(trimmed);
  if (fare === null || fare <= 0) return null;

  const paymentMethod = detectPaymentMethod(trimmed);
  const distanceKm = detectDistance(trimmed);

  return {
    type: "ride",
    appName,
    fare,
    paymentMethod,
    distanceKm,
  };
}

const APP_LABELS: Record<string, string> = { uber: "أوبر", didi: "دي دي", indrive: "إندرايف", careem: "كريم" };
const PAY_LABELS: Record<string, string> = { cash: "نقداً", card: "بطاقة" };

export function formatParsePreview(parsed: ParsedRide): string {
  const appLabel = APP_LABELS[parsed.appName] || parsed.appName;
  const payLabel = PAY_LABELS[parsed.paymentMethod] || parsed.paymentMethod;
  let preview = `${appLabel} | ${parsed.fare.toFixed(0)} ج.م | ${payLabel}`;
  if (parsed.distanceKm !== null && isFinite(parsed.distanceKm)) preview += ` | ${parsed.distanceKm.toFixed(1)} كم`;
  return preview;
}
