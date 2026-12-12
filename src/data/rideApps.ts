export interface RideApp {
  id: string;
  name: string;
  nameAr: string;
}

export const RIDE_APPS: RideApp[] = [
  { id: "uber", name: "Uber", nameAr: "أوبر" },
  { id: "didi", name: "DiDi", nameAr: "ديدي" },
  { id: "indrive", name: "inDrive", nameAr: "إندرايف" },
  { id: "talabat", name: "Talabat", nameAr: "طلبات" },
  { id: "mrsool", name: "Mrsool", nameAr: "مرسول" },
  { id: "yalla", name: "Yalla Yassir", nameAr: "ياقوطة" },
  { id: "elmongez", name: "El-Mongez", nameAr: "المنجد" },
  { id: "careem", name: "Careem", nameAr: "كريم" },
  { id: "bridge", name: "Bridge", nameAr: "بريدج" },
  { id: "jumia", name: "Jumia Food", nameAr: "جوميا فود" },
  { id: "nile", name: "Nile Taxi", nameAr: "نايل كاب" },
  { id: "waffarha", name: "Waffarha", nameAr: "وفرها" },
  { id: "applikash", name: "Applikash", nameAr: "أبلكاش" },
  { id: "captain", name: "Captain", nameAr: "كابتن" },
  { id: "instashop", name: "InstaShop", nameAr: "إنستا شوب" },
  { id: "radix", name: "Radix", nameAr: "ريديكس" },
  { id: "bosta", name: "Bosta", nameAr: "بوسطة" },
  { id: "shift", name: "Shift", nameAr: "شفت" },
  { id: "egyptpost", name: "Egypt Post", nameAr: "بريد مصر" },
  { id: "swvl", name: "Swvl", nameAr: "رباب" },
];

export function getAppName(id: string, locale: "ar" | "en"): string {
  const app = RIDE_APPS.find((a) => a.id === id);
  if (!app) return id;
  return locale === "ar" ? app.nameAr : app.name;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function findAppId(text: string): string | undefined {
  return RIDE_APPS.find((app) => {
    try {
      return new RegExp(`${escapeRegex(app.nameAr)}|${escapeRegex(app.name)}`, "i").test(text);
    } catch {
      return false;
    }
  })?.id;
}