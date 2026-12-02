// The garden's rules: planting, watering, growth, pests, weeds, harvest and
// the day cycle. Pure logic — no canvas, no DOM — so the screenshot autopilot
// and the player both play through these same functions.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS,
  GARDEN, GOAL_COINS, START_COINS, START_SEEDS,
  FAVOURITE_GROWTH_BONUS, FAVOURITE_SELL_BONUS,
  CAN_CAPACITY, WATER_PER_CAN, WATER_DECAY_PER_DAY, GROWTH_MIN_MOISTURE,
  WELL_WATERED_BONUS, DRY_DAYS_TO_WITHER,
  PESTS_BASE_PER_DAY, PESTS_EXTRA_EVERY_DAYS, PESTS_MAX_PER_DAY,
  WEED_CHANCE_PER_EMPTY_PLOT, WEED_CHANCE_PER_DAY,
} from './config.js';
import { makeRng, shuffle } from './random.js';

export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function seasonDayOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function plotAt(col, row) {
  return row * GARDEN.cols + col;
}

export function plotColRow(index) {
  return { col: index % GARDEN.cols, row: Math.floor(index / GARDEN.cols) };
}

function newPlot() {
  return {
    crop: null, // crop id or null
    progress: 0, // 0..1 growth
    moisture: 0, // 0..100, carries between days
    dryDays: 0,
    pestDays: 0, // consecutive days a pest sat on this plot
    pest: false,
    weed: false,
    withered: false,
  };
}

export function createGame(seed) {
  const rng = makeRng(seed >>> 0 || 1);
  return {
    seed: seed >>> 0 || 1,
    rng,
    day: 1,
    coins: START_COINS,
    earned: 0,
    canLeft: CAN_CAPACITY,
    seeds: { ...START_SEEDS },
    harvested: { radish: 0, tomato: 0, strawberry: 0, pumpkin: 0 },
    plots: Array.from({ length: GARDEN.cols * GARDEN.rows }, () => newPlot()),
    selectedCrop: 'radish',
    tool: 'seed',
    over: false,
    won: false,
    dayLog: [],
    stats: { planted: 0, watered: 0, harvestedCount: 0, pestsSquashed: 0, weedsCleared: 0 },
  };
}

export function cropOf(plot) {
  return plot.crop ? CROPS[plot.crop] : null;
}

export function isMature(plot) {
  return plot.crop !== null && plot.progress >= 1 && !plot.withered;
}

// Growth stage 0..3 for drawing: 0 sprout, 1 growing, 2 nearly there, 3 mature.
export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.withered) return 4;
  if (plot.progress >= 1) return 3;
  if (plot.progress >= 0.66) return 2;
  if (plot.progress >= 0.33) return 1;
  return 0;
}

function sellPrice(game, cropId) {
  const crop = CROPS[cropId];
  const season = seasonOf(game.day);
  const bonus = crop.favourite === season.id ? FAVOURITE_SELL_BONUS : 1;
  return Math.round(crop.sellPrice * bonus);
}

export function plantPlot(game, index) {
  const plot = game.plots[index];
  if (game.over) return { ok: false, message: 'The season is over.' };
  if (plot.crop || plot.weed || plot.withered) return { ok: false, message: 'Clear this bed first.' };
  const cropId = game.selectedCrop;
  const crop = CROPS[cropId];
  if ((game.seeds[cropId] || 0) <= 0) {
    return { ok: false, message: `No ${crop.name} seeds left — buy more below.` };
  }
  game.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.dryDays = 0;
  plot.pestDays = 0;
  game.stats.planted += 1;
  return { ok: true, message: `${crop.name} planted. Keep it watered!` };
}

export function buySeeds(game, cropId, count) {
  const crop = CROPS[cropId];
  const cost = crop.seedPrice * count;
  if (game.coins < cost) return { ok: false, message: `Not enough coins for ${count} ${crop.name} seeds.` };
  game.coins -= cost;
  game.seeds[cropId] = (game.seeds[cropId] || 0) + count;
  return { ok: true, message: `Bought ${count} ${crop.name} seeds.` };
}

export function waterPlot(game, index) {
  const plot = game.plots[index];
  if (game.over) return { ok: false, message: 'The season is over.' };
  if (game.canLeft <= 0) return { ok: false, message: 'The can is empty — it refills tomorrow morning.' };
  if (plot.weed) return { ok: false, message: 'Pull the weed first.' };
  if (plot.moisture >= 100) return { ok: false, message: 'This bed is soaked already.' };
  plot.moisture = Math.min(100, plot.moisture + WATER_PER_CAN);
  game.canLeft -= 1;
  game.stats.watered += 1;
  return { ok: true, message: `Splish! Bed watered. Can: ${game.canLeft}/${CAN_CAPACITY}.` };
}

export function harvestPlot(game, index) {
  const plot = game.plots[index];
  if (!isMature(plot)) {
    if (plot.crop) return { ok: false, message: 'Not ripe yet — keep watering.' };
    return { ok: false, message: 'Nothing ripe here.' };
  }
  const crop = CROPS[plot.crop];
  const price = sellPrice(game, crop.id);
  game.coins += price;
  game.earned += price;
  game.harvested[crop.id] += 1;
  game.stats.harvestedCount += 1;
  plot.crop = null;
  plot.progress = 0;
  plot.pest = false;
  plot.pestDays = 0;
  const bonus = crop.favourite === seasonOf(game.day).id ? ' (season bonus!)' : '';
  return { ok: true, message: `Harvested a ${crop.name} — sold for ${price} coins${bonus}.`, coins: price };
}

export function clearPlot(game, index) {
  const plot = game.plots[index];
  if (plot.weed) {
    plot.weed = false;
    game.stats.weedsCleared += 1;
    return { ok: true, message: 'Weed pulled.' };
  }
  if (plot.withered) {
    plot.crop = null;
    plot.progress = 0;
    plot.withered = false;
    plot.dryDays = 0;
    return { ok: true, message: 'Withered plant cleared.' };
  }
  if (plot.crop) return { ok: false, message: 'That plant is still growing.' };
  return { ok: false, message: 'Nothing to clear here.' };
}

export function squashPest(game, index) {
  const plot = game.plots[index];
  if (!plot.pest) return { ok: false };
  plot.pest = false;
  plot.pestDays = 0;
  game.stats.pestsSquashed += 1;
  return { ok: true, message: 'Pest squashed!' };
}

// One click on a plot does the sensible thing: squash a pest first, harvest a
// ripe crop, then whatever the selected tool does.
export function clickPlot(game, index) {
  const plot = game.plots[index];
  if (plot.pest) return squashPest(game, index);
  if (isMature(plot)) return harvestPlot(game, index);
  if (game.tool === 'seed') return plantPlot(game, index);
  if (game.tool === 'water') return waterPlot(game, index);
  if (game.tool === 'shovel') return clearPlot(game, index);
  return harvestPlot(game, index);
}

function growOneDay(game) {
  const season = seasonOf(game.day);
  let grew = 0;
  let withered = 0;
  for (const plot of game.plots) {
    if (plot.pest) {
      // A pest blocks growth and withers the crop if it sits two days.
      plot.pestDays += 1;
      if (plot.crop && plot.pestDays >= 2) {
        plot.withered = true;
        withered += 1;
      }
      continue;
    }
    if (!plot.crop || plot.withered) {
      plot.moisture = Math.max(0, plot.moisture - WATER_DECAY_PER_DAY);
      continue;
    }
    if (plot.moisture >= GROWTH_MIN_MOISTURE) {
      const crop = CROPS[plot.crop];
      let rate = 1 / crop.days;
      if (crop.favourite === season.id) rate *= FAVOURITE_GROWTH_BONUS;
      if (plot.moisture >= 60) rate *= WELL_WATERED_BONUS;
      const before = plot.progress;
      plot.progress = Math.min(1, plot.progress + rate);
      if (plot.progress > before) grew += 1;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= DRY_DAYS_TO_WITHER) {
        plot.withered = true;
        withered += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - WATER_DECAY_PER_DAY);
  }
  return { grew, withered };
}

function spawnPestsAndWeeds(game) {
  const rng = game.rng;
  const day = game.day;
  const pestCount = Math.min(
    PESTS_MAX_PER_DAY,
    PESTS_BASE_PER_DAY + Math.floor((day - 1) / PESTS_EXTRA_EVERY_DAYS),
  );
  const planted = shuffle(rng, game.plots.map((p, i) => i).filter((i) => game.plots[i].crop && !game.plots[i].withered && !game.plots[i].pest));
  let pests = 0;
  for (let n = 0; n < pestCount && n < planted.length; n += 1) {
    game.plots[planted[n]].pest = true;
    game.plots[planted[n]].pestDays = 0;
    pests += 1;
  }
  let weeds = 0;
  const weedChance = WEED_CHANCE_PER_EMPTY_PLOT + WEED_CHANCE_PER_DAY * day;
  for (let i = 0; i < game.plots.length; i += 1) {
    const plot = game.plots[i];
    if (!plot.crop && !plot.weed && rng() < weedChance) {
      plot.weed = true;
      weeds += 1;
    }
  }
  return { pests, weeds };
}

// End the day: crops grow on damp beds, pests and weeds arrive, the calendar
// moves on. Returns a one-line summary for the toast.
export function endDay(game) {
  if (game.over) return { ok: false, message: 'The season is over.' };
  const { grew, withered } = growOneDay(game);
  game.day += 1;
  game.canLeft = CAN_CAPACITY;
  let summary = `Day ${game.day - 1} done: ${grew} crop${grew === 1 ? '' : 's'} grew`;
  if (withered > 0) summary += `, ${withered} withered`;
  if (game.day > TOTAL_DAYS) {
    game.over = true;
    // The festival judges what you earned over the season, not what is left
    // in your pocket after buying seeds.
    game.won = game.earned >= GOAL_COINS;
    game.dayLog.push(summary);
    return { ok: true, message: summary, ended: true };
  }
  const arrivals = spawnPestsAndWeeds(game);
  if (arrivals.pests > 0) summary += `, ${arrivals.pests} pest${arrivals.pests === 1 ? '' : 's'} arrived`;
  if (arrivals.weeds > 0) summary += `, ${arrivals.weeds} weed${arrivals.weeds === 1 ? '' : 's'} sprouted`;
  summary += `. Welcome to ${seasonOf(game.day).name}, day ${seasonDayOf(game.day)}.`;
  game.dayLog.push(summary);
  return { ok: true, message: summary, ended: false };
}

export function plotsWithCrop(game) {
  return game.plots.filter((p) => p.crop).length;
}

export function ripeCount(game) {
  return game.plots.filter((p) => isMature(p)).length;
}

export function cheapestSeedPrice(game) {
  return Math.min(...CROP_ORDER.map((id) => CROPS[id].seedPrice));
}

export function goalProgress(game) {
  return Math.min(1, game.earned / GOAL_COINS);
}
