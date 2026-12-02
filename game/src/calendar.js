// The always-visible four-season calendar and its growth-rate rules.

import { DAYS_PER_SEASON, YEAR_LENGTH, clamp, seasonAt } from './config.js';
import { cropById } from './crops.js';

export function createCalendar() {
  return { day: 1, year: 1 };
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonAtDay(day) {
  return seasonAt(day);
}

export function seasonProgress(day) {
  return (dayInSeason(day) - 1) / (DAYS_PER_SEASON - 1);
}

export function advanceCalendarDay(calendar) {
  calendar.day += 1;
  if (calendar.day > YEAR_LENGTH) {
    calendar.day = 1;
    calendar.year += 1;
  }
  return calendar;
}

export function growthMultiplier(cropId, seasonKey) {
  const crop = cropById(cropId);
  if (!crop) return 1;
  if (crop.season === seasonKey) return 1.35;
  if (seasonKey === 'winter') return crop.id === 'frostpea' ? 1.35 : 0.35;
  if (crop.id === 'frostpea') return 0.6;
  return 0.78;
}

export function seasonSuitabilityLabel(cropId, seasonKey) {
  const value = growthMultiplier(cropId, seasonKey);
  if (value >= 1.3) return 'IN SEASON';
  if (value >= 0.75) return 'OK';
  return 'SLOW';
}

export function calendarDayLabel(day) {
  const season = seasonAt(day);
  return `${season.name} ${dayInSeason(day)}`;
}

export function yearProgress(day) {
  return clamp((day - 1) / (YEAR_LENGTH - 1), 0, 1);
}
