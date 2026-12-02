// Shared dimensions, palettes, geometry and deterministic helpers.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const TERRACE_COUNT = 4;
export const BEDS_PER_TERRACE = 6;
export const DAYS_PER_SEASON = 28;
export const YEAR_LENGTH = DAYS_PER_SEASON * 4;

export const SEASONS = [
  { key: 'spring', name: 'Spring', symbol: 'BLOSSOM', accent: '#65c46f', soft: '#d9f4cf' },
  { key: 'summer', name: 'Summer', symbol: 'SUN', accent: '#f2b73f', soft: '#fff0bb' },
  { key: 'autumn', name: 'Autumn', symbol: 'HARVEST', accent: '#dd8a3a', soft: '#f9dcaa' },
  { key: 'winter', name: 'Winter', symbol: 'FROST', accent: '#8ac9e8', soft: '#e5f5ff' },
];

export const SEASON_PALETTES = {
  spring: {
    skyTop: '#69bde3', skyBottom: '#e9f8df', sun: '#fff2ad',
    hillFar: '#91c994', hillMid: '#6aae7a', hillNear: '#4e915f',
    river: '#6cc4d7', riverLight: '#b5ecf0',
    soil: '#80563c', soilWet: '#563b2b', wall: '#b9a68c', wallDark: '#8f7c68',
    foliage: ['#4ea45e', '#74c56b', '#a8d870'], blossom: '#f5b7d2',
    path: '#c9b38b', grass: '#60a95f', petal: '#f7bad0', haze: '#f4fbdf',
  },
  summer: {
    skyTop: '#3a9ada', skyBottom: '#d8f3b8', sun: '#fff0a0',
    hillFar: '#83bd75', hillMid: '#579b5c', hillNear: '#3e8049',
    river: '#49b9d0', riverLight: '#a7e6ec',
    soil: '#8a5b3c', soilWet: '#553927', wall: '#c2ab88', wallDark: '#947d61',
    foliage: ['#348f4e', '#57ad53', '#8acb59'], blossom: '#ffe083',
    path: '#d3bb90', grass: '#528f4c', petal: '#ffe58b', haze: '#f7f4c4',
  },
  autumn: {
    skyTop: '#6ba8c6', skyBottom: '#f9dcaa', sun: '#ffc775',
    hillFar: '#c6a05a', hillMid: '#ad7b44', hillNear: '#8b6139',
    river: '#5a9cb1', riverLight: '#c5d9c9',
    soil: '#79513a', soilWet: '#4e3628', wall: '#b49a7c', wallDark: '#846b52',
    foliage: ['#c47533', '#e0a43d', '#a9502e'], blossom: '#f4be6a',
    path: '#c6a979', grass: '#a8854a', petal: '#e7a152', haze: '#fbe6bb',
  },
  winter: {
    skyTop: '#7195bd', skyBottom: '#dcecf5', sun: '#eef4ff',
    hillFar: '#b9ccd6', hillMid: '#9fb7c4', hillNear: '#87a5b4',
    river: '#7daec6', riverLight: '#d8ecf3',
    soil: '#6c5a4c', soilWet: '#453a31', wall: '#c3c9c9', wallDark: '#96a1a5',
    foliage: ['#74988b', '#84a99a', '#a3bfb0'], blossom: '#e9f5fb',
    path: '#c9cbc4', grass: '#a8beb4', petal: '#e8f4fa', haze: '#eef7ff',
  },
};

export const LAYOUT = {
  calendar: { x: 18, y: 18, w: 350, h: 168 },
  inventory: { x: 912, y: 18, w: 350, h: 308 },
  orders: { x: 912, y: 336, w: 350, h: 294 },
  strip: { x: 18, y: 648, w: 874, h: 58 },
  gardenerHome: { x: 866, y: 612 },
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(from, to, amount) {
  return from + (to - from) * amount;
}

export function hashRandom(seed) {
  let value = (seed | 0) || 1;
  return () => {
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    return ((value >>> 0) % 100000) / 100000;
  };
}

export function bedRect(row, col) {
  return {
    x: 104 + col * 128 + row * 18,
    y: 344 + row * 72,
    w: 116,
    h: 46,
  };
}

export function bedAtPoint(x, y) {
  for (let row = 0; row < TERRACE_COUNT; row += 1) {
    for (let col = 0; col < BEDS_PER_TERRACE; col += 1) {
      const rect = bedRect(row, col);
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y - 12 && y <= rect.y + rect.h + 8) {
        return { row, col };
      }
    }
  }
  return null;
}

export function inRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function seasonPalette(seasonKey) {
  return SEASON_PALETTES[seasonKey] ?? SEASON_PALETTES.spring;
}

export function seasonAt(day) {
  const index = Math.floor(((day - 1) % YEAR_LENGTH) / DAYS_PER_SEASON);
  return SEASONS[clamp(index, 0, 3)];
}
