// All on-screen information panels, tool controls and overlays.

import { CROPS, cropById, drawCropIcon } from './crops.js';
import { LAYOUT, DAYS_PER_SEASON, YEAR_LENGTH, seasonAt as seasonAtDay, inRect, clamp } from './config.js';
import { dayInSeason, yearProgress, seasonSuitabilityLabel } from './calendar.js';
import { orderShortfall } from './orders.js';
import { moistureLabel } from './soil.js';
import { drawText, fillRoundRect, roundRectPath, drawCloud, drawDroplet, drawSparkle } from './art.js';

export const HUD_HITS = {
  water: { x: 28, y: 656, w: 78, h: 42 },
  harvest: { x: 112, y: 656, w: 78, h: 42 },
  nextDay: { x: 196, y: 656, w: 110, h: 42 },
  sellAll: { x: 1160, y: 292, w: 90, h: 26 },
};

export function inventoryRowRect(index) {
  return { x: 912, y: 70 + index * 27, w: 350, h: 27 };
}

export function buySeedRect(index) {
  return { x: 1092, y: 72 + index * 27, w: 30, h: 23 };
}

export function sellCropRect(index) {
  return { x: 1166, y: 72 + index * 27, w: 88, h: 23 };
}

export function orderFillRect(index) {
  return { x: 1158, y: 414 + index * 78, w: 82, h: 24 };
}

export function drawWeatherIcon(ctx, key, x, y, size = 14) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 14;
  ctx.scale(s, s);
  if (key === 'sun' || key === 'drought') {
    ctx.strokeStyle = key === 'drought' ? '#ffb35c' : '#ffe27a';
    ctx.lineWidth = 2;
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 9, Math.sin(angle) * 9);
      ctx.lineTo(Math.cos(angle) * 13, Math.sin(angle) * 13);
      ctx.stroke();
    }
    ctx.fillStyle = key === 'drought' ? '#ff9c4e' : '#ffe27a';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'rain' || key === 'snow' || key === 'cloud') {
    drawCloud(ctx, -5, -8, 0.42, '#dcefff');
    if (key === 'rain') {
      ctx.strokeStyle = '#8fd8ff';
      ctx.lineWidth = 2;
      for (const offset of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(offset, 6);
        ctx.lineTo(offset - 2, 12);
        ctx.stroke();
      }
    }
    if (key === 'snow') {
      ctx.fillStyle = '#ffffff';
      for (const offset of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.arc(offset, 9, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function panel(ctx, rect, title, accent, subtitle = '') {
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, 'rgba(12,32,35,0.9)', 'rgba(190,230,210,0.42)', 2);
  fillRoundRect(ctx, rect.x + 4, rect.y + 4, rect.w - 8, 26, 8, 'rgba(32,74,69,0.85)');
  ctx.fillStyle = accent;
  ctx.fillRect(rect.x + 12, rect.y + 11, 4, 12);
  drawText(ctx, title, rect.x + 24, rect.y + 17, { size: 14, color: '#f1fff1', stroke: 'rgba(0,0,0,0.35)', strokeWidth: 2 });
  if (subtitle) drawText(ctx, subtitle, rect.x + rect.w - 14, rect.y + 17, { size: 11, color: accent, align: 'right' });
}

export class HUD {
  constructor(ctx, state) {
    this.ctx = ctx;
    this.state = state;
  }

  draw(time) {
    this.drawCalendarPanel(time);
    this.drawInventoryPanel(time);
    this.drawOrdersPanel();
    this.drawSystemsStrip();
    this.drawToastsAndPopups();
    if (this.state.overlay === 'title') this.drawTitleOverlay(time);
    if (this.state.overlay === 'end') this.drawEndOverlay(time);
  }

  drawCalendarPanel(time) {
    const ctx = this.ctx;
    const state = this.state;
    const rect = LAYOUT.calendar;
    const season = seasonAtDay(state.calendar.day);
    panel(ctx, rect, 'SEASON CALENDAR', season.accent, `YEAR ${state.calendar.year}`);

    for (let index = 0; index < 4; index += 1) {
      const chip = { x: rect.x + 12 + index * 82, y: rect.y + 36, w: 77, h: 28 };
      const active = season.key === ['spring', 'summer', 'autumn', 'winter'][index];
      fillRoundRect(ctx, chip.x, chip.y, chip.w, chip.h, 7,
        active ? season.accent : 'rgba(255,255,255,0.08)',
        active ? '#fff3c4' : 'rgba(255,255,255,0.2)', active ? 2 : 1);
      drawText(ctx, ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'][index], chip.x + chip.w / 2, chip.y + 10,
        { size: 10, color: active ? '#173826' : '#d7e6dd', align: 'center' });
      drawText(ctx, active ? `DAY ${dayInSeason(state.calendar.day)}` : 'D1—28', chip.x + chip.w / 2, chip.y + 21,
        { size: 9, color: active ? '#25442f' : '#98b6a9', align: 'center' });
    }

    const trackX = rect.x + 14;
    const trackY = rect.y + 76;
    const trackW = rect.w - 28;
    fillRoundRect(ctx, trackX, trackY, trackW, 9, 4, 'rgba(2,18,20,0.7)');
    fillRoundRect(ctx, trackX, trackY, trackW * yearProgress(state.calendar.day), 9, 4, season.accent);
    for (let index = 0; index < YEAR_LENGTH; index += 1) {
      if (index % DAYS_PER_SEASON !== 0 && index % 4 !== 0) continue;
      const x = trackX + (index / (YEAR_LENGTH - 1)) * trackW;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(x, trackY - 2, 1.5, 13);
    }
    const markerX = trackX + (state.calendar.day - 1) / (YEAR_LENGTH - 1) * trackW;
    drawDroplet(ctx, markerX, trackY + 4, 8, '#fff6c6');

    drawText(ctx, `${season.name.toUpperCase()} ${dayInSeason(state.calendar.day)} / ${DAYS_PER_SEASON}`,
      rect.x + 14, rect.y + 108, { size: 19, color: '#fff6d3', stroke: 'rgba(0,0,0,0.4)' });
    drawWeatherIcon(ctx, state.weather.key, rect.x + 227, rect.y + 110, 27);
    drawText(ctx, state.weather.name, rect.x + 250, rect.y + 105, { size: 11, color: '#e9f9ff' });
    drawText(ctx, state.weather.note, rect.x + 250, rect.y + 121, { size: 9, color: '#a9d7d9' });
    drawText(ctx, `FORECAST: ${state.weather.name.toUpperCase()}`, rect.x + 14, rect.y + 137,
      { size: 10, color: season.soft });
    drawText(ctx, `BLOOM · ${season.symbol}`, rect.x + rect.w - 14, rect.y + 137,
      { size: 10, color: season.accent, align: 'right' });
    void time;
  }

  drawInventoryPanel(time) {
    const ctx = this.ctx;
    const state = this.state;
    const rect = LAYOUT.inventory;
    panel(ctx, rect, 'SEED & HARVEST INVENTORY', '#ffe08a', `${state.inventory.coins} COINS`);

    drawText(ctx, 'CROP', rect.x + 38, rect.y + 45, { size: 9, color: '#9fc4b5' });
    drawText(ctx, 'SEED', rect.x + 150, rect.y + 45, { size: 9, color: '#9fc4b5' });
    drawText(ctx, '+', rect.x + 196, rect.y + 45, { size: 9, color: '#9fc4b5', align: 'center' });
    drawText(ctx, 'BASKET', rect.x + 225, rect.y + 45, { size: 9, color: '#9fc4b5' });
    drawText(ctx, 'SELL', rect.x + 301, rect.y + 45, { size: 9, color: '#9fc4b5', align: 'center' });

    CROPS.forEach((crop, index) => {
      const row = inventoryRowRect(index);
      const selected = state.selected.kind === 'seed' && state.selected.cropId === crop.id;
      if (selected) fillRoundRect(ctx, row.x + 4, row.y, row.w - 8, row.h - 2, 6, 'rgba(255,213,99,0.17)', '#ffe08a', 1.5);
      else if (index % 2 === 0) fillRoundRect(ctx, row.x + 4, row.y, row.w - 8, row.h - 2, 6, 'rgba(255,255,255,0.045)');
      drawCropIcon(ctx, crop, row.x + 20, row.y + 17, 0.42, time);
      drawText(ctx, crop.name, row.x + 35, row.y + 10, { size: 12, color: selected ? '#fff1bd' : '#eaf6ec' });
      const season = seasonAtDay(state.calendar.day).key;
      drawText(ctx, seasonSuitabilityLabel(crop.id, season), row.x + 35, row.y + 22,
        { size: 8, color: crop.season === season ? '#9ee7a3' : '#a8bdbe' });
      drawText(ctx, `x${state.inventory.seeds[crop.id]}`, row.x + 138, row.y + 14,
        { size: 13, color: '#dff6e6' });
      fillRoundRect(ctx, buySeedRect(index).x, buySeedRect(index).y, 30, 23, 6,
        'rgba(72,132,101,0.75)', '#a5dcae', 1);
      drawText(ctx, '+4', buySeedRect(index).x + 15, buySeedRect(index).y + 12,
        { size: 11, color: '#eaffdf', align: 'center' });
      const basket = state.inventory.produce[crop.id] ?? 0;
      drawText(ctx, basket ? `x${basket}` : '—', row.x + 213, row.y + 14,
        { size: 13, color: basket ? crop.color : '#718f88' });
      const sell = sellCropRect(index);
      fillRoundRect(ctx, sell.x, sell.y, sell.w, sell.h, 6,
        basket ? 'rgba(190,132,42,0.8)' : 'rgba(80,88,84,0.35)', basket ? '#ffe49a' : 'rgba(180,190,180,0.2)', 1);
      drawText(ctx, basket ? `SELL ${crop.sellPrice * basket}c` : 'SELL', sell.x + sell.w / 2, sell.y + 12,
        { size: 10, color: basket ? '#fff5cd' : '#8ea39b', align: 'center' });
    });

    const toolLabel = state.selected.kind === 'seed'
      ? `${cropById(state.selected.cropId)?.name ?? ''} SEEDS`
      : state.selected.kind === 'water' ? 'WATERING CAN' : 'HARVEST BASKET';
    fillRoundRect(ctx, rect.x + 10, 292, 220, 26, 7, 'rgba(12,50,52,0.8)', '#79cbbd', 1);
    drawText(ctx, `TOOL: ${toolLabel}`, rect.x + 20, 305, { size: 11, color: '#dcfff2' });
    fillRoundRect(ctx, HUD_HITS.sellAll.x, HUD_HITS.sellAll.y, HUD_HITS.sellAll.w, HUD_HITS.sellAll.h, 7,
      'rgba(190,132,42,0.85)', '#ffe49a', 1.5);
    drawText(ctx, 'SELL ALL [S]', HUD_HITS.sellAll.x + 45, 305, { size: 10, color: '#fff5cd', align: 'center' });
  }

  drawOrdersPanel() {
    const ctx = this.ctx;
    const state = this.state;
    const rect = LAYOUT.orders;
    panel(ctx, rect, 'MARKET ORDERS', '#ffb86b', `${state.score.ordersFilled} FILLED`);

    state.orders.slice(0, 3).forEach((order, index) => {
      const card = { x: rect.x + 12, y: 374 + index * 78, w: rect.w - 24, h: 72 };
      const crop = cropById(order.cropId);
      const daysLeft = order.deadline - state.calendar.day;
      const urgent = daysLeft <= 1;
      fillRoundRect(ctx, card.x, card.y, card.w, card.h, 9,
        order.claimed ? 'rgba(40,90,60,0.55)' : urgent ? 'rgba(104,56,44,0.55)' : 'rgba(255,255,255,0.055)',
        urgent ? '#ff9b79' : 'rgba(255,222,160,0.45)', 1.5);
      drawCropIcon(ctx, crop, card.x + 24, card.y + 26, 0.48, state.time);
      drawText(ctx, order.customer.toUpperCase(), card.x + 44, card.y + 13, { size: 11, color: '#fff0cf' });
      drawText(ctx, `${order.amount}x ${crop?.name}  ·  +${order.reward}c`, card.x + 44, card.y + 31,
        { size: 12, color: crop?.color ?? '#fff' });
      drawText(ctx, `DUE ${daysLeft}d`, card.x + card.w - 12, card.y + 13,
        { size: 10, color: urgent ? '#ff9b79' : '#bcd8c6', align: 'right' });

      const have = state.inventory.produce[order.cropId] ?? 0;
      const progress = clamp(have / order.amount, 0, 1);
      fillRoundRect(ctx, card.x + 44, card.y + 46, 196, 9, 4, 'rgba(4,20,22,0.7)');
      fillRoundRect(ctx, card.x + 45, card.y + 47, 194 * progress, 7, 3, progress >= 1 ? '#8ee08d' : '#e6b45d');
      drawText(ctx, `${Math.min(have, order.amount)}/${order.amount}`, card.x + 246, card.y + 51,
        { size: 10, color: '#e5f6e6' });
      const fill = orderFillRect(index);
      fillRoundRect(ctx, fill.x, fill.y, fill.w, fill.h, 7,
        progress >= 1 ? 'rgba(90,170,91,0.9)' : 'rgba(92,100,96,0.4)',
        progress >= 1 ? '#c6ffb6' : 'rgba(190,200,190,0.25)', 1);
      drawText(ctx, progress >= 1 ? 'FILL +' : `NEED ${orderShortfall(order, state.inventory)}`,
        fill.x + fill.w / 2, fill.y + 12, { size: 10, color: '#fffce8', align: 'center' });
    });

    if (!state.orders.length) {
      drawText(ctx, 'No orders · a new one arrives tomorrow', rect.x + rect.w / 2, 440,
        { size: 13, color: '#bdd4c4', align: 'center' });
    }
    drawText(ctx, 'Harvest → fill orders → earn bonus coins', rect.x + rect.w / 2, rect.y + rect.h - 16,
      { size: 10, color: '#d4c79e', align: 'center' });
  }

  drawSystemsStrip() {
    const ctx = this.ctx;
    const state = this.state;
    const rect = LAYOUT.strip;
    fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, 'rgba(10,30,32,0.92)', 'rgba(190,230,210,0.4)', 2);

    const tools = [
      { hit: HUD_HITS.water, label: 'WATER', key: 'W', color: '#8fe4ff', active: state.selected.kind === 'water' },
      { hit: HUD_HITS.harvest, label: 'HARVEST', key: 'H', color: '#ffdd8f', active: state.selected.kind === 'harvest' },
      { hit: HUD_HITS.nextDay, label: 'NEXT DAY', key: 'SPACE', color: '#b9f0a8', active: false },
    ];
    for (const tool of tools) {
      fillRoundRect(ctx, tool.hit.x, tool.hit.y, tool.hit.w, tool.hit.h, 8,
        tool.active ? 'rgba(255,224,138,0.28)' : 'rgba(48,98,92,0.55)', tool.color, tool.active ? 2.5 : 1.5);
      drawText(ctx, tool.label, tool.hit.x + tool.hit.w / 2, tool.hit.y + 15,
        { size: 12, color: '#f3fff1', align: 'center' });
      drawText(ctx, tool.key, tool.hit.x + tool.hit.w / 2, tool.hit.y + 31,
        { size: 9, color: tool.color, align: 'center' });
    }

    const goal = 600;
    const chips = [
      { title: 'SOIL', detail: moistureLabel(state.beds.reduce((sum, bed) => sum + bed.moisture, 0) / state.beds.length), color: '#8fe4ff' },
      { title: 'COMPANIONS', detail: 'ADJACENCY BONUS', color: '#ff9dbb' },
      { title: 'SEASON', detail: seasonAtDay(state.calendar.day).name.toUpperCase(), color: '#ffe08a' },
      { title: 'MARKET', detail: `${state.score.ordersFilled} ORDERS`, color: '#ffb86b' },
      { title: 'WEATHER', detail: state.weather.name.toUpperCase(), color: '#c6e7ff' },
      { title: 'YEAR GOAL', detail: `${state.score.coinsEarned}/${goal}c`, color: '#b9f0a8' },
    ];
    chips.forEach((chip, index) => {
      const x = 318 + index * 92;
      fillRoundRect(ctx, x, rect.y + 8, 88, 42, 7, 'rgba(255,255,255,0.055)', 'rgba(210,245,220,0.18)', 1);
      drawText(ctx, chip.title, x + 44, rect.y + 21, { size: 10, color: chip.color, align: 'center' });
      drawText(ctx, chip.detail.length > 13 ? `${chip.detail.slice(0, 12)}…` : chip.detail,
        x + 44, rect.y + 37, { size: 8, color: '#e0f0e4', align: 'center' });
    });
  }

  drawToastsAndPopups() {
    const ctx = this.ctx;
    this.state.toasts.forEach((toast, index) => {
      const alpha = clamp((toast.expires - this.state.time) * 2, 0, 1);
      ctx.globalAlpha = alpha;
      const width = Math.min(360, 20 + toast.text.length * 7.1);
      fillRoundRect(ctx, 18, 634 - index * 27, width, 23, 8, 'rgba(10,32,34,0.9)', toast.color, 1.5);
      drawText(ctx, toast.text, 30, 646 - index * 27, { size: 11, color: toast.color });
      ctx.globalAlpha = 1;
    });
    for (const popup of this.state.popups) {
      const alpha = clamp((popup.expires - this.state.time) * 2.4, 0, 1);
      ctx.globalAlpha = alpha;
      drawText(ctx, popup.text, popup.x, popup.y,
        { size: 14, color: popup.color, align: 'center', stroke: 'rgba(8,28,26,0.85)', strokeWidth: 4 });
      ctx.globalAlpha = 1;
    }
  }

  drawTitleOverlay(time) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,21,25,0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    fillRoundRect(ctx, 248, 104, 784, 512, 20, 'rgba(10,38,39,0.94)', '#ffe09a', 3);
    fillRoundRect(ctx, 264, 120, 752, 480, 16, 'rgba(18,62,58,0.72)', 'rgba(190,240,200,0.35)', 1);

    for (let index = 0; index < 4; index += 1) {
      const season = ['spring', 'summer', 'autumn', 'winter'][index];
      const color = ['#9ee28d', '#ffd166', '#e59a4e', '#b7e4f4'][index];
      drawCloud(ctx, 360 + index * 180, 174 + Math.sin(time * 0.002 + index) * 3, 0.24, color);
    }

    drawText(ctx, 'TERRACE OF SEASONS', 640, 225,
      { size: 50, color: '#fff2bd', align: 'center', stroke: 'rgba(8,28,24,0.75)', strokeWidth: 7 });
    drawText(ctx, 'A hillside garden above the river valley', 640, 266,
      { size: 17, color: '#c8f0d5', align: 'center' });

    ctx.strokeStyle = 'rgba(255,228,160,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(380, 290);
    ctx.lineTo(900, 290);
    ctx.stroke();

    const lines = [
      'PLANT seeds in the stone terraces. Water with the can in your hand.',
      'ADVANCE days: crops grow, soil dries, seasons and weather change.',
      'HARVEST ripe crops, sell them, and fill timed market orders.',
      'WATCH for companion pairs, wilting soil and clicking caterpillars.',
    ];
    lines.forEach((line, index) => {
      drawSparkle(ctx, 376, 322 + index * 34, 7, ['#9ee28d', '#8fe4ff', '#ffdd8f', '#ff9dbb'][index]);
      drawText(ctx, line, 400, 322 + index * 34, { size: 15, color: '#edf9ea' });
    });

    fillRoundRect(ctx, 425, 486, 430, 52, 14, 'rgba(255,211,104,0.9)', '#fff5ce', 2);
    drawText(ctx, 'CLICK OR PRESS ENTER TO BEGIN', 640, 512,
      { size: 18, color: '#2d4029', align: 'center' });
    drawText(ctx, '1–8 seeds   ·   W water   ·   H harvest   ·   SPACE next day   ·   M mute',
      640, 562, { size: 12, color: '#bddcc7', align: 'center' });
  }

  drawEndOverlay(time) {
    const ctx = this.ctx;
    const stats = this.state.endStats;
    if (!stats) return;
    ctx.fillStyle = 'rgba(4,18,24,0.7)';
    ctx.fillRect(0, 0, 1280, 720);
    fillRoundRect(ctx, 228, 62, 824, 596, 22, 'rgba(10,40,40,0.96)', '#ffe09a', 3);
    fillRoundRect(ctx, 244, 78, 792, 564, 18, 'rgba(24,70,62,0.75)', 'rgba(200,245,205,0.3)', 1);
    drawText(ctx, 'YEAR-END GARDEN REPORT', 640, 126, { size: 27, color: '#fff0bd', align: 'center' });
    drawText(ctx, `YEAR ${stats.year} · FOUR SEASONS COMPLETE`, 640, 158, { size: 13, color: '#c8ecd2', align: 'center' });
    drawText(ctx, stats.rank, 640, 222,
      { size: 42, color: stats.reached ? '#ffdf7c' : '#d7e9dd', align: 'center', stroke: 'rgba(6,26,22,0.7)', strokeWidth: 6 });
    drawText(ctx, stats.reached ? 'The valley goal was met!' : 'The valley goal was just out of reach.',
      640, 262, { size: 15, color: '#e3f4dd', align: 'center' });

    const goalX = 350;
    fillRoundRect(ctx, goalX, 296, 580, 22, 11, 'rgba(4,22,24,0.7)');
    fillRoundRect(ctx, goalX + 2, 298, 576 * clamp(stats.earned / stats.goal, 0, 1), 18, 9, '#ffd06a');
    drawText(ctx, `COINS EARNED ${stats.earned} / ${stats.goal} GOAL`, 640, 307,
      { size: 12, color: '#2f3a24', align: 'center' });

    const cards = [
      ['ORDERS FILLED', stats.ordersFilled, '#ffb86b'],
      ['CROPS HARVESTED', stats.harvested, '#b9efad'],
      ['COINS IN POCKET', stats.coins, '#ffe08a'],
      ['DAYS TENDED', stats.days, '#8fe4ff'],
    ];
    cards.forEach(([label, value, color], index) => {
      const x = 286 + index * 182;
      fillRoundRect(ctx, x, 352, 166, 96, 12, 'rgba(10,30,32,0.75)', color, 1.5);
      drawText(ctx, String(value), x + 83, 385, { size: 30, color, align: 'center' });
      drawText(ctx, label, x + 83, 420, { size: 10, color: '#dceee0', align: 'center' });
    });

    drawText(ctx, 'Every seed has its season. Every season has its reward.', 640, 484,
      { size: 16, color: '#f5f2cf', align: 'center' });
    fillRoundRect(ctx, 430, 522, 420, 54, 14, 'rgba(255,211,104,0.92)', '#fff5ce', 2);
    drawText(ctx, 'CLICK OR PRESS ENTER TO PLANT A NEW YEAR', 640, 549,
      { size: 16, color: '#2d4029', align: 'center' });
    void time;
  }

  hitTest(x, y) {
    const state = this.state;
    if (state.overlay === 'title' || state.overlay === 'end') return { type: 'dismissOverlay' };
    if (inRect(x, y, HUD_HITS.water)) return { type: 'water' };
    if (inRect(x, y, HUD_HITS.harvest)) return { type: 'harvest' };
    if (inRect(x, y, HUD_HITS.nextDay)) return { type: 'nextDay' };
    if (inRect(x, y, HUD_HITS.sellAll)) return { type: 'sellAll' };
    for (let index = 0; index < CROPS.length; index += 1) {
      if (inRect(x, y, buySeedRect(index))) return { type: 'buy', cropId: CROPS[index].id };
      if (inRect(x, y, sellCropRect(index))) return { type: 'sell', cropId: CROPS[index].id };
      if (inRect(x, y, inventoryRowRect(index))) return { type: 'selectSeed', index };
    }
    for (const [index, order] of state.orders.slice(0, 3).entries()) {
      if (inRect(x, y, orderFillRect(index))) return { type: 'fulfill', orderId: order.id };
    }
    for (const rect of [LAYOUT.calendar, LAYOUT.inventory, LAYOUT.orders, LAYOUT.strip]) {
      if (inRect(x, y, rect)) return { type: 'block' };
    }
    return null;
  }
}
