export interface VehicleModel {
  brand: string;
  model: string;
  tankCapacityLiters: number;
  oilChangeIntervalKm: number;
}

export const VEHICLE_SPECS: VehicleModel[] = [
  // Hyundai
  { brand: "Hyundai", model: "Verna", tankCapacityLiters: 45, oilChangeIntervalKm: 5000 },
  { brand: "Hyundai", model: "Accent RB", tankCapacityLiters: 43, oilChangeIntervalKm: 10000 },
  { brand: "Hyundai", model: "Elantra HD", tankCapacityLiters: 53, oilChangeIntervalKm: 10000 },

  // BYD
  { brand: "BYD", model: "F3", tankCapacityLiters: 50, oilChangeIntervalKm: 5000 },
  { brand: "BYD", model: "L3", tankCapacityLiters: 50, oilChangeIntervalKm: 10000 },

  // Nissan
  { brand: "Nissan", model: "Sunny N17", tankCapacityLiters: 41, oilChangeIntervalKm: 5000 },
  { brand: "Nissan", model: "Sunny N16", tankCapacityLiters: 50, oilChangeIntervalKm: 5000 },

  // Chevrolet
  { brand: "Chevrolet", model: "Optra", tankCapacityLiters: 54, oilChangeIntervalKm: 5000 },
  { brand: "Chevrolet", model: "Lanos", tankCapacityLiters: 48, oilChangeIntervalKm: 5000 },
  { brand: "Chevrolet", model: "Aveo", tankCapacityLiters: 45, oilChangeIntervalKm: 5000 },

  // Chery
  { brand: "Chery", model: "Arrizo 5", tankCapacityLiters: 48, oilChangeIntervalKm: 10000 },
  { brand: "Chery", model: "Tiggo 3", tankCapacityLiters: 55, oilChangeIntervalKm: 10000 },
  { brand: "Chery", model: "Envy", tankCapacityLiters: 50, oilChangeIntervalKm: 5000 },

  // Renault
  { brand: "Renault", model: "Logan", tankCapacityLiters: 50, oilChangeIntervalKm: 10000 },
  { brand: "Renault", model: "Sandero Stepway", tankCapacityLiters: 50, oilChangeIntervalKm: 10000 },

  // Toyota
  { brand: "Toyota", model: "Corolla", tankCapacityLiters: 50, oilChangeIntervalKm: 10000 },
  { brand: "Toyota", model: "Yaris", tankCapacityLiters: 42, oilChangeIntervalKm: 10000 },

  // Kia
  { brand: "Kia", model: "Cerato", tankCapacityLiters: 50, oilChangeIntervalKm: 10000 },
  { brand: "Kia", model: "Rio", tankCapacityLiters: 43, oilChangeIntervalKm: 10000 },

  // Suzuki
  { brand: "Suzuki", model: "Dzire", tankCapacityLiters: 37, oilChangeIntervalKm: 10000 },
  { brand: "Suzuki", model: "Ertiga", tankCapacityLiters: 45, oilChangeIntervalKm: 10000 },
  { brand: "Suzuki", model: "Celerio", tankCapacityLiters: 35, oilChangeIntervalKm: 10000 },

  // Geely
  { brand: "Geely", model: "Emgrand 7", tankCapacityLiters: 50, oilChangeIntervalKm: 5000 },

  // Fiat
  { brand: "Fiat", model: "Tipo", tankCapacityLiters: 45, oilChangeIntervalKm: 10000 },

  // MG
  { brand: "MG", model: "MG 5", tankCapacityLiters: 45, oilChangeIntervalKm: 10000 },

  // Mitsubishi
  { brand: "Mitsubishi", model: "Lancer Shark", tankCapacityLiters: 59, oilChangeIntervalKm: 10000 },
  { brand: "Mitsubishi", model: "Lancer Owl", tankCapacityLiters: 50, oilChangeIntervalKm: 5000 },

  // Lada
  { brand: "Lada", model: "Granta", tankCapacityLiters: 50, oilChangeIntervalKm: 5000 },

  // Skoda
  { brand: "Skoda", model: "Octavia", tankCapacityLiters: 50, oilChangeIntervalKm: 10000 },

  // Proton
  { brand: "Proton", model: "Saga", tankCapacityLiters: 40, oilChangeIntervalKm: 10000 },

  // Baic
  { brand: "Baic", model: "X3", tankCapacityLiters: 45, oilChangeIntervalKm: 10000 },

  // Peugeot
  { brand: "Peugeot", model: "301", tankCapacityLiters: 50, oilChangeIntervalKm: 10000 },

  // Citroen
  { brand: "Citroen", model: "C Elysee", tankCapacityLiters: 50, oilChangeIntervalKm: 10000 },

  // Changan
  { brand: "Changan", model: "Alsvin", tankCapacityLiters: 45, oilChangeIntervalKm: 10000 },

  // Dayun motorcycles
  { brand: "Dayun", model: "Dayun 4", tankCapacityLiters: 12, oilChangeIntervalKm: 700 },
  { brand: "Dayun", model: "Dayun 2", tankCapacityLiters: 8, oilChangeIntervalKm: 500 },
  { brand: "Dayun", model: "Dayun 6", tankCapacityLiters: 15, oilChangeIntervalKm: 700 },
  { brand: "Dayun", model: "Dayun 40", tankCapacityLiters: 11, oilChangeIntervalKm: 500 },

  // Hojin
  { brand: "Hojin", model: "Hojin 3", tankCapacityLiters: 12, oilChangeIntervalKm: 500 },
  { brand: "Hojin", model: "Hojin 4", tankCapacityLiters: 11, oilChangeIntervalKm: 500 },
  { brand: "Hojin", model: "Hojin F250", tankCapacityLiters: 14, oilChangeIntervalKm: 800 },
  { brand: "Hojin", model: "Hojin King", tankCapacityLiters: 12, oilChangeIntervalKm: 500 },

  // Bajaj
  { brand: "Bajaj", model: "Boxer BM 150", tankCapacityLiters: 11, oilChangeIntervalKm: 1000 },
  { brand: "Bajaj", model: "Pulsar 180", tankCapacityLiters: 15, oilChangeIntervalKm: 1200 },
  { brand: "Bajaj", model: "Activa Scooter", tankCapacityLiters: 5.3, oilChangeIntervalKm: 1000 },

  // Benelli
  { brand: "Benelli", model: "VLR", tankCapacityLiters: 14, oilChangeIntervalKm: 800 },
  { brand: "Benelli", model: "TNT 150", tankCapacityLiters: 12, oilChangeIntervalKm: 1000 },
  { brand: "Benelli", model: "Cafenero Scooter", tankCapacityLiters: 7, oilChangeIntervalKm: 1000 },
  { brand: "Benelli", model: "Zafferano Scooter", tankCapacityLiters: 12, oilChangeIntervalKm: 1200 },

  // SYM
  { brand: "SYM", model: "Jet 4", tankCapacityLiters: 5.5, oilChangeIntervalKm: 1000 },
  { brand: "SYM", model: "Fiddle 3", tankCapacityLiters: 6.5, oilChangeIntervalKm: 1000 },
  { brand: "SYM", model: "Orbit", tankCapacityLiters: 5.2, oilChangeIntervalKm: 1000 },
  { brand: "SYM", model: "Symphony", tankCapacityLiters: 5.5, oilChangeIntervalKm: 1000 },

  // Halawa
  { brand: "Halawa", model: "Alicanto", tankCapacityLiters: 12, oilChangeIntervalKm: 600 },
  { brand: "Halawa", model: "Tiger", tankCapacityLiters: 13, oilChangeIntervalKm: 600 },
  { brand: "Halawa", model: "Wing", tankCapacityLiters: 12, oilChangeIntervalKm: 600 },

  // TVS
  { brand: "TVS", model: "HLX 150", tankCapacityLiters: 12, oilChangeIntervalKm: 1000 },
  { brand: "TVS", model: "King Tricycle", tankCapacityLiters: 10, oilChangeIntervalKm: 500 },

  // KY
  { brand: "KY", model: "Super Light 200", tankCapacityLiters: 15, oilChangeIntervalKm: 1000 },
  { brand: "KY", model: "RKF 150", tankCapacityLiters: 10, oilChangeIntervalKm: 1000 },

  // Wing
  { brand: "Wing", model: "Wing 200", tankCapacityLiters: 13, oilChangeIntervalKm: 700 },

  // Suzuki Moto
  { brand: "Suzuki Moto", model: "GD 110", tankCapacityLiters: 9.2, oilChangeIntervalKm: 1000 },

  // Honda Moto
  { brand: "Honda Moto", model: "Shadow", tankCapacityLiters: 14, oilChangeIntervalKm: 2000 },

  // Express
  { brand: "Express", model: "Express 150", tankCapacityLiters: 10, oilChangeIntervalKm: 500 },

  // Kenko
  { brand: "Kenko", model: "Agility Scooter", tankCapacityLiters: 5, oilChangeIntervalKm: 1000 },

  // ZNTen
  { brand: "ZNTen", model: "Cruise Scooter", tankCapacityLiters: 6, oilChangeIntervalKm: 1000 },

  // Maruti
  { brand: "Maruti", model: "Maruti 150", tankCapacityLiters: 9, oilChangeIntervalKm: 500 },

  // Jac
  { brand: "Jac", model: "Jac 150", tankCapacityLiters: 11, oilChangeIntervalKm: 500 },

  // Yamaha
  { brand: "Yamaha", model: "Crypton", tankCapacityLiters: 4.2, oilChangeIntervalKm: 800 },

  // Lifan
  { brand: "Lifan", model: "Lifan 150", tankCapacityLiters: 12, oilChangeIntervalKm: 600 },

  // Vespa
  { brand: "Vespa", model: "Piston/Cylinder", tankCapacityLiters: 7.5, oilChangeIntervalKm: 4000 },

  // FAM
  { brand: "FAM", model: "FAM 150", tankCapacityLiters: 11, oilChangeIntervalKm: 500 },
];

export function getVehicleSpec(brand: string, model: string): VehicleModel | undefined {
  return VEHICLE_SPECS.find((v) => v.brand === brand && v.model === model);
}

export function getBrands(): string[] {
  return [...new Set(VEHICLE_SPECS.map((v) => v.brand))];
}

export function getModelsByBrand(brand: string): string[] {
  return VEHICLE_SPECS.filter((v) => v.brand === brand).map((v) => v.model);
}
