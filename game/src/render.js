// Renders the complete garden scene each frame from game state (no retained sprites).

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, TERRACE_COUNT, BEDS_PER_TERRACE,
  bedRect, seasonPalette, seasonAt as seasonAtDay, clamp,
} from './config.js';
import { cropById, drawCrop } from './crops.js';
import { stageOfBed, moistureLabel } from './soil.js';
import { companionEffects, listActiveCompanions } from './companions.js';
import { drawText, fillRoundRect, roundRectPath, drawSky, drawHillsAndRiver, drawFence,
  drawTerraceWall, drawPath, drawShed, drawGardener, drawCaterpillar, drawHeart,
  drawSparkle, drawWeatherEffects, drawAmbientParticles, drawMoistureMeter } from './art.js';

function mixHex(from, to, amount) {
  const parse = (hex) => [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
  const first = parse(from);
  const second = parse(to);
  const channel = (index) => Math.round(first[index] + (second[index] - first[index]) * clamp(amount, 0, 1));
  return `rgb(${channel(0)},${channel(1)},${channel(2)})`;
}

export class GardenRenderer {
  constructor(ctx, state) {
    this.ctx = ctx;
    this.state = state;
  }

  render(time) {
    const ctx = this.ctx;
    const state = this.state;
    const season = seasonAtDay(state.calendar.day);
    const palette = seasonPalette(season.key);

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawSky(ctx, palette, time, season.key);
    drawHillsAndRiver(ctx, palette, season.key, time);
    drawFence(ctx, palette);
    ctx.fillStyle = palette.grass;
    ctx.beginPath();
    ctx.moveTo(0, 344);
    ctx.bezierCurveTo(260, 336, 490, 350, 720, 342);
    ctx.bezierCurveTo(950, 334, 1120, 350, 1280, 340);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    drawShed(ctx, 62, 332, palette, season.key);
    drawPath(ctx, palette);

    for (let row = 0; row < TERRACE_COUNT; row += 1) drawTerraceWall(ctx, palette, row);
    this.drawCompanionLinks(palette, time);
    for (const bed of state.beds) this.drawBed(bed, palette, time);

    if (season.key === 'winter') this.drawSnowCaps(palette);

    const watering = state.effect.watering > 0.02;
    drawGardener(ctx, {
      x: state.effect.gardenerX,
      y: state.effect.gardenerY,
      watering,
      time,
      seasonKey: season.key,
    });

    drawAmbientParticles(ctx, season.key, time);
    drawWeatherEffects(ctx, state.weather, time);
    this.drawDayFlash();
  }

  drawDayFlash() {
    const flash = this.state.dayFlash;
    if (flash <= 0) return;
    this.ctx.fillStyle = `rgba(255,248,205,${Math.min(0.28, flash * 0.22)})`;
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  drawSnowCaps(palette) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(246,252,255,0.92)';
    for (let row = 0; row < TERRACE_COUNT; row += 1) {
      const y = 388 + row * 72;
      for (let index = 0; index < 20; index += 1) {
        const x = 84 + row * 9 + index * 52;
        if (x > 1215) break;
        ctx.beginPath();
        ctx.ellipse(x + 23, y + 2, 24, 4, 0, Math.PI, 0);
        ctx.fill();
      }
      for (let col = 0; col < BEDS_PER_TERRACE; col += 1) {
        const rect = bedRect(row, col);
        ctx.beginPath();
        ctx.ellipse(rect.x + rect.w / 2, rect.y + 2, rect.w * 0.4, 4, 0, Math.PI, 0);
        ctx.fill();
      }
    }
    void palette;
  }

  drawBed(bed, palette, time) {
    const ctx = this.ctx;
    const rect = bedRect(bed.row, bed.col);
    const { x, y, w, h } = rect;
    const crop = cropById(bed.cropId);
    const hovered = this.state.effect.hoverBed
      && this.state.effect.hoverBed.row === bed.row
      && this.state.effect.hoverBed.col === bed.col;

    ctx.fillStyle = 'rgba(16,34,26,0.26)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + 3, w * 0.48, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + 7, y);
    ctx.lineTo(x + w - 7, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = mixHex(palette.soil, palette.soilWet, bed.moisture);
    ctx.fill();
    ctx.strokeStyle = hovered ? '#fff3a8' : palette.wallDark;
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(38,24,16,0.28)';
    ctx.lineWidth = 2;
    for (let furrow = 1; furrow <= 3; furrow += 1) {
      const lineY = y + furrow * 10;
      ctx.beginPath();
      ctx.moveTo(x + 9, lineY);
      ctx.quadraticCurveTo(x + w / 2, lineY + 3, x + w - 9, lineY);
      ctx.stroke();
    }
    if (bed.moisture > 0.65) {
      ctx.fillStyle = 'rgba(150,230,245,0.14)';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.55, w * 0.4, h * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (crop) {
      const stage = stageOfBed(bed);
      if (stage === 4) {
        ctx.fillStyle = 'rgba(255,224,112,0.24)';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + 18, 27, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      if (bed.wilted) ctx.globalAlpha = 0.55;
      ctx.translate(x + w / 2, y + 34);
      drawCrop(ctx, crop, stage, 0.82, time + bed.row * 300 + bed.col * 90);
      ctx.restore();
      if (bed.wilted) {
        drawText(ctx, 'WILT', x + w / 2, y + 10, { size: 9, color: '#ffd0b8', align: 'center', stroke: '#6e3528', strokeWidth: 2 });
      }
      if (stage === 4) {
        drawSparkle(ctx, x + 15, y + 9, 4, '#fff1a8');
        drawSparkle(ctx, x + w - 15, y + 17, 3, '#fff1a8');
      }
      this.drawCompanionBadge(bed, x, y, w, time);
    }

    drawMoistureMeter(ctx, x + 8, y + h - 10, bed.moisture);
    if (bed.moisture < 0.18) {
      drawText(ctx, '!', x + 44, y + h - 8, { size: 11, color: '#ffe0b0', align: 'center', stroke: '#8b3d2c', strokeWidth: 2 });
    }
    if (bed.pest) drawCaterpillar(ctx, x + w * 0.76, y + 17, time);

    if (hovered && crop) {
      const stage = stageOfBed(bed);
      const label = stage === 4 ? 'RIPE · CLICK TO HARVEST' : `${crop.name.toUpperCase()} · ${moistureLabel(bed.moisture)}`;
      fillRoundRect(ctx, x - 20, y - 24, 158, 19, 8, 'rgba(14,34,34,0.9)', '#ffe6a0', 1);
      drawText(ctx, label, x + 59, y - 15, { size: 10, color: '#fff6cc', align: 'center' });
    }
  }

  drawCompanionBadge(bed, x, y, width, time) {
    const effects = companionEffects(this.state.beds, bed.row, bed.col);
    if (!effects.good.length) return;
    const ctx = this.ctx;
    const pulse = 1 + Math.sin(time * 0.005 + bed.col) * 0.12;
    const centerX = x + width - 5;
    const centerY = y + 8;
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(pulse, pulse);
    fillRoundRect(ctx, -18, -9, 36, 17, 8, 'rgba(30,88,62,0.92)', '#93e9b1', 1.5);
    drawText(ctx, '+1', -5, 0, { size: 10, color: '#eaffd7', align: 'center' });
    drawHeart(ctx, 11, -1, 9, '#ff8fb0');
    ctx.restore();
  }

  drawCompanionLinks(palette, time) {
    const ctx = this.ctx;
    const pairs = listActiveCompanions(this.state.beds);
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,220,145,0.58)';
    for (const pair of pairs.slice(0, 7)) {
      const first = bedRect(pair.originRow, pair.originCol);
      const otherRect = bedRect(pair.row, pair.col);
      const midX = (first.x + otherRect.x) / 2 + first.w / 2;
      const midY = (first.y + otherRect.y) / 2 + 12;
      ctx.beginPath();
      ctx.moveTo(first.x + first.w / 2, first.y + 18);
      ctx.lineTo(otherRect.x + otherRect.w / 2, otherRect.y + 18);
      ctx.stroke();
      drawHeart(ctx, midX, midY + Math.sin(time * 0.004 + midX) * 2, 10, '#ff9dba');
      if (pairs.indexOf(pair) < 3) {
        fillRoundRect(ctx, midX - 52, midY - 20, 104, 14, 7, 'rgba(18,54,44,0.86)', '#9ce4b7', 1);
        drawText(ctx, pair.name, midX, midY - 13, { size: 8, color: '#e7ffe4', align: 'center' });
      }
    }
    ctx.restore();
    void palette;
  }
}
