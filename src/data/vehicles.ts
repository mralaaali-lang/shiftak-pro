export interface VehicleModel {
  name: string;
  nameAr: string;
}

export interface VehicleBrand {
  id: string;
  name: string;
  nameAr: string;
  models: VehicleModel[];
}

export const CAR_BRANDS: VehicleBrand[] = [
  {
    id: "hyundai", name: "Hyundai", nameAr: "هيونداي",
    models: [
      { name: "Verna", nameAr: "فيرنا" },
      { name: "Accent RB", nameAr: "أكسنت آر بي" },
      { name: "Elantra HD", nameAr: "إلنترا إتش دي" },
    ],
  },
  {
    id: "byd", name: "BYD", nameAr: "بي واي دي",
    models: [
      { name: "F3", nameAr: "إف 3" },
      { name: "L3", nameAr: "إل 3" },
    ],
  },
  {
    id: "nissan", name: "Nissan", nameAr: "نيسان",
    models: [
      { name: "Sunny N17", nameAr: "صني إن 17" },
      { name: "Sunny N16", nameAr: "صني إن 16" },
    ],
  },
  {
    id: "chevrolet", name: "Chevrolet", nameAr: "شيفروليه",
    models: [
      { name: "Optra", nameAr: "أوبترا" },
      { name: "Lanos", nameAr: "لانوس" },
      { name: "Aveo", nameAr: "أفيو" },
    ],
  },
  {
    id: "chery", name: "Chery", nameAr: "شيري",
    models: [
      { name: "Arrizo 5", nameAr: "أريزو 5" },
      { name: "Tiggo 3", nameAr: "تيجو 3" },
      { name: "Envy", nameAr: "إنفي" },
    ],
  },
  {
    id: "renault", name: "Renault", nameAr: "رينو",
    models: [
      { name: "Logan", nameAr: "لوجان" },
      { name: "Sandero Stepway", nameAr: "سانديرو ستيبواي" },
    ],
  },
  {
    id: "toyota", name: "Toyota", nameAr: "تويوتا",
    models: [
      { name: "Corolla", nameAr: "كورولا" },
      { name: "Yaris", nameAr: "يارس" },
    ],
  },
  {
    id: "kia", name: "Kia", nameAr: "كيا",
    models: [
      { name: "Cerato", nameAr: "سيراتو" },
      { name: "Rio", nameAr: "ريو" },
    ],
  },
  {
    id: "suzuki", name: "Suzuki", nameAr: "سوزوكي",
    models: [
      { name: "Dzire", nameAr: "دزاير" },
      { name: "Ertiga", nameAr: "إرتيجا" },
      { name: "Celerio", nameAr: "سيلاريو" },
    ],
  },
  {
    id: "geely", name: "Geely", nameAr: "جيلي",
    models: [
      { name: "Emgrand 7", nameAr: "إمجراند 7" },
    ],
  },
  {
    id: "fiat", name: "Fiat", nameAr: "فيات",
    models: [
      { name: "Tipo", nameAr: "تيبو" },
    ],
  },
  {
    id: "mg", name: "MG", nameAr: "إم جي",
    models: [
      { name: "MG 5", nameAr: "إم جي 5" },
    ],
  },
  {
    id: "mitsubishi", name: "Mitsubishi", nameAr: "ميتسوبيشي",
    models: [
      { name: "Lancer EX", nameAr: "لانسر القرش" },
      { name: "Lancer Cedia", nameAr: "لانسر البومة" },
    ],
  },
  {
    id: "lada", name: "Lada", nameAr: "لادا",
    models: [
      { name: "Granta", nameAr: "جرانتا" },
    ],
  },
  {
    id: "skoda", name: "Skoda", nameAr: "سكودا",
    models: [
      { name: "Octavia A5 / A7", nameAr: "أوكتافيا" },
    ],
  },
  {
    id: "proton", name: "Proton", nameAr: "بروتون",
    models: [
      { name: "Saga", nameAr: "ساجا" },
    ],
  },
  {
    id: "baic", name: "BAIC", nameAr: "بايك",
    models: [
      { name: "X3", nameAr: "إكس 3" },
    ],
  },
  {
    id: "peugeot", name: "Peugeot", nameAr: "بيجو",
    models: [
      { name: "301", nameAr: "301" },
    ],
  },
  {
    id: "citroen", name: "Citroën", nameAr: "سيتروين",
    models: [
      { name: "C-Elysée", nameAr: "سي إليزي" },
    ],
  },
  {
    id: "changan", name: "Changan", nameAr: "شانجان",
    models: [
      { name: "Alsvin", nameAr: "ألسفن" },
    ],
  },
];

export const MOTORCYCLE_BRANDS: VehicleBrand[] = [
  {
    id: "dayun", name: "Dayun", nameAr: "دايون",
    models: [
      { name: "Dayun 4 (El-Nahla)", nameAr: "دايون 4 (النحلة)" },
      { name: "Dayun 2", nameAr: "دايون 2" },
      { name: "Dayun 6", nameAr: "دايون 6" },
      { name: "Dayun 40", nameAr: "دايون 40" },
    ],
  },
  {
    id: "hogan", name: "Hogan", nameAr: "هوچن",
    models: [
      { name: "Hogan 3 (Gambo)", nameAr: "هوچن 3 (الجامبو)" },
      { name: "Hogan 4", nameAr: "هوچن 4" },
      { name: "Hogan F 250", nameAr: "هوچن اف 250" },
      { name: "Hogan King", nameAr: "هوچن كينج" },
    ],
  },
  {
    id: "bajaj", name: "Bajaj", nameAr: "بجاج",
    models: [
      { name: "Boxer BM 150", nameAr: "بوكسر بي إم 150" },
      { name: "Pulsar 180", nameAr: "بولسار 180" },
      { name: "Activa (Scooter)", nameAr: "اكتيفا (سكوتر)" },
    ],
  },
  {
    id: "benelli", name: "Benelli", nameAr: "بينيلى",
    models: [
      { name: "VLR 150 / 200", nameAr: "في إل آر" },
      { name: "TNT 150", nameAr: "تي إن تي 150" },
      { name: "Caffenero (Scooter)", nameAr: "كافينيرو (سكوتر)" },
      { name: "Zafferano (Scooter)", nameAr: "زافيرانو (سكوتر)" },
    ],
  },
  {
    id: "sym", name: "SYM", nameAr: "إس واي إم",
    models: [
      { name: "Jet 4 (Scooter)", nameAr: "جيت فور (سكوتر)" },
      { name: "Fiddle 3 (Scooter)", nameAr: "فيدل 3 (سكوتر)" },
      { name: "Orbit (Scooter)", nameAr: "أوربت (سكوتر)" },
      { name: "Symphony (Scooter)", nameAr: "سيمفونى (سكوتر)" },
    ],
  },
  {
    id: "halawa", name: "Halawa", nameAr: "حلاوة",
    models: [
      { name: "Alicanto", nameAr: "أليكانتو" },
      { name: "Tiger", nameAr: "تايجر" },
      { name: "Wing", nameAr: "وينج" },
    ],
  },
  {
    id: "tvs", name: "TVS", nameAr: "تي في اس",
    models: [
      { name: "HLX 150", nameAr: "إتش إل إكس 150" },
      { name: "King", nameAr: "كينج" },
    ],
  },
  {
    id: "keeway", name: "Keeway", nameAr: "كي واي",
    models: [
      { name: "Superlight 200", nameAr: "سوبر لايت 200" },
      { name: "RKF 150", nameAr: "آر كي إف 150" },
    ],
  },
  {
    id: "wing", name: "Wing", nameAr: "وينج",
    models: [
      { name: "Wing 200", nameAr: "وينج 200" },
    ],
  },
  {
    id: "suzuki_moto", name: "Suzuki", nameAr: "سوزوكي",
    models: [
      { name: "GD 110", nameAr: "جي دي 110" },
    ],
  },
  {
    id: "honda", name: "Honda", nameAr: "هوندا",
    models: [
      { name: "Shadow", nameAr: "شادوه" },
    ],
  },
  {
    id: "express", name: "Express", nameAr: "أكسبريس",
    models: [
      { name: "Express 150", nameAr: "أكسبريس 150" },
    ],
  },
  {
    id: "kymco", name: "Kymco", nameAr: "كينكو",
    models: [
      { name: "Agility (Scooter)", nameAr: "أجيليتي (سكوتر)" },
    ],
  },
  {
    id: "znen", name: "ZNEN", nameAr: "زد إن تين",
    models: [
      { name: "Cruise (Scooter)", nameAr: "كروز (سكوتر)" },
    ],
  },
  {
    id: "maruti", name: "Maruti", nameAr: "ماروتى",
    models: [
      { name: "Maruti 150", nameAr: "ماروتى 150" },
    ],
  },
  {
    id: "jac", name: "JAC", nameAr: "جاك",
    models: [
      { name: "JAC 150", nameAr: "جاك 150" },
    ],
  },
  {
    id: "yamaha", name: "Yamaha", nameAr: "ياماها",
    models: [
      { name: "Crypton", nameAr: "كريبتون" },
    ],
  },
  {
    id: "lifan", name: "Lifan", nameAr: "ليفان",
    models: [
      { name: "Lifan 150", nameAr: "ليفان 150" },
    ],
  },
  {
    id: "vespa", name: "Vespa", nameAr: "فيسبا",
    models: [
      { name: "Vespa Classic", nameAr: "فيسبا كلاسيك" },
    ],
  },
  {
    id: "fam", name: "FAM", nameAr: "إف أيه إم",
    models: [
      { name: "FAM 150", nameAr: "إف أيه إم 150" },
    ],
  },
];

export function getBrands(category: "car" | "motorcycle"): VehicleBrand[] {
  return category === "car" ? CAR_BRANDS : MOTORCYCLE_BRANDS;
}

export function getModels(category: "car" | "motorcycle", brandId: string): VehicleModel[] {
  const brands = getBrands(category);
  const brand = brands.find((b) => b.id === brandId);
  return brand ? brand.models : [];
}