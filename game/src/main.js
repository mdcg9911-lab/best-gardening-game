// Sunny Patch Garden — boot, frame loop and screen state machine.
// The game is turn-based (days advance on End Day); the loop only animates
// sway, droplets, particles and floating score text.

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { createGame } from './state.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0
  ? seedParam
  : (Math.random() * 0xffffffff) >>> 0;

const game = createGame(seed);

const ui = {
  screen: shotName ? 'play' : 'title',
  toast: '',
  toastUntil: 0,
  mouse: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2, inside: false },
  hoverPlot: -1,
  particles: [],
  floats: [],
  showToast(text) {
    ui.toast = text;
    ui.toastUntil = performance.now() + 3600;
  },
  addFloat(x, y, text, color) {
    ui.floats.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  },
};

const actions = {
  startGame() {
    ui.screen = 'play';
    ui.showToast('Plant seeds, water them, and end the day when you are done.');
  },
  togglePause() {
    if (ui.screen === 'play') ui.screen = 'pause';
    else if (ui.screen === 'pause') ui.screen = 'play';
  },
  restart() {
    const fresh = createGame((Math.random() * 0xffffffff) >>> 0);
    for (const key of Object.keys(fresh)) game[key] = fresh[key];
    ui.screen = 'play';
    ui.particles = [];
    ui.floats = [];
    ui.showToast('A new season begins — good luck, gardener!');
  },
  toOver() {
    ui.screen = 'over';
  },
};

attachInput(canvas, game, ui, actions);

// A staged screenshot scene plays the real game forward, then poses the can.
if (shotName) {
  const staged = stageShot(shotName, game, ui);
  ui.screen = staged.screen;
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  for (const p of ui.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 140 * dt;
    p.life -= dt;
  }
  ui.particles = ui.particles.filter((p) => p.life > 0);
  for (const f of ui.floats) f.life -= dt;
  ui.floats = ui.floats.filter((f) => f.life > 0);
  canvas.style.cursor = ui.screen === 'play' && ui.mouse.inside ? 'none' : 'default';
  drawGame(ctx, game, ui, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Exposed for play-testing from the console or a test driver.
window.__game = game;
window.__ui = ui;
