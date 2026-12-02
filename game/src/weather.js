// Weather types, deterministic forecasts, rain/drought effects and pests.

import { hashRandom } from './config.js';

export const WEATHER_TYPES = [
  { key: 'sun', name: 'Bright Sun', icon: 'sun', moistureDelta: -0.16, note: 'Dry soil · faster growth' },
  { key: 'rain', name: 'Gentle Rain', icon: 'rain', moistureDelta: 0.3, note: 'All beds watered' },
  { key: 'cloud', name: 'Cloud Cover', icon: 'cloud', moistureDelta: -0.05, note: 'Slow drying' },
  { key: 'drought', name: 'Hot Drought', icon: 'drought', moistureDelta: -0.32, note: 'Wilting risk' },
  { key: 'snow', name: 'Soft Snow', icon: 'snow', moistureDelta: 0.08, note: 'Winter quiet' },
];

export const WEATHER_ODDS = {
  spring: ['sun', 'rain', 'cloud', 'rain', 'sun', 'cloud'],
  summer: ['sun', 'sun', 'drought', 'rain', 'sun', 'cloud'],
  autumn: ['cloud', 'rain', 'sun', 'cloud', 'rain', 'sun'],
  winter: ['snow', 'cloud', 'snow', 'sun', 'cloud', 'snow'],
};

export function weatherByKey(key) {
  return WEATHER_TYPES.find((entry) => entry.key === key) ?? WEATHER_TYPES[0];
}

export function forecastFor(day, seasonKey) {
  const odds = WEATHER_ODDS[seasonKey] ?? WEATHER_ODDS.spring;
  return weatherByKey(odds[(day - 1) % odds.length]);
}

export function rollWeather(day, seasonKey, random = Math.random) {
  const odds = WEATHER_ODDS[seasonKey] ?? WEATHER_ODDS.spring;
  return weatherByKey(odds[Math.floor(random() * odds.length)]);
}

export function seededWeather(day, seasonKey) {
  return forecastFor(day, seasonKey);
}

export function applyWeatherToBeds(beds, weather) {
  let watered = 0;
  for (const bed of beds) {
    const before = bed.moisture;
    bed.moisture = Math.max(0, Math.min(1, bed.moisture + (weather.moistureDelta ?? 0)));
    if (bed.moisture > before) watered += 1;
  }
  return watered;
}

export function pestChanceFor(seasonKey) {
  return seasonKey === 'winter' ? 0.06 : seasonKey === 'summer' ? 0.38 : 0.22;
}

export function choosePestBed(beds, random) {
  const candidates = beds.filter((bed) => bed.cropId && !bed.pest);
  if (!candidates.length) return null;
  return candidates[Math.floor(random() * candidates.length)];
}

export function spawnPest(beds, seasonKey, random) {
  if (random() > pestChanceFor(seasonKey)) return null;
  const target = choosePestBed(beds, random);
  if (!target) return null;
  target.pest = true;
  return target;
}

export function clearWeatherParticles(weather) {
  return weather.key === 'rain' ? 90 : weather.key === 'snow' ? 45 : 0;
}

export function makeWeatherRandom(day) {
  return hashRandom(day * 7919 + 13);
}
