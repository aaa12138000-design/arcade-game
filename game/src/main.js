// VOID ORCHARD — bootstrap and game loop. Owns the canvas, the frame loop,
// collisions and the transitions between title, play, wave-clear and game
// over. Rendering lives in render.js, rules in state.js, spawning in spawn.js.
import { VIEW, DRONE, GROUND_Y } from './config.js';
import { Game } from './state.js';
import { Director } from './spawn.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import {
  burst,
  makeFruit,
  makePopup,
  updateFalling,
  updateParticles,
  updatePopups,
  fellPastGround,
} from './entities.js';
import {
  drawBackground,
  drawWorld,
  drawHud,
  drawTitle,
  drawGameOver,
  drawPaused,
  drawFlash,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const game = new Game();
const world = { fruits: [], shards: [], comets: [], particles: [], popups: [] };
const director = new Director();
const input = new Input(canvas);
input.attach();
const sound = new SoundEngine();

let lastTime = 0;
let running = true;

function resetWorld() {
  world.fruits = [];
  world.shards = [];
  world.comets = [];
  world.particles = [];
  world.popups = [];
  director.reset();
}

function startGame() {
  resetWorld();
  game.start();
  sound.ensure();
  sound.start();
}

function shakeOffset() {
  if (game.shake <= 0) return { x: 0, y: 0 };
  const s = game.shake * 14;
  return { x: (Math.random() - 0.5) * s, y: (Math.random() - 0.5) * s };
}

function steerDrone(dt) {
  // Mouse leads when it has moved; keys steer relative to it.
  if (input.mouseX !== null && input.axis() === 0) {
    const target = Math.max(50, Math.min(VIEW.w - 50, input.mouseX));
    const diff = target - game.droneX;
    const step = DRONE.speed * 1.35 * dt;
    game.droneX += Math.abs(diff) < step ? diff : Math.sign(diff) * step;
    game.droneDir = diff >= 0 ? 1 : -1;
    game.droneTilt += ((Math.sign(diff) * 0.5) - game.droneTilt) * Math.min(1, dt * 10);
  } else {
    const axis = input.axis();
    if (axis !== 0) {
      game.droneDir = axis;
      game.droneX += axis * DRONE.speed * dt;
      game.droneTilt += (axis * 0.6 - game.droneTilt) * Math.min(1, dt * 10);
    } else {
      game.droneTilt += (0 - game.droneTilt) * Math.min(1, dt * 8);
    }
    game.droneX = Math.max(50, Math.min(VIEW.w - 50, game.droneX));
  }
  game.droneX = Math.max(50, Math.min(VIEW.w - 50, game.droneX));

  // Dash: a burst of speed in the direction of travel.
  if (input.consumeDash() && game.dashCooldown <= 0 && game.mode === 'playing' && !game.paused) {
    game.dashTime = DRONE.dashTime;
    game.dashCooldown = DRONE.dashCooldown;
    sound.ensure();
    sound.dash();
  }
  if (game.dashTime > 0) {
    game.droneX += game.droneDir * DRONE.dashSpeed * dt;
    game.droneX = Math.max(50, Math.min(VIEW.w - 50, game.droneX));
    burst(world.particles, game.droneX - game.droneDir * 40, DRONE.y, '#2ee6ff', 2, 120, 0.4);
  }
}

function updatePlaying(dt) {
  director.update(dt, game, world);
  steerDrone(dt);

  for (let i = world.fruits.length - 1; i >= 0; i--) {
    const f = world.fruits[i];
    updateFalling(f, dt);
    const band = game.catchBand(f);
    if (band.caught) {
      const result = game.catchFruit(f, band.graze);
      burst(world.particles, f.x, f.y, f.hex, 12, 200, 0.6);
      let text = '+' + result.points;
      if (result.bonus) text += ' BONUS ×2';
      if (result.graze) text += ' GRAZE';
      makePopup(world.popups, f.x, f.y - 24, text, f.hex, result.bonus || result.graze);
      sound.ensure();
      sound.catchFruit(game.combo, result.bonus);
      if (result.graze) sound.graze();
      if (game.mode === 'waveclear') sound.waveClear();
      world.fruits.splice(i, 1);
    } else if (fellPastGround(f)) {
      game.missFruit();
      burst(world.particles, f.x, GROUND_Y, '#8a7fb0', 5, 90, 0.4);
      sound.ensure();
      sound.miss();
      world.fruits.splice(i, 1);
    }
  }

  for (let i = world.shards.length - 1; i >= 0; i--) {
    const s = world.shards[i];
    updateFalling(s, dt);
    if (game.shardHits(s)) {
      const died = game.lives - 1 <= 0;
      if (game.hitShard()) {
        burst(world.particles, s.x, s.y, '#ff2e4d', 22, 320, 0.8);
        makePopup(world.popups, game.droneX, DRONE.y - 60, died ? '' : '-1 LIFE', '#ff2e4d', true);
        sound.ensure();
        sound.shardHit();
        if (game.mode === 'gameover') sound.gameOver();
      }
      world.shards.splice(i, 1);
    } else if (fellPastGround(s)) {
      world.shards.splice(i, 1);
    }
  }

  for (let i = world.comets.length - 1; i >= 0; i--) {
    const c = world.comets[i];
    updateFalling(c, dt);
    const dx = Math.abs(c.x - game.droneX);
    if (dx < 58 && c.y > 540 && c.y < 640) {
      const points = game.catchComet(c);
      burst(world.particles, c.x, c.y, '#ffd94d', 26, 340, 0.9);
      makePopup(world.popups, c.x, c.y - 24, 'COMET +' + points, '#ffd94d', true);
      sound.ensure();
      sound.comet();
      if (game.mode === 'waveclear') sound.waveClear();
      world.comets.splice(i, 1);
    } else if (fellPastGround(c)) {
      world.comets.splice(i, 1);
    }
  }

  updateParticles(world.particles, dt);
  updatePopups(world.popups, dt);
}

function update(dt) {
  game.tick(dt);
  sound.update(dt, game.mode === 'playing' && !game.paused);

  if (input.wasPressed('m')) sound.setMuted(!sound.muted);
  if (game.mode === 'playing' && input.wasPressed('p')) game.paused = !game.paused;
  if (game.paused) return;

  if (game.mode === 'title') {
    // A gentle demo: fruit drifts down behind the title.
    if (world.fruits.length < 6 && Math.random() < dt * 0.7) {
      world.fruits.push(makeFruit(Math.random, 1));
    }
    for (let i = world.fruits.length - 1; i >= 0; i--) {
      updateFalling(world.fruits[i], dt * 0.5);
      if (fellPastGround(world.fruits[i])) world.fruits.splice(i, 1);
    }
    updateParticles(world.particles, dt);
    if (input.wasPressed('Enter') || input.wasPressed(' ') || input.mouseDown) {
      input.mouseDown = false;
      startGame();
    }
    return;
  }

  if (game.mode === 'gameover') {
    updateParticles(world.particles, dt);
    updatePopups(world.popups, dt);
    if (input.wasPressed('r') || input.wasPressed('Enter') || input.mouseDown) {
      input.mouseDown = false;
      startGame();
    }
    return;
  }

  if (game.mode === 'playing' || game.mode === 'waveclear') {
    if (game.mode === 'playing') updatePlaying(dt);
    else {
      // Breather: leftovers drift down, the drone still steers.
      steerDrone(dt);
      for (let i = world.fruits.length - 1; i >= 0; i--) {
        updateFalling(world.fruits[i], dt);
        if (fellPastGround(world.fruits[i])) world.fruits.splice(i, 1);
      }
      for (let i = world.shards.length - 1; i >= 0; i--) {
        updateFalling(world.shards[i], dt);
        if (fellPastGround(world.shards[i])) world.shards.splice(i, 1);
      }
      updateParticles(world.particles, dt);
      updatePopups(world.popups, dt);
    }
  }
}

function render(time) {
  const off = shakeOffset();
  ctx.save();
  ctx.translate(off.x, off.y);
  drawBackground(ctx, time);
  if (game.mode === 'title') {
    drawWorld(ctx, game, world, time);
    drawTitle(ctx, game, time);
  } else {
    drawWorld(ctx, game, world, time);
    drawHud(ctx, game);
    if (game.mode === 'gameover') drawGameOver(ctx, game);
    if (game.paused) drawPaused(ctx);
  }
  ctx.restore();
  drawFlash(ctx, game);
}

function frame(ts) {
  if (!running) return;
  const time = ts / 1000;
  const dt = Math.min(0.05, lastTime ? (ts - lastTime) / 1000 : 0.016);
  lastTime = ts;
  update(dt);
  render(time);
  input.endFrame();
  requestAnimationFrame(frame);
}

// A staged screenshot (?shot=start|play|action|end) renders one frozen frame.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || 7);
  stageShot(game, world, shot, seed);
  // Render at a moment when the title's pulsing prompt is at full brightness.
  render(0.4);
  document.title = 'VOID ORCHARD — ' + shot;
} else {
  requestAnimationFrame(frame);
}

// A small handle for the maker's own play-tests: read state, or drop one
// item right above the drone to exercise a catch or a hit for real.
window.__voidOrchard = {
  get game() {
    return game;
  },
  get world() {
    return world;
  },
  start: startGame,
  dropFruit(color) {
    const f = makeFruit(Math.random, game.wave);
    f.color = color || 'amber';
    f.hex = { amber: '#ffb02e', cyan: '#2ee6ff', magenta: '#ff4fd8' }[f.color];
    f.x = game.droneX;
    f.y = DRONE.y - 120;
    f.vy = 260;
    world.fruits.push(f);
  },
  dropShard() {
    world.shards.push({
      kind: 'shard',
      x: game.droneX,
      y: DRONE.y - 120,
      vy: 260,
      vx: 0,
      r: 21,
      rot: 0,
      vr: 1,
      spikes: 8,
    });
  },
};
