// The eight original crops: economics, season affinity and all stage artwork.

export const CROPS = [
  { id: 'sunmelon', name: 'Sunmelon', seedCost: 4, sellPrice: 14, growthDays: 4, season: 'summer', shape: 'melon', color: '#f6bd44', dark: '#d4752e', leaf: '#4d9c52', blurb: 'Golden summer melon' },
  { id: 'violetbean', name: 'Violet Beans', seedCost: 3, sellPrice: 12, growthDays: 3, season: 'spring', shape: 'pods', color: '#9258cf', dark: '#5c3196', leaf: '#5fa55e', blurb: 'Climbing violet pods' },
  { id: 'emberpepper', name: 'Ember Pepper', seedCost: 5, sellPrice: 17, growthDays: 5, season: 'summer', shape: 'pepper', color: '#e8533a', dark: '#a62f26', leaf: '#508c48', blurb: 'Hot crimson peppers' },
  { id: 'moonlettuce', name: 'Moon Lettuce', seedCost: 3, sellPrice: 11, growthDays: 3, season: 'spring', shape: 'lettuce', color: '#c7e7bb', dark: '#7cba86', leaf: '#6bae73', blurb: 'Pale cool-weather heads' },
  { id: 'goldenrice', name: 'Golden Rice', seedCost: 4, sellPrice: 15, growthDays: 4, season: 'autumn', shape: 'rice', color: '#f2cf63', dark: '#b98c2e', leaf: '#83a85a', blurb: 'Terrace-top grain' },
  { id: 'berrylantern', name: 'Berry Lantern', seedCost: 6, sellPrice: 21, growthDays: 6, season: 'autumn', shape: 'lantern', color: '#e86c9c', dark: '#a63b73', leaf: '#588a61', blurb: 'Glowing rose berries' },
  { id: 'frostpea', name: 'Frost Pea', seedCost: 4, sellPrice: 18, growthDays: 4, season: 'winter', shape: 'pea', color: '#8ccfe4', dark: '#4b8dad', leaf: '#6f9b94', blurb: 'Snow-hardy blue peas' },
  { id: 'honeypumpkin', name: 'Honey Pumpkin', seedCost: 5, sellPrice: 19, growthDays: 5, season: 'autumn', shape: 'pumpkin', color: '#efa13e', dark: '#b96227', leaf: '#5c944c', blurb: 'Heavy orange gourd' },
];

export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Budding', 'Ripe'];

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

export function stageForGrowth(growth, crop) {
  if (growth <= 0) return 0;
  const fraction = growth / crop.growthDays;
  if (fraction < 0.24) return 1;
  if (fraction < 0.5) return 2;
  if (fraction < 0.86) return 3;
  return 4;
}

export function stageName(stage) {
  return STAGE_NAMES[Math.max(0, Math.min(4, stage))];
}

function leafPair(ctx, crop, scale) {
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(-9 * scale, -8 * scale, 9 * scale, 4 * scale, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(9 * scale, -9 * scale, 9 * scale, 4 * scale, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(24,62,34,0.35)';
  ctx.lineWidth = 1 * scale;
  ctx.beginPath();
  ctx.moveTo(-3 * scale, -2 * scale);
  ctx.lineTo(-14 * scale, -9 * scale);
  ctx.moveTo(3 * scale, -3 * scale);
  ctx.lineTo(14 * scale, -10 * scale);
  ctx.stroke();
}

function stem(ctx, crop, height, scale) {
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(2 * scale, -height * 0.5, 0, -height);
  ctx.stroke();
}

function drawSeed(ctx, crop) {
  ctx.fillStyle = '#6d4b34';
  ctx.beginPath();
  ctx.ellipse(0, -2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.color;
  ctx.beginPath();
  ctx.ellipse(0, -5, 3.5, 2.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawSprout(ctx, crop, scale) {
  stem(ctx, crop, 11 * scale, scale);
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(-6 * scale, -10 * scale, 6 * scale, 3.5 * scale, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6 * scale, -11 * scale, 6 * scale, 3.5 * scale, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawLeafy(ctx, crop, scale) {
  stem(ctx, crop, 16 * scale, scale);
  leafPair(ctx, crop, scale * 0.9);
  ctx.fillStyle = crop.color;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(0, -17 * scale, 6 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawBudding(ctx, crop, scale) {
  stem(ctx, crop, 20 * scale, scale);
  leafPair(ctx, crop, scale);
  ctx.fillStyle = crop.color;
  ctx.beginPath();
  ctx.arc(0, -22 * scale, 5.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(-1.5 * scale, -23.5 * scale, 2 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawFruit(ctx, crop, scale, time) {
  const bob = Math.sin(time * 0.002 + crop.seedCost) * 1.2;
  ctx.save();
  ctx.translate(0, bob);
  switch (crop.shape) {
    case 'melon':
      stem(ctx, crop, 16 * scale, scale);
      leafPair(ctx, crop, scale * 0.8);
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(0, -19 * scale, 10 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = crop.dark;
      ctx.lineWidth = 1.6 * scale;
      for (let index = -1; index <= 1; index += 1) {
        ctx.beginPath();
        ctx.ellipse(0, -19 * scale, 4 * scale + Math.abs(index) * 2 * scale, 10 * scale, index * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    case 'pods':
      stem(ctx, crop, 24 * scale, scale);
      leafPair(ctx, crop, scale * 0.85);
      for (let index = -1; index <= 1; index += 1) {
        ctx.fillStyle = index === 0 ? crop.color : crop.dark;
        ctx.beginPath();
        ctx.ellipse(index * 8 * scale, -24 * scale - Math.abs(index) * 3 * scale, 4 * scale, 9 * scale, index * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'pepper':
      stem(ctx, crop, 18 * scale, scale);
      leafPair(ctx, crop, scale * 0.8);
      for (const side of [-1, 1]) {
        ctx.fillStyle = side < 0 ? crop.color : crop.dark;
        ctx.beginPath();
        ctx.moveTo(side * 5 * scale, -17 * scale);
        ctx.quadraticCurveTo(side * 13 * scale, -22 * scale, side * 7 * scale, -33 * scale);
        ctx.quadraticCurveTo(side * 2 * scale, -24 * scale, side * 5 * scale, -17 * scale);
        ctx.fill();
      }
      break;
    case 'lettuce':
      ctx.fillStyle = crop.dark;
      ctx.beginPath();
      ctx.ellipse(0, -12 * scale, 13 * scale, 11 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
      for (let index = 0; index < 6; index += 1) {
        const angle = (index / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(angle) * 6 * scale, -12 * scale + Math.sin(angle) * 5 * scale, 7 * scale, 6 * scale, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#eef8dc';
      ctx.beginPath();
      ctx.arc(0, -13 * scale, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'rice':
      for (let stalk = -2; stalk <= 2; stalk += 1) {
        const height = (20 + Math.abs(stalk) * -2) * scale;
        ctx.strokeStyle = crop.leaf;
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.moveTo(stalk * 4 * scale, 0);
        ctx.quadraticCurveTo(stalk * 6 * scale, -height * 0.6, stalk * 5 * scale, -height);
        ctx.stroke();
        ctx.fillStyle = crop.color;
        for (let grain = 0; grain < 4; grain += 1) {
          ctx.beginPath();
          ctx.ellipse(stalk * 5 * scale + (grain % 2 ? 3 : -3) * scale, -height + grain * 3 * scale, 2.4 * scale, 3 * scale, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    case 'lantern':
      stem(ctx, crop, 24 * scale, scale);
      leafPair(ctx, crop, scale * 0.7);
      for (const side of [-1, 0, 1]) {
        ctx.strokeStyle = crop.dark;
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        ctx.moveTo(0, -20 * scale);
        ctx.lineTo(side * 9 * scale, -29 * scale);
        ctx.stroke();
        ctx.fillStyle = side === 0 ? crop.color : crop.dark;
        ctx.beginPath();
        ctx.arc(side * 9 * scale, -30 * scale, 5 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,240,255,0.55)';
        ctx.beginPath();
        ctx.arc(side * 9 * scale - 1.5 * scale, -31.5 * scale, 1.6 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'pea':
      stem(ctx, crop, 19 * scale, scale);
      leafPair(ctx, crop, scale * 0.85);
      for (let index = -1; index <= 1; index += 1) {
        ctx.fillStyle = index === 0 ? crop.color : crop.dark;
        ctx.beginPath();
        ctx.ellipse(index * 7 * scale, -21 * scale - (index === 0 ? 4 : 0) * scale, 4 * scale, 8 * scale, index * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e8faff';
        ctx.lineWidth = 0.8 * scale;
        ctx.beginPath();
        ctx.moveTo(index * 7 * scale - 3 * scale, -22 * scale);
        ctx.lineTo(index * 7 * scale + 3 * scale, -22 * scale);
        ctx.stroke();
      }
      break;
    case 'pumpkin':
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10 * scale, -10 * scale, 3 * scale, -13 * scale);
      ctx.stroke();
      leafPair(ctx, crop, scale * 0.7);
      ctx.fillStyle = crop.dark;
      ctx.beginPath();
      ctx.ellipse(0, -15 * scale, 15 * scale, 11 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
      for (const side of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * 7 * scale, -15 * scale, 7 * scale, 11 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#5d7b3a';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(0, -14 * scale);
      ctx.lineTo(1 * scale, -9 * scale);
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

export function drawCrop(ctx, crop, stage, scale = 1, time = 0) {
  if (!crop) return;
  ctx.save();
  if (stage <= 0) {
    drawSeed(ctx, crop);
  } else if (stage === 1) {
    drawSprout(ctx, crop, scale);
  } else if (stage === 2) {
    drawLeafy(ctx, crop, scale);
  } else if (stage === 3) {
    drawBudding(ctx, crop, scale);
  } else {
    drawFruit(ctx, crop, scale, time);
  }
  ctx.restore();
}

export function drawCropIcon(ctx, crop, x, y, scale = 0.65, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  drawCrop(ctx, crop, 4, scale, time);
  ctx.restore();
}
