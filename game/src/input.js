// Mouse and keyboard: every click and key the player uses, hit-tested against
// the same rects the renderer draws. Screen changes go back through `actions`
// so main.js stays the only place that owns the screen state machine.

import { CROP_ORDER, CROPS } from './config.js';
import {
  HEADER, inRect, plotAtPoint, plotRect, seedBuyRect, seedRowRect, toolButtonRect,
  TOOL_BUTTONS, TITLE_START_BUTTON, PAUSE_RESUME_BUTTON, PAUSE_RESTART_BUTTON,
  OVER_AGAIN_BUTTON,
} from './layout.js';
import { buySeeds, clickPlot, endDay } from './state.js';
import { sounds, toggleMute, isMuted } from './audio.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function burst(ui, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 70;
    ui.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 0.6 + Math.random() * 0.3,
      maxLife: 0.9,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function attachInput(canvas, game, ui, actions) {
  function playClick(index) {
    const before = game.plots[index];
    const hadPest = before.pest;
    const wasMature = before.crop !== null && before.progress >= 1 && !before.withered;
    const tool = game.tool;
    const result = clickPlot(game, index);
    if (!result.ok) {
      sounds.error();
      ui.showToast(result.message);
      return;
    }
    // Effects by what actually happened, centred on the clicked bed.
    const bed = plotRect(index);
    const cx = bed.x + bed.width / 2;
    const cy = bed.y + bed.height / 2;
    if (hadPest) {
      sounds.squash();
      burst(ui, cx, cy, '#5b4a68', 10);
    } else if (wasMature) {
      sounds.harvest();
      burst(ui, cx, cy, '#f2b705', 14);
      if (result.coins) ui.addFloat(cx, cy - 30, `+${result.coins}`, '#b8860b');
    } else if (tool === 'water') {
      sounds.water();
      burst(ui, cx, cy - 10, '#3fa7d6', 16);
    } else if (tool === 'seed') {
      sounds.plant();
      burst(ui, cx, cy + 20, '#7a5a33', 8);
    } else if (tool === 'shovel') {
      sounds.clear();
      burst(ui, cx, cy, '#8a9a5b', 8);
    }
    ui.showToast(result.message);
  }

  function playEndDay() {
    const result = endDay(game);
    if (!result.ok) {
      sounds.error();
      ui.showToast(result.message);
      return;
    }
    if (result.ended) {
      if (game.won) sounds.win();
      else sounds.endDay();
      actions.toOver();
    } else {
      sounds.endDay();
    }
    ui.showToast(result.message);
  }

  canvas.addEventListener('click', (event) => {
    const { x, y } = canvasPoint(canvas, event);
    ui.mouse.x = x;
    ui.mouse.y = y;
    if (ui.screen === 'title') {
      if (inRect(x, y, TITLE_START_BUTTON)) {
        sounds.click();
        actions.startGame();
      }
      return;
    }
    if (ui.screen === 'pause') {
      if (inRect(x, y, PAUSE_RESUME_BUTTON)) {
        sounds.click();
        actions.togglePause();
      } else if (inRect(x, y, PAUSE_RESTART_BUTTON)) {
        sounds.click();
        actions.restart();
      }
      return;
    }
    if (ui.screen === 'over') {
      if (inRect(x, y, OVER_AGAIN_BUTTON)) {
        sounds.click();
        actions.restart();
      }
      return;
    }
    // Playing.
    if (inRect(x, y, HEADER.endDayButton)) {
      playEndDay();
      return;
    }
    if (inRect(x, y, HEADER.pauseButton)) {
      sounds.click();
      actions.togglePause();
      return;
    }
    if (inRect(x, y, HEADER.soundButton)) {
      toggleMute();
      sounds.click();
      ui.showToast(isMuted() ? 'Sound off.' : 'Sound on.');
      return;
    }
    for (let i = 0; i < TOOL_BUTTONS.length; i += 1) {
      if (inRect(x, y, toolButtonRect(i))) {
        game.tool = TOOL_BUTTONS[i].id;
        sounds.click();
        ui.showToast(`${TOOL_BUTTONS[i].label} selected.`);
        return;
      }
    }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const row = seedRowRect(i);
      if (inRect(x, y, seedBuyRect(i))) {
        const result = buySeeds(game, CROP_ORDER[i], 1);
        if (result.ok) sounds.buy();
        else sounds.error();
        ui.showToast(result.message);
        return;
      }
      if (inRect(x, y, row)) {
        game.selectedCrop = CROP_ORDER[i];
        game.tool = 'seed';
        sounds.click();
        ui.showToast(`${CROPS[CROP_ORDER[i]].name} seeds selected — click an empty bed.`);
        return;
      }
    }
    const plot = plotAtPoint(x, y);
    if (plot >= 0) playClick(plot);
  });

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = canvasPoint(canvas, event);
    ui.mouse.x = x;
    ui.mouse.y = y;
    ui.mouse.inside = true;
    ui.hoverPlot = ui.screen === 'play' ? plotAtPoint(x, y) : -1;
  });

  canvas.addEventListener('mouseleave', () => {
    ui.mouse.inside = false;
    ui.hoverPlot = -1;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (ui.screen === 'title') {
      if (key === 'enter' || key === ' ') {
        event.preventDefault();
        actions.startGame();
      }
      return;
    }
    if (ui.screen === 'over') {
      if (key === 'r' || key === 'enter' || key === ' ') {
        event.preventDefault();
        actions.restart();
      }
      return;
    }
    if (key === 'p' || key === 'escape') {
      actions.togglePause();
      return;
    }
    if (ui.screen === 'pause') {
      if (key === 'r') actions.restart();
      return;
    }
    if (key >= '1' && key <= '4') {
      const crop = CROP_ORDER[Number(key) - 1];
      game.selectedCrop = crop;
      game.tool = 'seed';
      sounds.click();
      ui.showToast(`${CROPS[crop].name} seeds selected.`);
      return;
    }
    if (key === 'w') {
      game.tool = 'water';
      sounds.click();
      ui.showToast('Watering can selected — click a bed to water it.');
      return;
    }
    if (key === 'h') {
      game.tool = 'harvest';
      sounds.click();
      ui.showToast('Harvest basket selected — click a ripe crop.');
      return;
    }
    if (key === 'x') {
      game.tool = 'shovel';
      sounds.click();
      ui.showToast('Shovel selected — click a weed or a withered plant.');
      return;
    }
    if (key === 'm') {
      toggleMute();
      ui.showToast(isMuted() ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      playEndDay();
    }
  });
}
