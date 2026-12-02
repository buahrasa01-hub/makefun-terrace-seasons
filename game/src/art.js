// Pure canvas illustration helpers. Every pixel of scenery is drawn here in code.

import { clamp, seasonPalette } from './config.js';

export function roundRectPath(ctx, x, y, width, height, radius = 8) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, width, height, radius, fill, stroke = null, lineWidth = 1) {
  roundRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawText(ctx, text, x, y, options = {}) {
  const {
    size = 14, color = '#fff', weight = 'bold', align = 'left',
    stroke = null, strokeWidth = 3, font = '"Trebuchet MS", Verdana, sans-serif',
  } = options;
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawSky(ctx, palette, time, seasonKey) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 330);
  gradient.addColorStop(0, palette.skyTop);
  gradient.addColorStop(0.72, palette.skyBottom);
  gradient.addColorStop(1, palette.haze);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 360);

  const sunX = 1035;
  const sunY = seasonKey === 'winter' ? 92 : 76;
  ctx.fillStyle = palette.sun;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  for (let index = 0; index < 5; index += 1) {
    const drift = (time * 0.006 + index * 277) % 1440;
    drawCloud(ctx, drift - 90, 44 + (index % 3) * 48, 0.7 + (index % 2) * 0.35, seasonKey === 'winter' ? '#f3fbff' : '#ffffff');
  }
  for (let index = 0; index < 3; index += 1) {
    const birdX = ((time * 0.012 + index * 390) % 1380) - 50;
    drawBird(ctx, birdX, 118 + index * 24, 1 + index * 0.15, palette);
  }
}

export function drawCloud(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, 12, 44, 15, 0, 0, Math.PI * 2);
  ctx.ellipse(-25, 5, 24, 18, 0, 0, Math.PI * 2);
  ctx.ellipse(4, -3, 30, 21, 0, 0, Math.PI * 2);
  ctx.ellipse(30, 7, 24, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawBird(ctx, x, y, scale, palette) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = palette.hillNear;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const flap = Math.sin(x * 0.05) * 3;
  ctx.beginPath();
  ctx.moveTo(-10, flap);
  ctx.quadraticCurveTo(-4, -5, 0, 0);
  ctx.quadraticCurveTo(4, -5, 10, -flap);
  ctx.stroke();
  ctx.restore();
}

export function drawHillsAndRiver(ctx, palette, seasonKey, time) {
  ctx.fillStyle = palette.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 268);
  ctx.bezierCurveTo(150, 196, 260, 240, 390, 218);
  ctx.bezierCurveTo(540, 190, 650, 256, 790, 220);
  ctx.bezierCurveTo(950, 180, 1100, 235, 1280, 206);
  ctx.lineTo(1280, 380);
  ctx.lineTo(0, 380);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.hillMid;
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.bezierCurveTo(180, 260, 330, 296, 480, 268);
  ctx.bezierCurveTo(640, 240, 780, 304, 940, 272);
  ctx.bezierCurveTo(1080, 244, 1190, 288, 1280, 266);
  ctx.lineTo(1280, 392);
  ctx.lineTo(0, 392);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.river;
  ctx.beginPath();
  ctx.moveTo(0, 332);
  ctx.bezierCurveTo(260, 318, 430, 350, 680, 330);
  ctx.bezierCurveTo(900, 312, 1080, 348, 1280, 326);
  ctx.lineTo(1280, 392);
  ctx.bezierCurveTo(1020, 382, 840, 372, 640, 380);
  ctx.bezierCurveTo(420, 390, 180, 372, 0, 386);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = palette.riverLight;
  ctx.lineWidth = 2;
  for (let index = 0; index < 15; index += 1) {
    const y = 338 + (index % 5) * 9;
    const x = ((index * 173 + time * 0.02) % 1400) - 80;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 36 + (index % 3) * 14, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (let index = 0; index < 9; index += 1) {
    const x = 70 + index * 145;
    drawTree(ctx, x, 300 + (index % 2) * 10, 0.55 + (index % 3) * 0.1, palette, seasonKey, index);
  }
}

export function drawTree(ctx, x, groundY, scale, palette, seasonKey, seed = 0) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#6e5140';
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.lineTo(-4, -38);
  ctx.lineTo(4, -38);
  ctx.lineTo(6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#513a2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(-15, -32);
  ctx.moveTo(1, -20);
  ctx.lineTo(14, -39);
  ctx.stroke();
  const colors = palette.foliage;
  const blobs = [[-17, -44, 16], [4, -54, 19], [20, -43, 15], [-3, -38, 17]];
  blobs.forEach(([bx, by, radius], index) => {
    ctx.fillStyle = colors[index % colors.length];
    ctx.beginPath();
    ctx.arc(bx, by, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  if (seasonKey === 'spring') {
    for (let index = 0; index < 6; index += 1) {
      ctx.fillStyle = palette.blossom;
      ctx.beginPath();
      ctx.arc(-20 + ((index * 17 + seed * 7) % 42), -46 - ((index * 13) % 18), 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (seasonKey === 'winter') {
    ctx.fillStyle = '#f2fbff';
    blobs.forEach(([bx, by, radius]) => {
      ctx.beginPath();
      ctx.ellipse(bx, by - radius * 0.55, radius * 0.75, radius * 0.28, 0, Math.PI, 0);
      ctx.fill();
    });
  }
  ctx.restore();
}

export function drawFence(ctx, palette) {
  ctx.save();
  ctx.strokeStyle = palette.wall;
  ctx.lineWidth = 5;
  for (let x = 12; x < 1270; x += 54) {
    ctx.fillStyle = x % 108 === 12 ? '#d6c3a2' : '#bda886';
    roundRectPath(ctx, x, 286, 10, 58, 3);
    ctx.fill();
    ctx.strokeStyle = palette.wallDark;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = '#d1bd99';
  ctx.fillRect(0, 300, 1280, 7);
  ctx.fillRect(0, 326, 1280, 7);
  ctx.restore();
}

export function drawTerraceWall(ctx, palette, row) {
  const y = 388 + row * 72;
  ctx.fillStyle = palette.wallDark;
  ctx.fillRect(74 + row * 9, y, 1160 - row * 18, 25);
  ctx.fillStyle = palette.wall;
  for (let index = 0; index < 22; index += 1) {
    const x = 80 + row * 9 + index * 52 + (index % 2 ? 6 : 0);
    if (x > 1225) break;
    fillRoundRect(ctx, x, y + 2, 46, 19, 4, index % 3 === 0 ? '#cfbda0' : palette.wall, palette.wallDark, 1);
  }
  ctx.fillStyle = 'rgba(24,44,30,0.18)';
  ctx.fillRect(74 + row * 9, y + 23, 1160 - row * 18, 4);
}

export function drawPath(ctx, palette) {
  ctx.fillStyle = palette.path;
  ctx.beginPath();
  ctx.moveTo(0, 636);
  ctx.bezierCurveTo(240, 608, 460, 650, 700, 628);
  ctx.bezierCurveTo(930, 606, 1120, 644, 1280, 620);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(94,74,50,0.25)';
  ctx.lineWidth = 2;
  for (let index = 0; index < 12; index += 1) {
    const x = index * 110 + 20;
    ctx.beginPath();
    ctx.moveTo(x, 660 + (index % 3) * 8);
    ctx.lineTo(x + 38, 656 + (index % 3) * 8);
    ctx.stroke();
  }
}

export function drawShed(ctx, x, y, palette, seasonKey) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#7b5038';
  ctx.fillRect(-58, -62, 116, 62);
  ctx.fillStyle = seasonKey === 'winter' ? '#e9f4fa' : '#a45b3c';
  ctx.beginPath();
  ctx.moveTo(-70, -62);
  ctx.lineTo(0, -100);
  ctx.lineTo(70, -62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4f6f66';
  ctx.fillRect(-16, -47, 34, 47);
  ctx.strokeStyle = '#d7c9a0';
  ctx.lineWidth = 2;
  ctx.strokeRect(-16, -47, 34, 47);
  ctx.beginPath();
  ctx.moveTo(-16, -47);
  ctx.lineTo(18, 0);
  ctx.moveTo(18, -47);
  ctx.lineTo(-16, 0);
  ctx.stroke();
  ctx.fillStyle = '#ebcf87';
  ctx.beginPath();
  ctx.arc(38, -30, 8, 0, Math.PI * 2);
  ctx.fill();
  if (seasonKey === 'winter') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-70, -62);
    ctx.lineTo(0, -100);
    ctx.lineTo(70, -62);
    ctx.lineTo(58, -62);
    ctx.lineTo(0, -91);
    ctx.lineTo(-58, -62);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawDroplet(ctx, x, y, size, color = '#8fdcff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.85, 0, 0, size);
  ctx.quadraticCurveTo(-size * 0.85, 0, 0, -size);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(-size * 0.25, -size * 0.1, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSparkle(ctx, x, y, size, color = '#ffe680') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.28, -size * 0.28);
  ctx.lineTo(size, 0);
  ctx.lineTo(size * 0.28, size * 0.28);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.28, size * 0.28);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-size * 0.28, -size * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHeart(ctx, x, y, size, color = '#ff779d') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-14, -3, -9, -13, 0, -6);
  ctx.bezierCurveTo(9, -13, 14, -3, 0, 6);
  ctx.fill();
  ctx.restore();
}

export function drawCaterpillar(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 0.006) * 1.5);
  for (let index = 3; index >= 0; index -= 1) {
    ctx.fillStyle = index % 2 ? '#8fbc4b' : '#6fa03c';
    ctx.beginPath();
    ctx.arc(-index * 6, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#568a34';
  ctx.beginPath();
  ctx.arc(8, -2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(10, -4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#242';
  ctx.beginPath();
  ctx.arc(10.5, -4, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#568a34';
  ctx.beginPath();
  ctx.moveTo(12, -7);
  ctx.lineTo(16, -11);
  ctx.stroke();
  ctx.restore();
}

export function drawWateringCan(ctx, x, y, scale, watering, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(watering ? -0.32 : 0.04);

  ctx.strokeStyle = '#3f8f9c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(4, -12, 13, -1.3, 1.5);
  ctx.stroke();

  ctx.fillStyle = watering ? '#4ec2cf' : '#3fa9bd';
  roundRectPath(ctx, -14, -18, 29, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2b8698';
  ctx.fillRect(-14, -6, 29, 5);
  ctx.fillStyle = '#77dce3';
  roundRectPath(ctx, -12, -17, 25, 5, 2);
  ctx.fill();

  ctx.fillStyle = '#3fa9bd';
  ctx.beginPath();
  ctx.moveTo(-13, -13);
  ctx.lineTo(-31, -20);
  ctx.lineTo(-28, -13);
  ctx.lineTo(-13, -5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b8698';
  ctx.beginPath();
  ctx.ellipse(-32, -19, 6, 4, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#95e6e6';
  ctx.lineWidth = 1;
  for (let index = -1; index <= 1; index += 1) {
    ctx.beginPath();
    ctx.moveTo(-36, -20 + index * 1.5);
    ctx.lineTo(-30, -20 + index * 1.2);
    ctx.stroke();
  }
  ctx.restore();

  if (watering) {
    for (let index = 0; index < 9; index += 1) {
      const phase = ((time * 0.0035 + index * 0.17) % 1);
      const dropX = x - 34 - phase * 18;
      const dropY = y - 17 + phase * 72 + Math.sin(index) * 3;
      drawDroplet(ctx, dropX, dropY, 3.2, '#a6ecff');
    }
  }
}

export function drawGardener(ctx, options) {
  const { x, y, watering, time, seasonKey = 'spring' } = options;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(20,40,32,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const step = watering ? Math.sin(time * 0.008) * 2 : 0;
  ctx.strokeStyle = '#374960';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -18);
  ctx.lineTo(-8 + step, -2);
  ctx.moveTo(7, -18);
  ctx.lineTo(10 - step, -2);
  ctx.stroke();
  ctx.fillStyle = '#4a382b';
  roundRectPath(ctx, -15 + step, -5, 13, 7, 3);
  ctx.fill();
  roundRectPath(ctx, 5 - step, -5, 13, 7, 3);
  ctx.fill();

  ctx.fillStyle = '#2f8d7d';
  roundRectPath(ctx, -16, -49, 32, 34, 9);
  ctx.fill();
  ctx.fillStyle = '#247066';
  ctx.fillRect(-16, -29, 32, 5);
  ctx.fillStyle = '#f2c98a';
  ctx.beginPath();
  ctx.arc(0, -59, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3e2c';
  ctx.beginPath();
  ctx.arc(-4, -61, 1.5, 0, Math.PI * 2);
  ctx.arc(5, -61, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9c6b45';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(1, -55, 4, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.fillStyle = seasonKey === 'winter' ? '#c6a06d' : '#e5c37d';
  ctx.beginPath();
  ctx.ellipse(0, -70, 23, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -74, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a86f45';
  ctx.fillRect(-14, -72, 28, 3);

  ctx.strokeStyle = '#f2c98a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-12, -43);
  ctx.lineTo(-21, -30);
  ctx.moveTo(13, -43);
  ctx.lineTo(24, watering ? -36 : -30);
  ctx.stroke();

  drawWateringCan(ctx, 27, watering ? -34 : -28, 1.05, watering, time);

  if (watering) {
    drawSparkle(ctx, -24, -37, 4, '#b9f0ff');
  }
  ctx.restore();
}

export function drawWeatherEffects(ctx, weather, time) {
  if (weather.key === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(190,235,255,0.62)';
    ctx.lineWidth = 1.6;
    for (let index = 0; index < 95; index += 1) {
      const x = (index * 137 + time * 0.32) % 1300;
      const y = (index * 83 + time * 0.75) % 760;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 14);
      ctx.stroke();
    }
    ctx.restore();
  } else if (weather.key === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    for (let index = 0; index < 58; index += 1) {
      const x = (index * 191 + Math.sin(time * 0.001 + index) * 22) % 1280;
      const y = (index * 97 + time * 0.035) % 720;
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + (index % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather.key === 'drought') {
    ctx.fillStyle = 'rgba(255,196,92,0.12)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.strokeStyle = 'rgba(255,236,180,0.35)';
    for (let index = 0; index < 10; index += 1) {
      const x = 120 + index * 116;
      const y = 420 + Math.sin(time * 0.003 + index) * 8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 12, y - 8, x + 24, y);
      ctx.stroke();
    }
  }
}

export function drawAmbientParticles(ctx, seasonKey, time) {
  ctx.save();
  if (seasonKey === 'spring') {
    for (let index = 0; index < 38; index += 1) {
      const x = (index * 173 + Math.sin(time * 0.001 + index) * 34 + time * 0.014) % 1280;
      const y = 330 + ((index * 71 + time * 0.02) % 320);
      ctx.fillStyle = '#f7bdd4';
      ctx.beginPath();
      ctx.ellipse(x, y, 3, 2, index, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (seasonKey === 'summer') {
    for (let index = 0; index < 30; index += 1) {
      const x = 100 + (index * 211 + Math.sin(time * 0.002 + index) * 28) % 1100;
      const y = 360 + (index * 53 + Math.cos(time * 0.0015 + index) * 18) % 270;
      ctx.fillStyle = 'rgba(255,244,160,0.8)';
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (seasonKey === 'autumn') {
    for (let index = 0; index < 32; index += 1) {
      const x = (index * 197 + time * 0.024) % 1280;
      const y = 250 + ((index * 67 + time * 0.018) % 430);
      ctx.fillStyle = index % 2 ? '#d88a3a' : '#e9b75a';
      ctx.beginPath();
      ctx.ellipse(x, y, 4, 2.4, time * 0.002 + index, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let index = 0; index < 22; index += 1) {
      const x = (index * 229 + Math.sin(time * 0.001 + index) * 16) % 1280;
      const y = 300 + (index * 89) % 370;
      drawSparkle(ctx, x, y, 2.4, 'rgba(235,250,255,0.8)');
    }
  }
  ctx.restore();
}

export function seasonBanner(ctx, season, x, y) {
  const palette = seasonPalette(season.key);
  fillRoundRect(ctx, x, y, 184, 32, 16, 'rgba(12,34,36,0.78)', palette.accent, 2);
  drawText(ctx, `${season.name.toUpperCase()} · ${season.symbol}`, x + 92, y + 17, { size: 13, color: palette.soft, align: 'center' });
}

export function healthColor(moisture) {
  if (moisture >= 0.65) return '#53c8e8';
  if (moisture >= 0.35) return '#8fd7e2';
  if (moisture >= 0.18) return '#e6bd7a';
  return '#d77a65';
}

export function drawMoistureMeter(ctx, x, y, moisture) {
  fillRoundRect(ctx, x, y, 30, 7, 3, 'rgba(30,26,20,0.6)');
  fillRoundRect(ctx, x + 1, y + 1, 28 * clamp(moisture, 0, 1), 5, 2, healthColor(moisture));
  drawDroplet(ctx, x - 5, y + 3, 3.4, healthColor(moisture));
}
