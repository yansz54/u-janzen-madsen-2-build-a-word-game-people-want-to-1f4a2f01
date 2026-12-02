// BLENDSMITH — config: the numbers that shape a game of portmanteau forging.
// One game: 3 rounds, 4 blends a round, 30 seconds a blend, 3 lives.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BLENDS_PER_ROUND = 4;
export const ROUNDS = [
  { name: 'THE FORGE', tier: 1, note: 'famous blends' },
  { name: 'THE FOUNDRY', tier: 2, note: 'trickier blends' },
  { name: 'MASTER SMITH', tier: 3, note: 'rare blends' },
];
export const BLEND_TIME = 30;
export const LIVES = 3;
export const MAX_WRONG_SUBMITS = 3;
export const WRONG_TIME_PENALTY = 5;
export const HINT_COST = 25;
export const BASE_POINTS = 100;
export const TIME_BONUS_PER_SECOND = 5;
export const STREAK_BONUS = 25;
export const BEST_KEY = 'blendsmith-best';
export const BANK_SIZE = 72;
