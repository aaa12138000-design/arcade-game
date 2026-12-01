// Deterministic screenshot staging. ?shot=start|play|action|end&seed=N builds
// one frozen scene with the same renderer the live game uses, so a shot is a
// real render of the game's own code — just posed, the way a photographer
// poses a subject. Nothing here is edited or composited afterwards.
import { VIEW, GROUND_Y } from './config.js';
import { mulberry32, range, pick } from './rng.js';
import { FRUIT_COLORS } from './config.js';

function fruitAt(rng, x, y, color) {
  return {
    kind: 'fruit',
    color,
    hex: { amber: '#ffb02e', cyan: '#2ee6ff', magenta: '#ff4fd8' }[color],
    x,
    y,
    vy: 170,
    r: 17,
    rot: range(rng, 0, Math.PI * 2),
    vr: 1,
    wobble: 0,
    wobbleSpeed: 1.5,
    wobbleAmp: 12,
    baseX: x,
  };
}

function shardAt(rng, x, y) {
  return {
    kind: 'shard',
    x,
    y,
    vy: 200,
    vx: 0,
    r: 21,
    rot: range(rng, 0, Math.PI * 2),
    vr: 1.5,
    spikes: 8,
  };
}

export function stageShot(game, world, name, seed) {
  const rng = mulberry32(seed || 7);
  world.fruits = [];
  world.shards = [];
  world.comets = [];
  world.particles = [];
  world.popups = [];
  game.flash = 0;
  game.shake = 0;
  game.banner = null;

  if (name === 'start') {
    game.mode = 'title';
    game.best = 4860;
    game.droneX = 640;
    for (let i = 0; i < 7; i++) {
      world.fruits.push(fruitAt(rng, range(rng, 90, VIEW.w - 90), range(rng, 90, 480), pick(rng, FRUIT_COLORS)));
    }
    world.shards.push(shardAt(rng, 180, 300));
    world.shards.push(shardAt(rng, 1100, 210));
    return;
  }

  if (name === 'play') {
    game.mode = 'playing';
    game.score = 1250;
    game.lives = 3;
    game.wave = 3;
    game.combo = 4;
    game.streakColor = 'amber';
    game.caught = 31;
    game.caughtThisWave = 7;
    game.bonusColor = 'amber';
    game.droneX = 620;
    game.droneTilt = 0.3;
    const cols = ['amber', 'amber', 'cyan', 'magenta', 'cyan', 'amber'];
    const xs = [300, 470, 620, 780, 900, 1040];
    const ys = [120, 220, 180, 320, 130, 260];
    cols.forEach((c, i) => world.fruits.push(fruitAt(rng, xs[i], ys[i], c)));
    world.shards.push(shardAt(rng, 200, 180));
    world.shards.push(shardAt(rng, 980, 380));
    world.popups.push({ x: 620, y: 480, text: '+40', hex: '#ffb02e', life: 0.9, maxLife: 1.1, big: false });
    for (let i = 0; i < 14; i++) {
      world.particles.push({
        x: 620 + range(rng, -40, 40),
        y: 520 + range(rng, -24, 24),
        vx: range(rng, -90, 90),
        vy: range(rng, -120, -20),
        r: range(rng, 2, 5),
        hex: '#ffb02e',
        life: 0.5,
        maxLife: 0.8,
      });
    }
    return;
  }

  if (name === 'action') {
    game.mode = 'playing';
    game.score = 3420;
    game.lives = 2;
    game.wave = 5;
    game.combo = 6;
    game.streakColor = 'cyan';
    game.caught = 74;
    game.caughtThisWave = 11;
    game.bonusColor = 'cyan';
    game.droneX = 700;
    game.droneDir = 1;
    game.droneTilt = 0.8;
    game.dashTime = 0.1;
    game.dashCooldown = 1.2;
    game.shake = 0.12;
    world.comets.push({
      kind: 'comet',
      x: 760,
      y: 470,
      vy: 420,
      vx: 20,
      r: 20,
      rot: 0,
      trail: [
        { x: 742, y: 380 }, { x: 746, y: 398 }, { x: 749, y: 414 },
        { x: 752, y: 430 }, { x: 755, y: 446 }, { x: 758, y: 458 },
      ],
    });
    world.fruits.push(fruitAt(rng, 560, 560, 'cyan'));
    world.fruits.push(fruitAt(rng, 900, 200, 'magenta'));
    world.fruits.push(fruitAt(rng, 340, 150, 'amber'));
    world.shards.push(shardAt(rng, 420, 420));
    world.shards.push(shardAt(rng, 1060, 300));
    world.popups.push({ x: 700, y: 500, text: 'GRAZE! +5', hex: '#2ee6ff', life: 0.9, maxLife: 1.1, big: true });
    world.popups.push({ x: 760, y: 430, text: '+300', hex: '#ffd94d', life: 0.8, maxLife: 1.1, big: true });
    for (let i = 0; i < 22; i++) {
      world.particles.push({
        x: 700 + range(rng, -60, 60),
        y: 540 + range(rng, -30, 30),
        vx: range(rng, -160, 160),
        vy: range(rng, -160, 40),
        r: range(rng, 2, 5.5),
        hex: i % 2 ? '#2ee6ff' : '#ffd94d',
        life: 0.6,
        maxLife: 0.9,
      });
    }
    return;
  }

  // end
  game.mode = 'gameover';
  game.score = 4860;
  game.best = 4860;
  game.lives = 0;
  game.wave = 7;
  game.caught = 87;
  game.caughtThisWave = 4;
  game.droneX = 640;
  world.fruits.push(fruitAt(rng, 300, 200, 'amber'));
  world.fruits.push(fruitAt(rng, 980, 150, 'magenta'));
  world.shards.push(shardAt(rng, 500, 260));
  world.shards.push(shardAt(rng, 820, 330));
}

export const SHOT_NAMES = ['start', 'play', 'action', 'end'];
