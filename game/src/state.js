// Central game state and every player-facing action, kept separate from rendering.

import { CROPS, cropById, stageForGrowth } from './crops.js';
import { createBeds, waterBed, plantSeedInBed, bedIndex, harvestBed, changeMoistureForWeather, advanceBedOneDay, stageOfBed } from './soil.js';
import { createCalendar, advanceCalendarDay, seasonAtDay, dayInSeason } from './calendar.js';
import { companionEffects, yieldBonusForBed } from './companions.js';
import { forecastFor, spawnPest, makeWeatherRandom } from './weather.js';
import { initialOrders, refillOrders, fulfillOrder, pruneExpiredOrders } from './orders.js';
import { bedRect, clamp, YEAR_LENGTH } from './config.js';

export function createGameState() {
  const seeds = {};
  const produce = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 4;
    produce[crop.id] = 0;
  }
  const day = 1;
  return {
    calendar: createCalendar(),
    beds: createBeds(),
    inventory: { coins: 28, seeds, produce },
    selected: { kind: 'seed', cropId: CROPS[0].id, index: 0 },
    weather: forecastFor(day, seasonAtDay(day).key),
    orders: initialOrders(day),
    score: { coinsEarned: 0, ordersFilled: 0, harvested: 0, daysWorked: 0 },
    toasts: [],
    popups: [],
    overlay: 'title',
    endStats: null,
    effect: { watering: 0, targetBed: null, gardenerX: 866, gardenerY: 612, walkTo: null, hoverBed: null },
    soundEnabled: true,
    time: 0,
    dayFlash: 0,
    rngSeed: 20261202,
  };
}

export function nextRandom(state) {
  state.rngSeed = (state.rngSeed * 1103515245 + 12345) & 0x7fffffff;
  return state.rngSeed / 0x7fffffff;
}

export function addToast(state, text, color = '#fff4c2') {
  state.toasts.push({ text, color, expires: state.time + 2.8 });
  if (state.toasts.length > 4) state.toasts.shift();
}

export function addPopup(state, x, y, text, color = '#ffe477') {
  state.popups.push({ x, y, text, color, expires: state.time + 1.4 });
}

export function selectSeed(state, index) {
  const crop = CROPS[index];
  if (!crop) return;
  state.selected = { kind: 'seed', cropId: crop.id, index };
  addToast(state, `${crop.name} seeds selected`, crop.color);
}

export function selectTool(state, kind) {
  state.selected = { kind, cropId: state.selected.cropId, index: state.selected.index };
  const label = kind === 'water' ? 'WATERING CAN' : kind === 'harvest' ? 'HARVEST BASKET' : 'SEED POUCH';
  addToast(state, `${label} equipped`, kind === 'water' ? '#9ce7ff' : '#ffe09a');
}

export function buySeed(state, cropId, count = 1) {
  const crop = cropById(cropId);
  if (!crop) return false;
  const cost = crop.seedCost * count;
  if (state.inventory.coins < cost) {
    addToast(state, 'Not enough coins for seeds', '#ff9d8f');
    return false;
  }
  state.inventory.coins -= cost;
  state.inventory.seeds[cropId] += count;
  addToast(state, `Bought ${count} ${crop.name} seed${count > 1 ? 's' : ''} · -${cost}`, '#bff3ae');
  return true;
}

export function plantSeedAt(state, row, col, cropId = state.selected.cropId) {
  const bed = bedIndex(state.beds, row, col);
  const crop = cropById(cropId);
  if (!bed || !crop || bed.cropId) return false;
  if ((state.inventory.seeds[cropId] ?? 0) <= 0) {
    addToast(state, `No ${crop.name} seeds — buy more`, '#ff9d8f');
    return false;
  }
  if (!plantSeedInBed(bed, cropId)) return false;
  state.inventory.seeds[cropId] -= 1;
  const rect = bedRect(row, col);
  addPopup(state, rect.x + rect.w / 2, rect.y - 6, crop.name, crop.color);
  return true;
}

export function waterAt(state, row, col) {
  const bed = bedIndex(state.beds, row, col);
  if (!bed) return false;
  waterBed(bed, 0.42);
  state.effect.watering = 0.85;
  state.effect.targetBed = { row, col };
  state.effect.walkTo = { x: bedRect(row, col).x + 58, y: bedRect(row, col).y + 88 };
  const rect = bedRect(row, col);
  addPopup(state, rect.x + rect.w / 2, rect.y - 8, '+MOISTURE', '#8fe4ff');
  return true;
}

export function harvestAt(state, row, col) {
  const bed = bedIndex(state.beds, row, col);
  if (!bed || stageOfBed(bed) !== 4) return false;
  const cropId = harvestBed(bed);
  if (!cropId) return false;
  const crop = cropById(cropId);
  const bonus = yieldBonusForBed(state.beds, bed);
  const amount = 1 + bonus;
  state.inventory.produce[cropId] += amount;
  state.score.harvested += amount;
  const rect = bedRect(row, col);
  addPopup(state, rect.x + rect.w / 2, rect.y - 8, `+${amount} ${crop.name.toUpperCase()}`, crop.color);
  addToast(state, `${crop.name} harvested · sell in inventory`, crop.color);
  return true;
}

export function sellProduce(state, cropId) {
  const crop = cropById(cropId);
  const count = state.inventory.produce[cropId] ?? 0;
  if (!crop || count <= 0) return false;
  const coins = crop.sellPrice * count;
  state.inventory.produce[cropId] = 0;
  state.inventory.coins += coins;
  state.score.coinsEarned += coins;
  addPopup(state, 1070, 62, `+${coins} COINS`, '#ffe477');
  addToast(state, `Sold ${count} ${crop.name} · +${coins} coins`, '#ffe477');
  return true;
}

export function sellAllProduce(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const amount = state.inventory.produce[crop.id] ?? 0;
    if (amount <= 0) continue;
    total += crop.sellPrice * amount;
    count += amount;
    state.inventory.produce[crop.id] = 0;
  }
  if (!count) {
    addToast(state, 'Harvest something first', '#ff9d8f');
    return false;
  }
  state.inventory.coins += total;
  state.score.coinsEarned += total;
  addPopup(state, 1070, 62, `+${total} COINS`, '#ffe477');
  addToast(state, `Sold ${count} crops · +${total} coins`, '#ffe477');
  return true;
}

export function fulfillSelectedOrder(state, orderId) {
  const order = state.orders.find((entry) => entry.id === orderId);
  if (!order) return false;
  const result = fulfillOrder(order, state.inventory);
  if (!result) {
    addToast(state, 'Not enough produce to fill that order', '#ff9d8f');
    return false;
  }
  state.score.coinsEarned += result.reward;
  state.score.ordersFilled += 1;
  state.orders = pruneExpiredOrders(state.orders, state.calendar.day);
  addPopup(state, 1080, 372, `ORDER +${result.reward}`, '#ffdf7a');
  addToast(state, `Order filled for ${order.customer}! +${result.reward}`, '#ffdf7a');
  return true;
}

export function clickCaterpillar(state, row, col) {
  const bed = bedIndex(state.beds, row, col);
  if (!bed?.pest) return false;
  bed.pest = false;
  addPopup(state, bedRect(row, col).x + 58, bedRect(row, col).y, 'PEST GONE', '#bff3ae');
  addToast(state, 'Caterpillar shooed away', '#bff3ae');
  return true;
}

export function handleBedClick(state, row, col) {
  const bed = bedIndex(state.beds, row, col);
  if (!bed) return 'none';
  if (bed.pest) {
    clickCaterpillar(state, row, col);
    return 'pest';
  }
  if (stageOfBed(bed) === 4) {
    harvestAt(state, row, col);
    return 'harvest';
  }
  if (state.selected.kind === 'water') {
    waterAt(state, row, col);
    return 'water';
  }
  if (state.selected.kind === 'harvest') {
    addToast(state, 'Nothing ripe in that bed', '#ff9d8f');
    return 'empty';
  }
  if (plantSeedAt(state, row, col)) return 'plant';
  return 'empty';
}

export function advanceOneDay(state) {
  if (state.overlay === 'title' || state.overlay === 'end') return false;
  const nextDay = state.calendar.day + 1;
  const season = seasonAtDay(nextDay);
  advanceCalendarDay(state.calendar);
  state.weather = forecastFor(state.calendar.day, season.key);
  state.dayFlash = 1.4;

  let ripened = 0;
  let wilted = 0;
  for (const bed of state.beds) {
    if (bed.cropId) {
      const effects = companionEffects(state.beds, bed.row, bed.col);
      const before = stageOfBed(bed);
      const result = advanceBedOneDay(bed, state.calendar.day, effects.multiplier);
      if (result.ripened || (before < 4 && stageOfBed(bed) === 4)) ripened += 1;
      if (result.wilted) wilted += 1;
      if (effects.good.length && stageOfBed(bed) >= 3) bed.glowUntil = state.time + 3;
    }
    changeMoistureForWeather(bed, state.weather);
  }

  const random = makeWeatherRandom(state.calendar.day * 31 + state.rngSeed);
  const pest = spawnPest(state.beds, season.key, random);
  state.orders = refillOrders(state.orders, state.calendar.day, random);
  state.score.daysWorked += 1;
  addToast(state, `${season.name} ${dayInSeason(state.calendar.day)} · ${state.weather.name} forecast`, '#d8f4ff');
  if (ripened) addToast(state, `${ripened} crop${ripened > 1 ? 's' : ''} ripened!`, '#ffe477');
  if (wilted) addToast(state, `${wilted} bed${wilted > 1 ? 's' : ''} wilting — water!`, '#ff9d8f');
  if (pest) addToast(state, 'A caterpillar appeared — click it!', '#ffb9c8');
  if (state.calendar.day === 1 && state.calendar.year > 1) finishYear(state);
  return true;
}

export function buildYearSummary(state) {
  const earned = state.score.coinsEarned;
  const goal = 600;
  const rank = earned >= 900 ? 'MASTER GARDENER' : earned >= 600 ? 'VALLEY GROWER' : earned >= 350 ? 'PROMISING PLANTING' : 'SEEDLING KEEPER';
  return {
    rank,
    goal,
    reached: earned >= goal,
    earned,
    ordersFilled: state.score.ordersFilled,
    harvested: state.score.harvested,
    coins: state.inventory.coins,
    days: YEAR_LENGTH,
    year: state.calendar.year,
  };
}

export function finishYear(state) {
  state.endStats = buildYearSummary(state);
  state.overlay = 'end';
  addToast(state, `Year ${state.endStats.year} complete — ${state.endStats.rank}`, '#ffe477');
}

export function restartGame(state) {
  const fresh = createGameState();
  Object.assign(state, fresh);
  state.overlay = null;
  state.calendar.day = 1;
  state.calendar.year = 1;
  state.weather = forecastFor(1, 'spring');
  state.orders = initialOrders(1);
  addToast(state, 'A new year begins on the terrace', '#bff3ae');
}

export function updateEffects(state, deltaSeconds) {
  state.time += deltaSeconds;
  state.effect.watering = Math.max(0, state.effect.watering - deltaSeconds);
  state.dayFlash = Math.max(0, state.dayFlash - deltaSeconds);
  state.toasts = state.toasts.filter((toast) => toast.expires > state.time);
  state.popups = state.popups.filter((popup) => popup.expires > state.time);
  for (const popup of state.popups) popup.y -= deltaSeconds * 22;
  if (state.effect.walkTo) {
    const target = state.effect.walkTo;
    const deltaX = target.x - state.effect.gardenerX;
    const deltaY = target.y - state.effect.gardenerY;
    if (Math.abs(deltaX) + Math.abs(deltaY) < 2) {
      state.effect.gardenerX = target.x;
      state.effect.gardenerY = target.y;
      state.effect.walkTo = null;
    } else {
      state.effect.gardenerX += deltaX * Math.min(1, deltaSeconds * 3.4);
      state.effect.gardenerY += deltaY * Math.min(1, deltaSeconds * 3.4);
    }
  } else if (state.effect.watering <= 0) {
    state.effect.gardenerX += (866 - state.effect.gardenerX) * Math.min(1, deltaSeconds * 0.35);
    state.effect.gardenerY += (612 - state.effect.gardenerY) * Math.min(1, deltaSeconds * 0.35);
  }
}

export function cropStageCounts(beds) {
  const counts = [0, 0, 0, 0, 0];
  for (const bed of beds) {
    const stage = stageOfBed(bed);
    if (stage >= 0) counts[stage] += 1;
  }
  return counts;
}

export function growthLabel(bed) {
  const crop = cropById(bed.cropId);
  if (!crop) return 'EMPTY';
  return `${stageForGrowth(bed.growth, crop) === 4 ? 'RIPE' : crop.name} ${Math.round(clamp(bed.growth / crop.growthDays, 0, 1) * 100)}%`;
}
