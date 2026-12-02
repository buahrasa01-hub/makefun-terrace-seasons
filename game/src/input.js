// Pointer and keyboard translation: browser events become canvas-space game intents.

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';

export class InputController {
  constructor(canvas, handlers) {
    this.canvas = canvas;
    this.handlers = handlers;
    this.pointer = { x: -100, y: -100 };

    canvas.addEventListener('pointermove', (event) => {
      this.pointer = this.toCanvasSpace(event);
      handlers.onPointerMove?.(this.pointer.x, this.pointer.y);
    });

    canvas.addEventListener('pointerdown', (event) => {
      const point = this.toCanvasSpace(event);
      handlers.onPointerDown?.(point.x, point.y);
    });

    canvas.addEventListener('pointerleave', () => {
      handlers.onPointerMove?.(-100, -100);
    });

    globalThis.addEventListener('keydown', (event) => {
      if (event.repeat && event.code !== 'Space') return;
      const handled = handlers.onKey?.(event.code, event.key) ?? false;
      if (handled) event.preventDefault();
    });
  }

  toCanvasSpace(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * CANVAS_WIDTH,
      y: ((event.clientY - bounds.top) / bounds.height) * CANVAS_HEIGHT,
    };
  }
}

export function isSeedKey(code) {
  return /^Digit[1-8]$/.test(code);
}

export function seedIndexFromKey(code) {
  const match = /^Digit([1-8])$/.exec(code);
  return match ? Number(match[1]) - 1 : -1;
}
