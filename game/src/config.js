// Sunny Patch Garden — tuning, crops, seasons and layout.
// One clear job: every number the rest of the game reads lives here.

export const CANVAS_WIDTH = 1000;
export const CANVAS_HEIGHT = 660;

// The garden grid: 5 columns by 4 rows of beds.
export const GARDEN = {
  cols: 5,
  rows: 4,
  x: 212,
  y: 122,
  plotWidth: 144,
  plotHeight: 118,
  gapX: 8,
  gapY: 8,
};

export const SIDEBAR = { x: 8, y: 108, width: 192, height: 544 };
export const HEADER = { height: 104 };

// A season is 8 days; the year runs Spring, Summer, Autumn — 24 days in all.
export const DAYS_PER_SEASON = 8;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', light: '#e9f7dd', dayColor: '#8fce6e' },
  { id: 'summer', name: 'Summer', color: '#f2b705', light: '#fdf3cf', dayColor: '#f6c945' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', light: '#fdeeda', dayColor: '#eda06a' },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 24

export const GOAL_COINS = 500;
export const START_COINS = 20;
export const START_SEEDS = { radish: 2, tomato: 1, strawberry: 1, pumpkin: 0 };

// The watering can holds 8 waterings and refills each morning: with 20 beds,
// the gardener must choose which beds get water today.
export const CAN_CAPACITY = 8;

// Crops pay off on different schedules and the seasons reward different picks:
// a crop grows 30% faster and sells for 50% more in its favourite season.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', days: 2, seedPrice: 3, sellPrice: 5,
    favourite: null, leaf: '#3f9e4d', fruit: '#e2574c', blurb: 'Fast and cheap',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', days: 3, seedPrice: 6, sellPrice: 10,
    favourite: 'summer', leaf: '#2f8f3e', fruit: '#e23b2e', blurb: 'Summer star',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', days: 4, seedPrice: 9, sellPrice: 15,
    favourite: 'spring', leaf: '#3a9e4d', fruit: '#e83e6b', blurb: 'Spring sweet',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', days: 5, seedPrice: 12, sellPrice: 22,
    favourite: 'autumn', leaf: '#2e7d32', fruit: '#f08c1e', blurb: 'Autumn prize',
  },
};
export const CROP_ORDER = ['radish', 'tomato', 'strawberry', 'pumpkin'];

export const FAVOURITE_GROWTH_BONUS = 1.3;
export const FAVOURITE_SELL_BONUS = 1.5;

// Water: a plot watered today stays damp tomorrow. Crops only grow on a damp bed,
// and a bed left bone dry for two days lets its crop wither.
export const WATER_PER_CAN = 70;
export const WATER_DECAY_PER_DAY = 40;
export const GROWTH_MIN_MOISTURE = 20;
export const WELL_WATERED_BONUS = 1.15;
export const DRY_DAYS_TO_WITHER = 2;

// Pests and weeds arrive more often as the days pass.
export const PESTS_BASE_PER_DAY = 1;
export const PESTS_EXTRA_EVERY_DAYS = 6;
export const PESTS_MAX_PER_DAY = 3;
export const WEED_CHANCE_PER_EMPTY_PLOT = 0.04;
export const WEED_CHANCE_PER_DAY = 0.004;

export const TOOLS = {
  seed: 'seed',
  water: 'water',
  harvest: 'harvest',
  shovel: 'shovel',
};

export const PALETTE = {
  page: '#f6f1e3',
  panel: '#fffdf6',
  panelEdge: '#d8cfae',
  ink: '#3b3125',
  softInk: '#7a6c55',
  grass: '#8fc96a',
  grassDark: '#6db04e',
  soil: '#8a5a33',
  soilDry: '#a9713f',
  soilWet: '#6e4525',
  gold: '#f2b705',
  waterBlue: '#3fa7d6',
};
