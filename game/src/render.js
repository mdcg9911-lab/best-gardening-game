// Everything the player sees, drawn on one canvas: header with the season
// calendar, seed and harvest sidebar, garden beds with crops at every growth
// stage, the gardener with the watering can, and the title / pause / end screens.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, CROPS, CROP_ORDER, DAYS_PER_SEASON,
  SEASONS, TOTAL_DAYS, GOAL_COINS, CAN_CAPACITY, PALETTE, GARDEN, SIDEBAR,
} from './config.js';
import { seasonOf, seasonDayOf, growthStage, cropOf, isMature, goalProgress, ripeCount } from './state.js';
import {
  HEADER, calendarCellRect, seedRowRect, seedBuyRect, toolButtonRect,
  TOOL_BUTTONS, TITLE_START_BUTTON, PAUSE_RESUME_BUTTON, PAUSE_RESTART_BUTTON,
  OVER_AGAIN_BUTTON, GARDENER, TOAST, HARVEST_ROWS_Y, plotRect,
} from './layout.js';
import { isMuted } from './audio.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function coin(ctx, x, y, r) {
  ctx.fillStyle = '#f2b705';
  ctx.strokeStyle = '#c78d00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c78d00';
  ctx.font = `700 ${Math.round(r * 1.1)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', x, y + 1);
}

function button(ctx, rect, label, fill, ink = '#ffffff') {
  ctx.fillStyle = fill;
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
  ctx.fill();
  text(ctx, label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 5, 15, ink, 700, 'center');
}

// ---- season calendar ----

function drawCalendar(ctx, game) {
  const cal = HEADER.calendar;
  panel(ctx, cal.x, cal.y, cal.width, cal.height);
  const blockWidth = cal.width / SEASONS.length;
  SEASONS.forEach((season, si) => {
    const bx = cal.x + si * blockWidth;
    text(ctx, season.name, bx + blockWidth / 2, cal.y + 20, 13, season.color, 800, 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const cell = calendarCellRect(si, d);
      const absoluteDay = si * DAYS_PER_SEASON + d + 1;
      const today = Math.min(game.day, TOTAL_DAYS);
      const isPast = absoluteDay < today;
      const isToday = absoluteDay === today && !game.over;
      ctx.fillStyle = isPast ? season.light : '#ffffff';
      ctx.strokeStyle = isToday ? '#e8a100' : season.dayColor;
      ctx.lineWidth = isToday ? 2.5 : 1;
      roundRect(ctx, cell.x, cell.y, cell.width, cell.height, 4);
      ctx.fill();
      ctx.stroke();
      if (isToday) {
        ctx.fillStyle = '#e8a100';
        ctx.beginPath();
        ctx.arc(cell.x + cell.width / 2, cell.y + cell.height / 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  const season = seasonOf(game.day);
  text(ctx, game.over ? 'Season complete' : `${season.name} · day ${seasonDayOf(game.day)} of ${DAYS_PER_SEASON}`, cal.x + cal.width / 2, cal.y + 80, 12, PALETTE.softInk, 600, 'center');
}

// ---- header ----

function drawHeader(ctx, game, ui) {
  // Title and goal.
  text(ctx, 'Sunny Patch Garden', HEADER.title.x, HEADER.title.y + 22, 20, PALETTE.ink, 800);
  const goal = HEADER.goalBar;
  ctx.fillStyle = '#e7dfc8';
  roundRect(ctx, goal.x, goal.y, goal.width, goal.height, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, goal.x, goal.y, Math.max(14, goal.width * goalProgress(game)), goal.height, 7);
  ctx.fill();
  text(ctx, `Goal: earn ${GOAL_COINS} coins`, HEADER.goalText.x, HEADER.goalText.y + 12, 12, PALETTE.softInk, 600);

  drawCalendar(ctx, game);

  // Coins, day, buttons.
  coin(ctx, HEADER.coins.x + 12, HEADER.coins.y + 13, 11);
  text(ctx, `${game.coins} coins`, HEADER.coins.x + 30, HEADER.coins.y + 18, 17, PALETTE.ink, 800);
  text(ctx, `earned ${game.earned}`, HEADER.coins.x + 128, HEADER.coins.y + 18, 13, PALETTE.softInk, 600);
  const season = seasonOf(game.day);
  text(ctx, game.over ? 'Season over' : `Day ${Math.min(game.day, TOTAL_DAYS)} / ${TOTAL_DAYS} — ${season.name}`, HEADER.dayText.x, HEADER.dayText.y + 16, 14, PALETTE.ink, 700);
  button(ctx, HEADER.endDayButton, 'End Day ⏾', '#4d9e4d');
  button(ctx, HEADER.pauseButton, 'Pause', '#8a7d68');
  button(ctx, HEADER.soundButton, isMuted() ? 'Sound ✕' : 'Sound ♪', '#8a7d68');
  void ui;
}

// ---- sidebar ----

function drawSeeds(ctx, game) {
  text(ctx, 'Seed packets', SIDEBAR.x + 6, 126, 15, PALETTE.ink, 800);
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const row = seedRowRect(i);
    const selected = game.selectedCrop === cropId && game.tool === 'seed';
    ctx.fillStyle = selected ? '#fff6d8' : PALETTE.panel;
    ctx.strokeStyle = selected ? '#e8a100' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, row.x, row.y, row.width, row.height, 9);
    ctx.fill();
    ctx.stroke();
    // Colour chip.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 18, row.y + 20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(row.x + 12, row.y + 12, 5, 0, Math.PI * 2);
    ctx.arc(row.x + 24, row.y + 12, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, row.x + 36, row.y + 22, 15, PALETTE.ink, 700);
    const fav = crop.favourite ? `· ★ ${crop.favourite}` : '· any season';
    text(ctx, `${crop.days} days · $${crop.seedPrice} ${fav}`, row.x + 36, row.y + 40, 11, PALETTE.softInk, 600);
    text(ctx, `× ${game.seeds[cropId] || 0}`, row.x + 36, row.y + 56, 12, PALETTE.ink, 700);
    const buy = seedBuyRect(i);
    const afford = game.coins >= crop.seedPrice;
    ctx.fillStyle = afford ? '#4d9e4d' : '#b9b09a';
    roundRect(ctx, buy.x, buy.y, buy.width, buy.height, 6);
    ctx.fill();
    text(ctx, `Buy $${crop.seedPrice}`, buy.x + buy.width / 2, buy.y + 15, 11, '#ffffff', 700, 'center');
  });
}

function drawHarvest(ctx, game) {
  text(ctx, 'Harvest basket', SIDEBAR.x + 6, 420, 15, PALETTE.ink, 800);
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const y = HARVEST_ROWS_Y + i * 22;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(SIDEBAR.x + 14, y - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, SIDEBAR.x + 28, y, 13, PALETTE.ink, 600);
    text(ctx, `× ${game.harvested[cropId]}`, SIDEBAR.x + 184, y, 13, PALETTE.ink, 700, 'right');
  });
  const ripe = ripeCount(game);
  const ripeText = game.over ? 'Season over.' : ripe > 0 ? `${ripe} ripe — click to harvest!` : 'Nothing ripe right now.';
  text(ctx, ripeText, SIDEBAR.x + 6, 522, 12, ripe > 0 && !game.over ? '#2f7d32' : PALETTE.softInk, 700);
}

function drawTools(ctx, game) {
  text(ctx, 'Tools', SIDEBAR.x + 6, 540, 15, PALETTE.ink, 800);
  // The watering can's level for today.
  text(ctx, `Can: ${game.canLeft}/${CAN_CAPACITY} waterings left today`, SIDEBAR.x + 6, 558, 11, game.canLeft === 0 ? '#b3541e' : PALETTE.softInk, 700);
  TOOL_BUTTONS.forEach((tool, i) => {
    const r = toolButtonRect(i);
    const selected = game.tool === tool.id;
    ctx.fillStyle = selected ? '#4d9e4d' : '#efe8d3';
    ctx.strokeStyle = selected ? '#2f7d32' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2 : 1;
    roundRect(ctx, r.x, r.y, r.width, r.height, 7);
    ctx.fill();
    ctx.stroke();
    text(ctx, `${tool.label} (${tool.key})`, r.x + r.width / 2, r.y + 19, 12, selected ? '#ffffff' : PALETTE.ink, 700, 'center');
  });
}

function drawSidebar(ctx, game) {
  panel(ctx, SIDEBAR.x, SIDEBAR.y, SIDEBAR.width, SIDEBAR.height);
  drawSeeds(ctx, game);
  drawHarvest(ctx, game);
  drawTools(ctx, game);
}

// ---- garden ----

function soilColor(moisture) {
  // Dry beds are pale; watered beds are dark and damp.
  if (moisture >= 60) return PALETTE.soilWet;
  if (moisture >= 20) return PALETTE.soil;
  return PALETTE.soilDry;
}

function drawPlant(ctx, plot, cx, baseY, time, index) {
  const crop = cropOf(plot);
  if (!crop) return;
  const stage = growthStage(plot);
  const sway = Math.sin(time / 900 + index * 1.7) * 2;
  if (stage === 4) {
    // Withered: brown drooping stems.
    ctx.strokeStyle = '#7a5a33';
    ctx.lineWidth = 3;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, baseY);
      ctx.quadraticCurveTo(cx + dx + 6, baseY - 14, cx + dx + 10, baseY - 6);
      ctx.stroke();
    }
    return;
  }
  const scale = [0.45, 0.7, 0.9, 1.1][stage];
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.scale(scale, scale);
  if (stage === 0) {
    // Sprout: two small leaves.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(-7, -8, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(7, -8, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -8);
    ctx.stroke();
  } else {
    // Stem and leaves.
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -22, 0, -38);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const [lx, ly, rot] of [[-14, -18, -0.7], [14, -24, 0.7], [-10, -32, -0.4], [10, -34, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11, 5, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 2) {
      // Buds.
      ctx.fillStyle = crop.fruit;
      for (const [bx, by] of [[-8, -34], [8, -30], [0, -42]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (stage === 3) {
      // Mature fruit, drawn per crop so each is recognisable.
      ctx.fillStyle = crop.fruit;
      if (crop.id === 'radish') {
        ctx.beginPath();
        ctx.arc(0, -6, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-4, -10, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'pumpkin') {
        ctx.beginPath();
        ctx.ellipse(0, -10, 20, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d96f0e';
        ctx.lineWidth = 2;
        for (const dx of [-8, 0, 8]) {
          ctx.beginPath();
          ctx.moveTo(dx, -24);
          ctx.quadraticCurveTo(dx + 3, -10, dx, 4);
          ctx.stroke();
        }
      } else {
        // Tomato and strawberry: round fruits on the bush.
        for (const [bx, by, r] of [[-12, -26, 7], [11, -30, 7], [0, -40, 6]]) {
          ctx.beginPath();
          ctx.arc(bx, by, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bx - 2, by - 2, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = crop.fruit;
        }
      }
    }
  }
  ctx.restore();
}

function drawPest(ctx, cx, cy, time) {
  const wiggle = Math.sin(time / 120) * 2;
  ctx.fillStyle = '#4a3550';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a3550';
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    for (const dy of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 8, cy + dy);
      ctx.lineTo(cx + side * 14, cy + dy + wiggle);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 4, cy - 2, 1.8, 0, Math.PI * 2);
  ctx.arc(cx + 4, cy - 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeed(ctx, cx, baseY) {
  ctx.strokeStyle = '#5d8a3c';
  ctx.lineWidth = 3;
  for (const dx of [-14, -7, 0, 7, 14]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, baseY);
    ctx.quadraticCurveTo(cx + dx * 1.4, baseY - 18, cx + dx * 1.8, baseY - 30 - Math.abs(dx));
    ctx.stroke();
  }
}

function drawPlot(ctx, game, index, time) {
  const plot = game.plots[index];
  const r = plotRect(index);
  ctx.fillStyle = soilColor(plot.moisture);
  roundRect(ctx, r.x, r.y, r.width, r.height, 10);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let f = 1; f <= 3; f += 1) {
    const fy = r.y + (r.height / 4) * f;
    ctx.beginPath();
    ctx.moveTo(r.x + 8, fy);
    ctx.lineTo(r.x + r.width - 8, fy);
    ctx.stroke();
  }
  // Moisture pips.
  const pips = plot.moisture >= 60 ? 3 : plot.moisture >= 20 ? 2 : plot.moisture > 0 ? 1 : 0;
  for (let p = 0; p < 3; p += 1) {
    ctx.fillStyle = p < pips ? PALETTE.waterBlue : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(r.x + 14 + p * 12, r.y + r.height - 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const cx = r.x + r.width / 2;
  const baseY = r.y + r.height - 26;
  if (plot.weed) drawWeed(ctx, cx, baseY);
  if (plot.crop) drawPlant(ctx, plot, cx, baseY, time, index);
  if (plot.pest) drawPest(ctx, cx + 30, r.y + 26, time);
  if (isMature(plot)) {
    // Ripe glow: a soft gold ring so ripe crops are obvious.
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x + 3, r.y + 3, r.width - 6, r.height - 6, 8);
    ctx.stroke();
    text(ctx, 'RIPE!', cx, r.y + 18, 12, '#ffd94d', 800, 'center');
  }
  if (plot.withered) {
    text(ctx, 'withers — shovel it', cx, r.y + 18, 11, '#e8dcc0', 700, 'center');
  }
}

function drawGarden(ctx, game, ui, time) {
  // Grass lawn behind the beds.
  ctx.fillStyle = PALETTE.grass;
  roundRect(ctx, GARDEN.x - 10, GARDEN.y - 10, 772, 516, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i += 1) {
    const gx = GARDEN.x + ((i * 97) % 760);
    const gy = GARDEN.y + ((i * 53) % 500);
    ctx.beginPath();
    ctx.arc(gx, gy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < game.plots.length; i += 1) drawPlot(ctx, game, i, time);
  // Hover highlight.
  if (ui.hoverPlot >= 0) {
    const r = plotRect(ui.hoverPlot);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.width + 4, r.height + 4, 11);
    ctx.stroke();
  }
}

// ---- gardener with the watering can ----

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7fb3d5';
  ctx.strokeStyle = '#4a7a9e';
  ctx.lineWidth = 2;
  // Body.
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(10, -6);
  ctx.lineTo(14, 12);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Spout.
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(26, -8);
  ctx.lineTo(28, -2);
  ctx.lineTo(12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Rose (sprinkler head).
  ctx.fillStyle = '#4a7a9e';
  ctx.beginPath();
  ctx.arc(28, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.beginPath();
  ctx.arc(-2, -8, 9, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, game, time) {
  const g = GARDENER;
  const bob = Math.sin(time / 700) * 1.5;
  const x = g.x + 34;
  const y = g.y + 30 + bob;
  // Legs.
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 14);
  ctx.lineTo(x - 8, y);
  ctx.moveTo(x + 6, y - 14);
  ctx.lineTo(x + 8, y);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#4a7fb5';
  roundRect(ctx, x - 12, y - 30, 24, 18, 5);
  ctx.fill();
  // Shirt + arm holding the can.
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath();
  ctx.arc(x, y - 34, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8b04b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 30);
  ctx.lineTo(x + 22, y - 24);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 42, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(x, y - 47, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 49, 7, Math.PI, 0);
  ctx.fill();
  // The watering can, in hand.
  drawWateringCan(ctx, x + 30, y - 20, 0.9, 0.15);
  // Water drops when the can is the active tool.
  if (game.tool === 'water') {
    ctx.fillStyle = PALETTE.waterBlue;
    for (let i = 0; i < 3; i += 1) {
      const dy = ((time / 14 + i * 12) % 26);
      ctx.beginPath();
      ctx.arc(x + 58, y - 12 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- toast, floats, particles ----

function drawToast(ctx, ui) {
  if (!ui.toast || ui.toastUntil < performance.now()) return;
  const t = TOAST;
  ctx.fillStyle = 'rgba(59,49,37,0.88)';
  roundRect(ctx, t.x, t.y, t.width, t.height, 14);
  ctx.fill();
  text(ctx, ui.toast, t.x + t.width / 2, t.y + 19, 13, '#fff8e6', 600, 'center');
}

function drawFloats(ctx, ui) {
  for (const f of ui.floats) {
    const age = 1 - f.life / f.maxLife;
    ctx.globalAlpha = Math.max(0, 1 - age);
    text(ctx, f.text, f.x, f.y - age * 30, 16, f.color, 800, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, ui) {
  for (const p of ui.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- tool cursor ----

function drawToolCursor(ctx, game, ui) {
  if (!ui.mouse.inside || ui.screen !== 'play') return;
  const { x, y } = ui.mouse;
  if (game.tool === 'water') {
    drawWateringCan(ctx, x + 8, y - 6, 0.9, 0.3);
  } else if (game.tool === 'seed') {
    const crop = CROPS[game.selectedCrop];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 7, 5, 3, -0.6, 0, Math.PI * 2);
    ctx.ellipse(x + 4, y - 7, 5, 3, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (game.tool === 'harvest') {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + 2, 10, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 2);
    ctx.lineTo(x + 10, y + 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#8a7d68';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 12);
    ctx.lineTo(x + 4, y - 12);
    ctx.lineTo(x + 2, y + 8);
    ctx.lineTo(x - 2, y + 8);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x, y - 18);
    ctx.stroke();
  }
}

// ---- overlays ----

function dim(ctx) {
  ctx.fillStyle = 'rgba(30, 40, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function overlayPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, game) {
  dim(ctx);
  overlayPanel(ctx, 190, 78, 620, 500);
  text(ctx, 'Sunny Patch Garden', 500, 140, 38, PALETTE.ink, 800, 'center');
  text(ctx, 'A little garden, a whole season of choices.', 500, 172, 16, PALETTE.softInk, 600, 'center');
  const lines = [
    'Plant seeds in the beds — radishes are quick, pumpkins pay big.',
    'Water every day: damp soil grows crops, dry soil withers them.',
    'Crops love their season: spring strawberries, summer tomatoes, autumn pumpkins.',
    'Squash pests, pull weeds, harvest ripe crops and sell them for coins.',
    `Earn ${GOAL_COINS} coins before Autumn ends to win the Harvest Festival.`,
  ];
  lines.forEach((line, i) => text(ctx, line, 500, 216 + i * 28, 15, PALETTE.ink, 600, 'center'));
  text(ctx, 'Mouse: click beds, seeds and tools.', 500, 380, 12, PALETTE.softInk, 600, 'center');
  text(ctx, 'Keys: 1–4 seeds · W water · H harvest · X shovel · Space end day · P pause', 500, 400, 12, PALETTE.softInk, 600, 'center');
  button(ctx, TITLE_START_BUTTON, 'Start Planting', '#4d9e4d');
  text(ctx, `Seeds in your pocket: ${CROP_ORDER.map((id) => `${CROPS[id].name} ×${game.seeds[id]}`).join(' · ')}`, 500, 540, 13, PALETTE.softInk, 600, 'center');
}

function drawPause(ctx) {
  dim(ctx);
  overlayPanel(ctx, 300, 200, 400, 260);
  text(ctx, 'Paused', 500, 262, 32, PALETTE.ink, 800, 'center');
  text(ctx, 'The garden waits for you.', 500, 292, 14, PALETTE.softInk, 600, 'center');
  button(ctx, PAUSE_RESUME_BUTTON, 'Resume (P)', '#4d9e4d');
  button(ctx, PAUSE_RESTART_BUTTON, 'Restart season (R)', '#8a7d68');
}

function drawOver(ctx, game) {
  dim(ctx);
  overlayPanel(ctx, 250, 110, 500, 430);
  text(ctx, game.won ? 'Harvest Festival!' : 'Season Over', 500, 168, 34, game.won ? '#2f7d32' : PALETTE.ink, 800, 'center');
  text(ctx, game.won
    ? `You reached ${GOAL_COINS} coins — the village feasts on your garden!`
    : `You earned ${game.earned} coins — ${GOAL_COINS - game.earned} short of the festival.`,
  500, 200, 15, PALETTE.softInk, 600, 'center');
  const rows = [
    [`Coins`, `${game.coins}`],
    [`Coins earned`, `${game.earned}`],
    [`Crops harvested`, `${game.stats.harvestedCount}`],
    [`Seeds planted`, `${game.stats.planted}`],
    [`Beds watered`, `${game.stats.watered}`],
    [`Pests squashed`, `${game.stats.pestsSquashed}`],
    [`Weeds pulled`, `${game.stats.weedsCleared}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 236 + i * 26;
    text(ctx, label, 320, y, 15, PALETTE.ink, 600);
    text(ctx, value, 680, y, 15, PALETTE.ink, 800, 'right');
  });
  button(ctx, OVER_AGAIN_BUTTON, 'Play Again (R)', '#4d9e4d');
}

export function drawGame(ctx, game, ui, time) {
  // Page background.
  ctx.fillStyle = PALETTE.page;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawHeader(ctx, game, ui);
  drawSidebar(ctx, game);
  drawGarden(ctx, game, ui, time);
  drawGardener(ctx, game, time);
  drawParticles(ctx, ui);
  drawFloats(ctx, ui);
  drawToast(ctx, ui);
  if (ui.screen === 'title') drawTitle(ctx, game);
  else if (ui.screen === 'pause') drawPause(ctx);
  else if (ui.screen === 'over') drawOver(ctx, game);
  drawToolCursor(ctx, game, ui);
}

export { drawWateringCan };
