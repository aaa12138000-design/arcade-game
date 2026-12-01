// VOID ORCHARD — tuning. One place for every number that shapes the game,
// so balancing never means hunting through logic files.
export const VIEW = { w: 1280, h: 720 };

export const GROUND_Y = 648; // fruit that reaches this line is missed
export const DRONE = {
  y: 596,
  w: 96,
  h: 36,
  radius: 42, // catch-zone half width
  speed: 620, // px per second
  dashSpeed: 1250,
  dashTime: 0.16, // seconds of burst
  dashCooldown: 2.0, // seconds before the next dash
};

export const FRUIT_COLORS = ['amber', 'cyan', 'magenta'];
export const FRUIT_HEX = {
  amber: '#ffb02e',
  cyan: '#2ee6ff',
  magenta: '#ff4fd8',
};
export const FRUIT_LABEL = { amber: 'AMBER', cyan: 'CYAN', magenta: 'MAGENTA' };

export const FRUIT_VALUE = 10; // points per fruit, times the combo
export const COMET_VALUE = 50; // golden comet, times the combo
export const GRAZE_BONUS = 5; // catching within GRAZE_BAND of the ground
export const GRAZE_BAND = 64; // px above GROUND_Y that counts as a graze
export const WAVE_BONUS = 100; // points for clearing a wave
export const MAX_COMBO = 8; // combo multiplier caps here
export const MAX_LIVES = 3;

export const WAVE_QUOTA = (wave) => 10 + wave * 2; // fruit to catch to clear a wave
export const WAVE_BREATHER = 2.5; // seconds between waves

// Spawn pacing: base gap shrinks and shard share grows as waves rise.
export const spawnGap = (wave) => Math.max(0.34, 0.78 - wave * 0.055);
export const shardChance = (wave) => Math.min(0.42, 0.16 + wave * 0.03);
export const fallSpeed = (wave) => 150 + wave * 22;

export const FONT = '"Trebuchet MS", Verdana, sans-serif';
