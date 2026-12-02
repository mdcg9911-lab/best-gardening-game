// Screenshot scenes: each one plays the real rules forward from a fresh garden
// for a fixed number of days, steered by a simple autopilot (squash pests, pull
// weeds, harvest what is ripe, plant the season's favourite, water everything),
// so the frame is what a real game looks like and the same seed always gives
// the same frame. No state is ever set by hand except the seed and the day count.

import { CROP_ORDER, CROPS, GARDEN, TOTAL_DAYS, FAVOURITE_GROWTH_BONUS } from './config.js';
import {
  createGame, endDay, seasonOf, clickPlot, buySeeds, isMature,
} from './state.js';
import { plotRect } from './layout.js';

const SCENE_SEEDS = { garden: 11, spring: 3, autumn: 7, end: 5 };
const SCENE_DAYS = { garden: 9, spring: 1, autumn: 18, end: 24 };

// What the autopilot plants on an empty bed: the current season's favourite
// first (it pays best now), then the fastest crop, so the beds end up mixed —
// but never a crop that cannot ripen before Autumn ends.
function pickCrop(game) {
  const season = seasonOf(game.day);
  const daysLeft = TOTAL_DAYS - game.day + 1;
  const favourite = CROP_ORDER.find((id) => CROPS[id].favourite === season.id);
  const order = [favourite, 'radish', 'tomato', 'strawberry', 'pumpkin'].filter(Boolean);
  for (const id of order) {
    const daysNeeded = Math.ceil(CROPS[id].days / (CROPS[id].favourite === season.id ? FAVOURITE_GROWTH_BONUS : 1));
    if (daysNeeded > daysLeft) continue;
    if ((game.seeds[id] || 0) > 0) return id;
  }
  return null;
}

function autopilotDay(game, lastDay = false) {
  game.tool = 'shovel';
  // 1. Squash every pest and pull every weed or withered plant.
  for (let i = 0; i < game.plots.length; i += 1) {
    const plot = game.plots[i];
    if (plot.pest) clickPlot(game, i);
    else if (plot.weed || plot.withered) clickPlot(game, i);
  }
  if (lastDay) {
    // The final morning: water what is growing and let the season end with
    // the garden still standing, instead of stripping it bare.
    game.tool = 'water';
    for (let i = 0; i < game.plots.length; i += 1) {
      const plot = game.plots[i];
      if (plot.crop && !plot.withered && plot.moisture < 60) clickPlot(game, i);
    }
    endDay(game);
    return;
  }
  // 2. Harvest everything ripe.
  game.tool = 'harvest';
  for (let i = 0; i < game.plots.length; i += 1) {
    if (isMature(game.plots[i])) clickPlot(game, i);
  }
  // 3. Stock up: keep two of each seed when the coins allow and the season
  //    still has time to use them — never hoard seeds that cannot ripen.
  if (game.day <= 23) {
    for (const id of CROP_ORDER) {
      while ((game.seeds[id] || 0) < 2 && game.coins >= CROPS[id].seedPrice) {
        if (!buySeeds(game, id, 1).ok) break;
      }
    }
  }
  // 4. Plant every empty bed.
  game.tool = 'seed';
  for (let i = 0; i < game.plots.length; i += 1) {
    if (game.plots[i].crop || game.plots[i].weed || game.plots[i].withered) continue;
    const crop = pickCrop(game);
    if (!crop) break;
    game.selectedCrop = crop;
    clickPlot(game, i);
  }
  // 5. Water with the day's can: ripest beds first, then the driest.
  game.tool = 'water';
  const thirsty = game.plots
    .map((plot, i) => ({ plot, i }))
    .filter(({ plot }) => plot.crop && !plot.withered && plot.moisture < 60)
    .sort((a, b) => b.plot.progress - a.plot.progress || a.plot.moisture - b.plot.moisture);
  for (const { i } of thirsty) {
    if (game.canLeft <= 0) break;
    clickPlot(game, i);
  }
  endDay(game);
}

// Play `days` of the autopilot and return the fresh game. The game object is
// replaced in place so main.js keeps its reference.
export function stageShot(name, game, ui) {
  const seed = SCENE_SEEDS[name] ?? 11;
  const days = SCENE_DAYS[name] ?? 1;
  const fresh = createGame(seed);
  // Copy the fresh state into the live game object.
  for (const key of Object.keys(fresh)) game[key] = fresh[key];
  for (let d = 0; d < days && !game.over; d += 1) {
    autopilotDay(game, name === 'end' && d === days - 1);
  }

  // Pose the watering can over a bed with something to show, tool by scene.
  let target = 0;
  let tool = 'water';
  if (name === 'spring') {
    tool = 'seed';
    game.selectedCrop = 'radish';
    target = game.plots.findIndex((p) => !p.crop);
  } else if (name === 'autumn') {
    tool = 'harvest';
    target = game.plots.findIndex((p) => isMature(p));
    if (target < 0) target = game.plots.findIndex((p) => p.crop);
  } else if (name === 'end') {
    tool = 'water';
    target = 7;
  } else {
    // Cover scene: a bed mid-growth, can in hand.
    target = game.plots.findIndex((p) => p.crop && p.progress > 0.3 && p.progress < 1);
    if (target < 0) target = 7;
  }
  if (target < 0) target = 7;
  game.tool = tool;
  const bed = plotRect(target);
  ui.mouse.x = bed.x + bed.width / 2;
  ui.mouse.y = bed.y + bed.height / 2;
  ui.mouse.inside = true;
  ui.hoverPlot = target;
  ui.showToast(
    name === 'garden'
      ? 'Summer day 10 — beds at every stage, can in hand.'
      : name === 'spring'
        ? 'Spring day 2 — first seeds in the ground.'
        : name === 'autumn'
          ? 'Autumn day 19 — pumpkins ripe for the festival.'
          : game.won
            ? 'The Harvest Festival is yours!'
            : 'The season ends — so close to the festival.',
  );
  // Staged scenes keep their caption on screen for the screenshot.
  ui.toastUntil = performance.now() + 3600000;
  return { screen: game.over ? 'over' : 'play', best: game.earned };
}

export { GARDEN };
