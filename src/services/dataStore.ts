import seedData from '../data/greenClubData.json';
import { DEFAULT_ELECTRICITY_RATE_INR_PER_KWH } from '../config/appConfig';
import type { GreenClubDataset } from '../types/greenClub';

const DATASET_STORAGE_KEY = 'green_club_dataset_v2';

export function getBundledSeedDataset(): GreenClubDataset {
  const base = seedData as GreenClubDataset;
  return {
    ...base,
    electricityRatePerKwh:
      typeof base.electricityRatePerKwh === 'number'
        ? base.electricityRatePerKwh
        : DEFAULT_ELECTRICITY_RATE_INR_PER_KWH,
  };
}

export function loadDataset(): GreenClubDataset {
  const fallback = getBundledSeedDataset();
  if (typeof window === 'undefined') {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(DATASET_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GreenClubDataset>;
    if (!Array.isArray(parsed.students) || !Array.isArray(parsed.logs)) {
      return fallback;
    }
    return {
      clubName: parsed.clubName ?? fallback.clubName,
      electricityRatePerKwh:
        typeof parsed.electricityRatePerKwh === 'number'
          ? parsed.electricityRatePerKwh
          : fallback.electricityRatePerKwh,
      currencySymbol: parsed.currencySymbol ?? fallback.currencySymbol,
      lastUpdated: parsed.lastUpdated ?? fallback.lastUpdated,
      students: parsed.students,
      logs: parsed.logs,
    };
  } catch {
    return fallback;
  }
}

export function saveDatasetLocally(dataset: GreenClubDataset): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DATASET_STORAGE_KEY, JSON.stringify(dataset));
}

export function resetDatasetToSeed(): GreenClubDataset {
  const fresh = getBundledSeedDataset();
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(DATASET_STORAGE_KEY);
  }
  return fresh;
}
