// Per-bed soil moisture, planting, watering, drought, wilting and daily growth.

import { BEDS_PER_TERRACE, TERRACE_COUNT, clamp } from './config.js';
import { cropById, stageForGrowth } from './crops.js';
import { growthMultiplier, seasonAtDay } from './calendar.js';

export const DRY_THRESHOLD = 0.18;
export const WILT_THRESHOLD = 0.13;

export function createBed(row, col) {
  return {
    row,
    col,
    cropId: null,
    growth: 0,
    moisture: 0.55,
    wilted: false,
    pest: false,
    lastStage: 0,
    glowUntil: 0,
  };
}

export function createBeds() {
  const beds = [];
  for (let row = 0; row < TERRACE_COUNT; row += 1) {
    for (let col = 0; col < BEDS_PER_TERRACE; col += 1) {
      beds.push(createBed(row, col));
    }
  }
  return beds;
}

export function bedIndex(beds, row, col) {
  return beds.find((bed) => bed.row === row && bed.col === col) ?? null;
}

export function isBedEmpty(bed) {
  return !bed.cropId;
}

export function plantSeedInBed(bed, cropId) {
  if (!isBedEmpty(bed) || !cropById(cropId)) return false;
  bed.cropId = cropId;
  bed.growth = 0;
  bed.wilted = false;
  bed.lastStage = 0;
  return true;
}

export function waterBed(bed, amount = 0.34) {
  if (!bed) return false;
  bed.moisture = clamp(bed.moisture + amount, 0, 1);
  if (bed.moisture > WILT_THRESHOLD) bed.wilted = false;
  return true;
}

export function removePest(bed) {
  if (!bed?.pest) return false;
  bed.pest = false;
  return true;
}

export function moistureLabel(moisture) {
  if (moisture >= 0.75) return 'SOAKED';
  if (moisture >= 0.45) return 'MOIST';
  if (moisture >= DRY_THRESHOLD) return 'DRYING';
  return 'THIRSTY';
}

export function stageOfBed(bed) {
  const crop = cropById(bed.cropId);
  if (!crop) return -1;
  return stageForGrowth(bed.growth, crop);
}

export function bedIsRipe(bed) {
  return stageOfBed(bed) === 4;
}

export function harvestBed(bed) {
  if (!bedIsRipe(bed)) return null;
  const cropId = bed.cropId;
  bed.cropId = null;
  bed.growth = 0;
  bed.wilted = false;
  bed.lastStage = 0;
  return cropId;
}

export function changeMoistureForWeather(bed, weather) {
  const delta = weather.moistureDelta ?? 0;
  bed.moisture = clamp(bed.moisture + delta, 0, 1);
}

export function advanceBedOneDay(bed, day, companionMultiplier = 1) {
  const crop = cropById(bed.cropId);
  if (!crop) return { grew: false, ripened: false, wilted: false };
  const seasonKey = seasonAtDay(day).key;
  if (bed.moisture < WILT_THRESHOLD) {
    bed.wilted = true;
    return { grew: false, ripened: false, wilted: true };
  }
  bed.wilted = false;
  const beforeStage = stageForGrowth(bed.growth, crop);
  const rate = growthMultiplier(crop.id, seasonKey) * companionMultiplier;
  if (bed.moisture >= DRY_THRESHOLD) {
    bed.growth = Math.min(crop.growthDays, bed.growth + rate);
    bed.moisture = clamp(bed.moisture - 0.2, 0, 1);
  } else {
    bed.growth = Math.min(crop.growthDays, bed.growth + rate * 0.3);
    bed.moisture = clamp(bed.moisture - 0.14, 0, 1);
  }
  const afterStage = stageForGrowth(bed.growth, crop);
  return { grew: true, ripened: afterStage === 4 && beforeStage < 4, wilted: false };
}
