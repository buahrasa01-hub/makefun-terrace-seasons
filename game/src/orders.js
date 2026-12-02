// Market order cards with produce requests, deadlines and bonus coin rewards.

import { cropById, CROPS } from './crops.js';
import { seasonAtDay } from './calendar.js';
import { hashRandom } from './config.js';

let nextOrderId = 1;

export function createOrder(day, random = Math.random, existingIds = []) {
  const season = seasonAtDay(day).key;
  const seasonal = CROPS.filter((crop) => crop.season === season);
  const pool = random() < 0.65 && seasonal.length ? seasonal : CROPS;
  const crop = pool[Math.floor(random() * pool.length)];
  const amount = 2 + Math.floor(random() * 3);
  const reward = Math.round((crop.sellPrice * amount) + 6 + random() * 12);
  const deadline = day + 3 + Math.floor(random() * 4);
  const customerNames = ['River Mill', 'Terrace Cafe', 'Valley School', 'Orchard Inn', 'Harbor Shop'];
  return {
    id: `order-${nextOrderId++}`,
    cropId: crop.id,
    amount,
    reward,
    deadline,
    createdDay: day,
    customer: customerNames[Math.floor(random() * customerNames.length)],
    claimed: false,
  };
}

export function initialOrders(day) {
  const random = hashRandom(day * 104729 + 77);
  return [createOrder(day, random), createOrder(day + 1, random)];
}

export function pruneExpiredOrders(orders, day) {
  const kept = orders.filter((order) => !order.claimed && order.deadline >= day);
  return kept;
}

export function refillOrders(orders, day, random = Math.random) {
  const active = pruneExpiredOrders(orders, day);
  while (active.length < 2) active.push(createOrder(day, random));
  return active.slice(0, 3);
}

export function canFulfillOrder(order, inventory) {
  return (inventory.produce[order.cropId] ?? 0) >= order.amount;
}

export function fulfillOrder(order, inventory) {
  if (order.claimed || !canFulfillOrder(order, inventory)) return null;
  inventory.produce[order.cropId] -= order.amount;
  order.claimed = true;
  inventory.coins += order.reward;
  return { reward: order.reward, crop: cropById(order.cropId), amount: order.amount };
}

export function orderShortfall(order, inventory) {
  return Math.max(0, order.amount - (inventory.produce[order.cropId] ?? 0));
}

export function totalProduce(inventory) {
  return Object.values(inventory.produce).reduce((sum, count) => sum + count, 0);
}
