// Named companion-planting adjacencies: glowing good pairs and punishing bad neighbors.

export const GOOD_PAIRS = [
  { ids: ['sunmelon', 'violetbean'], name: 'POLLINATOR PACT', bonus: 1.35, detail: '+35% growth · +1 yield' },
  { ids: ['moonlettuce', 'frostpea'], name: 'COOL ROOTS', bonus: 1.3, detail: '+30% growth · +1 yield' },
  { ids: ['goldenrice', 'honeypumpkin'], name: 'GOLDEN FIELD', bonus: 1.3, detail: '+30% growth · +1 yield' },
  { ids: ['emberpepper', 'berrylantern'], name: 'LANTERN HEAT', bonus: 1.35, detail: '+35% growth · +1 yield' },
  { ids: ['sunmelon', 'goldenrice'], name: 'SUNDOWN GRAIN', bonus: 1.25, detail: '+25% growth' },
];

export const BAD_PAIRS = [
  { ids: ['goldenrice', 'violetbean'], name: 'SHADE RIVALRY', penalty: 0.72, detail: '-28% growth' },
  { ids: ['sunmelon', 'moonlettuce'], name: 'CROWDING', penalty: 0.78, detail: '-22% growth' },
  { ids: ['frostpea', 'emberpepper'], name: 'CHILL CLASH', penalty: 0.74, detail: '-26% growth' },
];

function neighborCoords(row, col) {
  return [
    [row, col - 1], [row, col + 1], [row - 1, col], [row + 1, col],
  ];
}

export function companionEffects(beds, row, col) {
  const bed = beds.find((entry) => entry.row === row && entry.col === col);
  if (!bed?.cropId) return { good: [], bad: [], multiplier: 1, yieldBonus: 0 };
  const good = [];
  const bad = [];
  let multiplier = 1;
  let yieldBonus = 0;
  for (const [neighborRow, neighborCol] of neighborCoords(row, col)) {
    const neighbor = beds.find((entry) => entry.row === neighborRow && entry.col === neighborCol);
    if (!neighbor?.cropId) continue;
    const pairIds = [bed.cropId, neighbor.cropId];
    const goodMatch = GOOD_PAIRS.find((pair) => pair.ids.every((id) => pairIds.includes(id)));
    const badMatch = BAD_PAIRS.find((pair) => pair.ids.every((id) => pairIds.includes(id)));
    if (goodMatch) {
      good.push({ ...goodMatch, row: neighborRow, col: neighborCol });
      multiplier = Math.max(multiplier, goodMatch.bonus);
      yieldBonus += goodMatch.bonus >= 1.3 ? 1 : 0;
    } else if (badMatch) {
      bad.push({ ...badMatch, row: neighborRow, col: neighborCol });
      multiplier = Math.min(multiplier, badMatch.penalty);
    }
  }
  return { good, bad, multiplier, yieldBonus };
}

export function yieldBonusForBed(beds, bed) {
  return companionEffects(beds, bed.row, bed.col).yieldBonus;
}

export function listActiveCompanions(beds) {
  const seen = new Set();
  const pairs = [];
  for (const bed of beds) {
    if (!bed.cropId) continue;
    for (const effect of companionEffects(beds, bed.row, bed.col).good) {
      const key = [bed.row, bed.col, effect.row, effect.col].sort().join(':');
      if (!seen.has(key)) {
        seen.add(key);
        pairs.push({ ...effect, originRow: bed.row, originCol: bed.col });
      }
    }
  }
  return pairs;
}
