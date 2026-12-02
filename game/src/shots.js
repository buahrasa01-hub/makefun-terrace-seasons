// Deterministic showcase states. Staging only changes real game state; the normal renderer draws it.

import { CROPS, cropById } from './crops.js';
import { bedIndex, plantSeedInBed } from './soil.js';
import { waterAt, addPopup, buildYearSummary } from './state.js';
import { weatherByKey } from './weather.js';
import { bedRect, hashRandom } from './config.js';

export const SHOT_NAMES = ['start', 'play', 'summer', 'autumn', 'winter', 'end'];

function cropAt(index) {
  return CROPS[((index % CROPS.length) + CROPS.length) % CROPS.length].id;
}

function stageBed(state, row, col, cropId, fraction, moisture = 0.68) {
  const bed = bedIndex(state.beds, row, col);
  const crop = cropById(cropId);
  if (!bed || !crop) return;
  if (!bed.cropId) plantSeedInBed(bed, cropId);
  bed.cropId = cropId;
  bed.growth = crop.growthDays * fraction;
  bed.moisture = moisture;
  bed.wilted = moisture < 0.13;
  bed.glowUntil = state.time + 8;
}

function clearBeds(state) {
  for (const bed of state.beds) {
    bed.cropId = null;
    bed.growth = 0;
    bed.moisture = 0.55;
    bed.pest = false;
    bed.wilted = false;
  }
}

function scatterBeds(state, pattern, random) {
  pattern.forEach((row, rowIndex) => {
    row.forEach((entry, colIndex) => {
      if (!entry) return;
      const [cropIndex, fraction, moisture] = entry;
      stageBed(state, rowIndex, colIndex, cropAt(cropIndex + Math.floor(random() * 1.4)),
        Math.min(1, fraction + (random() - 0.5) * 0.08), moisture ?? 0.6 + random() * 0.3);
    });
  });
}

function setInventory(state, values, coins, earned = 0) {
  state.inventory.coins = coins;
  state.score.coinsEarned = earned;
  for (const crop of CROPS) {
    state.inventory.seeds[crop.id] = 2 + (crop.seedCost % 4);
    state.inventory.produce[crop.id] = values[crop.id] ?? 0;
  }
}

function setOrders(state, firstCropId, firstAmount, secondCropId) {
  const first = state.orders[0];
  const second = state.orders[1];
  if (first) {
    first.cropId = firstCropId;
    first.amount = firstAmount;
    first.reward = cropById(firstCropId).sellPrice * firstAmount + 14;
    first.deadline = state.calendar.day + 2;
    first.customer = 'River Mill';
    first.claimed = false;
  }
  if (second) {
    second.cropId = secondCropId;
    second.amount = 3;
    second.reward = cropById(secondCropId).sellPrice * 3 + 12;
    second.deadline = state.calendar.day + 5;
    second.customer = 'Terrace Cafe';
    second.claimed = false;
  }
}

const SPRING_PATTERN = [
  [[1, 0.18], [0, 1], [1, 0.62], [6, 0.35], null, [3, 1]],
  [[3, 0.42], [1, 0.92], [0, 0.26], [1, 0.1], [3, 0.7], [6, 1]],
  [[4, 0.33], [7, 0.82], [3, 1], [6, 0.58], [1, 0.2], [0, 0.74]],
  [[6, 1], [3, 0.28], [1, 0.65], [0, 0.4], [4, 1], [7, 0.52]],
];

const SUMMER_PATTERN = [
  [[0, 1], [1, 0.6], [2, 1], [0, 0.42], null, [3, 0.8]],
  [[1, 0.28], [2, 0.62], [0, 0.12], [1, 1], [2, 0.34], [7, 0.7]],
  [[4, 0.55], [7, 0.9], [2, 1], [0, 0.75], [1, 0.22], [4, 1]],
  [[0, 0.36], [2, 0.8], [3, 0.4], [7, 1], [6, 0.5], [2, 0.15]],
];

const AUTUMN_PATTERN = [
  [[4, 1], [7, 1], [5, 0.82], [4, 0.45], [7, 0.2], [5, 0.6]],
  [[7, 0.95], [4, 0.7], [5, 0.3], [2, 1], [4, 1], [7, 0.42]],
  [[5, 1], [4, 0.35], [7, 0.72], [1, 0.55], [4, 0.9], [5, 0.18]],
  [[7, 0.62], [5, 0.46], [4, 1], [2, 0.6], [7, 1], [5, 1]],
];

const WINTER_PATTERN = [
  [[6, 1], [3, 0.65], [6, 0.8], [6, 0.28], null, [3, 0.2]],
  [[3, 0.9], [6, 1], [3, 0.35], [6, 0.55], [3, 1], [6, 0.14]],
  [[6, 0.42], [6, 1], [3, 0.7], [6, 0.9], [6, 0.3], [3, 1]],
  [[3, 1], [6, 0.6], [6, 1], [3, 0.25], [6, 0.75], [6, 1]],
];

export function applyShot(state, shotName, seedNumber = 1) {
  if (!SHOT_NAMES.includes(shotName)) return false;
  const random = hashRandom(seedNumber * 92821 + shotName.length * 77);
  clearBeds(state);
  state.overlay = null;
  state.endStats = null;
  state.effect.walkTo = null;
  state.effect.watering = 0;
  state.dayFlash = 0;
  state.popups = [];
  state.toasts = [];

  if (shotName === 'start') {
    state.calendar.day = 6;
    state.calendar.year = 1;
    state.weather = weatherByKey('sun');
    scatterBeds(state, SPRING_PATTERN, random);
    setInventory(state, { violetbean: 2, moonlettuce: 1, sunmelon: 1 }, 32, 18);
    setOrders(state, 'violetbean', 3, 'moonlettuce');
    state.selected = { kind: 'seed', cropId: 'violetbean', index: 1 };
    state.effect.gardenerX = 866;
    state.effect.gardenerY = 612;
    state.overlay = 'title';
    return true;
  }

  if (shotName === 'play') {
    state.calendar.day = 40;
    state.weather = weatherByKey('sun');
    scatterBeds(state, SUMMER_PATTERN, random);
    setInventory(state, { sunmelon: 3, violetbean: 2, emberpepper: 2, goldenrice: 1 }, 148, 322);
    setOrders(state, 'sunmelon', 3, 'emberpepper');
    state.selected = { kind: 'water', cropId: 'sunmelon', index: 0 };
    stageBed(state, 2, 2, 'emberpepper', 1, 0.28);
    waterAt(state, 2, 2);
    state.effect.watering = 12;
    state.effect.walkTo = null;
    const rect = bedRect(2, 2);
    state.effect.gardenerX = rect.x + 132;
    state.effect.gardenerY = rect.y + 64;
    state.effect.targetBed = { row: 2, col: 2 };
    addPopup(state, rect.x + rect.w / 2, rect.y - 6, '+MOISTURE', '#8fe4ff');
    return true;
  }

  if (shotName === 'summer' || shotName === 'autumn') {
    state.calendar.day = shotName === 'summer' ? 46 : 74;
    state.weather = weatherByKey(shotName === 'summer' ? 'sun' : 'cloud');
    scatterBeds(state, shotName === 'summer' ? SUMMER_PATTERN : AUTUMN_PATTERN, random);
    setInventory(state, shotName === 'summer'
      ? { sunmelon: 4, violetbean: 2, emberpepper: 3 }
      : { goldenrice: 3, honeypumpkin: 4, berrylantern: 2 }, 236, 514);
    setOrders(state, shotName === 'summer' ? 'emberpepper' : 'honeypumpkin', 3,
      shotName === 'summer' ? 'sunmelon' : 'goldenrice');
    state.selected = { kind: 'harvest', cropId: 'sunmelon', index: 0 };
    const target = shotName === 'summer' ? { row: 2, col: 2 } : { row: 1, col: 0 };
    const rect = bedRect(target.row, target.col);
    stageBed(state, target.row, target.col, shotName === 'summer' ? 'sunmelon' : 'honeypumpkin', 1, 0.8);
    state.effect.gardenerX = rect.x + 132;
    state.effect.gardenerY = rect.y + 68;
    addPopup(state, rect.x + rect.w / 2, rect.y - 10, '+1 HARVEST', '#ffe477');
    addPopup(state, 1070, 62, '+84 COINS', '#ffe477');
    state.score.harvested = 31;
    state.score.ordersFilled = 4;
    return true;
  }

  if (shotName === 'winter') {
    state.calendar.day = 97;
    state.weather = weatherByKey('snow');
    scatterBeds(state, WINTER_PATTERN, random);
    setInventory(state, { frostpea: 5, moonlettuce: 2, goldenrice: 1 }, 312, 684);
    setOrders(state, 'frostpea', 3, 'moonlettuce');
    state.selected = { kind: 'seed', cropId: 'frostpea', index: 6 };
    state.effect.gardenerX = 866;
    state.effect.gardenerY = 612;
    state.score.ordersFilled = 9;
    state.score.harvested = 58;
    return true;
  }

  state.calendar.day = 112;
  state.calendar.year = 1;
  state.weather = weatherByKey('cloud');
  scatterBeds(state, AUTUMN_PATTERN, random);
  setInventory(state, { goldenrice: 4, honeypumpkin: 3, berrylantern: 2 }, 486, 872);
  setOrders(state, 'honeypumpkin', 3, 'berrylantern');
  state.score = { coinsEarned: 872, ordersFilled: 14, harvested: 91, daysWorked: 111 };
  state.endStats = buildYearSummary(state);
  state.overlay = 'end';
  return true;
}

export function shotQueryFromLocation(search = '') {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  return {
    name: SHOT_NAMES.includes(shot) ? shot : null,
    seed: Number(params.get('seed')) || 1,
  };
}
