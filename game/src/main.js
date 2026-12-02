// Entry point: builds the game state, wires input, and runs the render loop.

import { CANVAS_WIDTH, CANVAS_HEIGHT, bedAtPoint } from './config.js';
import { createGameState, selectSeed, selectTool, handleBedClick, buySeed, sellProduce,
  sellAllProduce, fulfillSelectedOrder, advanceOneDay, updateEffects, restartGame, addToast,
  } from './state.js';
import { isSeedKey, seedIndexFromKey, InputController } from './input.js';
import { GardenAudio } from './audio.js';
import { GardenRenderer } from './render.js';
import { HUD } from './hud.js';
import { shotQueryFromLocation, applyShot } from './shots.js';

const canvas = document.getElementById('garden');
const context = canvas.getContext('2d');
const state = createGameState();
const shot = shotQueryFromLocation(window.location.search);
if (shot.name) applyShot(state, shot.name, shot.seed);

const audio = new GardenAudio();
const renderer = new GardenRenderer(context, state);
const hud = new HUD(context, state);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, (window.innerHeight - 8) / CANVAS_HEIGHT);
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function dismissOverlay() {
  if (state.overlay === 'title') {
    state.overlay = null;
    audio.play('click');
  } else if (state.overlay === 'end') {
    restartGame(state);
    audio.play('day');
  }
}

function handlePanelAction(action) {
  switch (action.type) {
    case 'dismissOverlay':
      dismissOverlay();
      break;
    case 'water':
      selectTool(state, 'water');
      audio.play('click');
      break;
    case 'harvest':
      selectTool(state, 'harvest');
      audio.play('click');
      break;
    case 'nextDay':
      if (advanceOneDay(state)) audio.play('day');
      break;
    case 'sellAll':
      if (sellAllProduce(state)) audio.play('coin');
      else audio.play('error');
      break;
    case 'buy':
      if (buySeed(state, action.cropId, 4)) audio.play('coin');
      else audio.play('error');
      break;
    case 'sell':
      if (sellProduce(state, action.cropId)) audio.play('coin');
      else audio.play('error');
      break;
    case 'selectSeed':
      selectSeed(state, action.index);
      audio.play('click');
      break;
    case 'fulfill':
      if (fulfillSelectedOrder(state, action.orderId)) audio.play('order');
      else audio.play('error');
      break;
    default:
      break;
  }
}

function handleKeyDown(code) {
  if (state.overlay === 'title' || state.overlay === 'end') {
    if (code === 'Enter' || code === 'Space') {
      dismissOverlay();
      return true;
    }
    return false;
  }
  if (isSeedKey(code)) {
    selectSeed(state, seedIndexFromKey(code));
    audio.play('click');
    return true;
  }
  switch (code) {
    case 'KeyW':
      selectTool(state, 'water');
      audio.play('click');
      return true;
    case 'KeyH':
      selectTool(state, 'harvest');
      audio.play('click');
      return true;
    case 'KeyS':
      if (sellAllProduce(state)) audio.play('coin');
      return true;
    case 'KeyM':
      audio.setMuted(!audio.muted);
      addToast(state, audio.muted ? 'Sound muted' : 'Sound on', '#cbeedb');
      return true;
    case 'Space':
      if (advanceOneDay(state)) audio.play('day');
      return true;
    default:
      return false;
  }
}

new InputController(canvas, {
  onPointerMove(x, y) {
    state.effect.hoverBed = bedAtPoint(x, y);
    canvas.style.cursor = hud.hitTest(x, y) || state.effect.hoverBed ? 'pointer' : 'default';
  },
  onPointerDown(x, y) {
    const action = hud.hitTest(x, y);
    if (action) {
      handlePanelAction(action);
      return;
    }
    const bed = bedAtPoint(x, y);
    if (!bed) return;
    const result = handleBedClick(state, bed.row, bed.col);
    if (result === 'plant') audio.play('plant');
    else if (result === 'water') audio.play('water');
    else if (result === 'harvest') audio.play('harvest');
    else if (result === 'pest') audio.play('pest');
    else audio.play('error');
  },
  onKey: handleKeyDown,
});

let lastFrame = performance.now();
let frameCount = 0;

function frame(now) {
  const delta = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  updateEffects(state, delta);
  renderer.render(state.time * 1000);
  hud.draw(state.time * 1000);
  frameCount += 1;
  if (frameCount >= 6 && !window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__terrace = { state, advanceOneDay, applyShot, audio };
