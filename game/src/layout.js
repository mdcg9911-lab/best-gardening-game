// Where everything sits on the 1000x660 canvas. Pure geometry: the renderer
// draws from these rects and the input handler hit-tests against the same ones,
// so a button is always where it looks.

import { CANVAS_WIDTH, CANVAS_HEIGHT, GARDEN, SIDEBAR, CROP_ORDER, DAYS_PER_SEASON, SEASONS } from './config.js';

export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plotWidth + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotHeight + GARDEN.gapY),
    width: GARDEN.plotWidth,
    height: GARDEN.plotHeight,
  };
}

export function plotAtPoint(x, y) {
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) return i;
  }
  return -1;
}

export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
}

// Header: title left, season calendar centre, coins and buttons right.
export const HEADER = {
  title: { x: 16, y: 14 },
  goalBar: { x: 16, y: 62, width: 200, height: 14 },
  goalText: { x: 16, y: 86 },
  calendar: { x: 240, y: 10, width: 460, height: 88 },
  coins: { x: 716, y: 12, width: 268, height: 26 },
  dayText: { x: 716, y: 42, width: 268, height: 22 },
  endDayButton: { x: 716, y: 66, width: 118, height: 32 },
  pauseButton: { x: 842, y: 66, width: 66, height: 32 },
  soundButton: { x: 916, y: 66, width: 68, height: 32 },
};

export function calendarCellRect(seasonIndex, dayIndex) {
  const blockWidth = HEADER.calendar.width / SEASONS.length;
  const cellWidth = 17;
  const gap = 2;
  const blockX = HEADER.calendar.x + seasonIndex * blockWidth;
  const cellsWidth = DAYS_PER_SEASON * (cellWidth + gap) - gap;
  const startX = blockX + (blockWidth - cellsWidth) / 2;
  return {
    x: startX + dayIndex * (cellWidth + gap),
    y: HEADER.calendar.y + 30,
    width: cellWidth,
    height: 26,
  };
}

// Sidebar: seed packets, harvest basket, tool buttons.
export function seedRowRect(cropIndex) {
  return {
    x: SIDEBAR.x + 4,
    y: 132 + cropIndex * 70,
    width: SIDEBAR.width - 8,
    height: 64,
  };
}

export function seedBuyRect(cropIndex) {
  const row = seedRowRect(cropIndex);
  return { x: row.x + row.width - 56, y: row.y + 8, width: 48, height: 22 };
}

export const HARVEST_ROWS_Y = 428;
export const TOOL_BUTTONS = [
  { id: 'seed', label: 'Seeds', key: '1-4' },
  { id: 'water', label: 'Water', key: 'W' },
  { id: 'harvest', label: 'Harvest', key: 'H' },
  { id: 'shovel', label: 'Shovel', key: 'X' },
];

export function toolButtonRect(toolIndex) {
  const col = toolIndex % 2;
  const row = Math.floor(toolIndex / 2);
  return {
    x: SIDEBAR.x + 4 + col * 96,
    y: 566 + row * 32,
    width: 92,
    height: 28,
  };
}

// Overlays.
export const TITLE_START_BUTTON = { x: 400, y: 452, width: 200, height: 52 };
export const PAUSE_RESUME_BUTTON = { x: 380, y: 330, width: 240, height: 48 };
export const PAUSE_RESTART_BUTTON = { x: 380, y: 392, width: 240, height: 48 };
export const OVER_AGAIN_BUTTON = { x: 380, y: 470, width: 240, height: 52 };

// The gardener stands on the grass strip under the beds; the toast floats beside them.
export const GARDENER = { x: 216, y: 622, width: 96, height: 34 };
export const TOAST = { x: 322, y: 624, width: 646, height: 28 };

export function canvasSize() {
  return { width: CANVAS_WIDTH, height: CANVAS_HEIGHT };
}

export { CROP_ORDER };
