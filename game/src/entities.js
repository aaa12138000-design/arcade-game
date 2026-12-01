// Everything that falls, bursts or floats: star-fruit, meteor shards, golden
// comets, juice particles and floating score popups. Factories only — the
// game loop owns movement and the renderer owns drawing.
import { FRUIT_COLORS, FRUIT_HEX, VIEW, GROUND_Y } from './config.js';
import { pick, range } from './rng.js';

export function makeFruit(rng, wave, x) {
  const color = pick(rng, FRUIT_COLORS);
  return {
    kind: 'fruit',
    color,
    hex: FRUIT_HEX[color],
    x: x !== undefined ? x : range(rng, 40, VIEW.w - 40),
    y: -30,
    vy: range(rng, 150, 190) + wave * 22,
    r: 17,
    rot: range(rng, 0, Math.PI * 2),
    vr: range(rng, -1.6, 1.6),
    wobble: range(rng, 0, Math.PI * 2),
    wobbleSpeed: range(rng, 1.2, 2.4),
    wobbleAmp: range(rng, 8, 26),
    baseX: 0,
  };
}

export function makeShard(rng, wave, x) {
  return {
    kind: 'shard',
    x: x !== undefined ? x : range(rng, 40, VIEW.w - 40),
    y: -30,
    vy: range(rng, 170, 220) + wave * 26,
    vx: range(rng, -40, 40),
    r: 21,
    rot: range(rng, 0, Math.PI * 2),
    vr: range(rng, -2.4, 2.4),
    spikes: 7 + Math.floor(rng() * 3),
  };
}

export function makeComet(rng, x) {
  return {
    kind: 'comet',
    x: x !== undefined ? x : range(rng, 80, VIEW.w - 80),
    y: -40,
    vy: range(rng, 380, 460),
    vx: range(rng, -30, 30),
    r: 20,
    rot: 0,
    trail: [],
  };
}

export function burst(particles, x, y, hex, count, speed, life) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.65);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      r: 2 + Math.random() * 3.5,
      hex,
      life: life * (0.6 + Math.random() * 0.4),
      maxLife: life,
    });
  }
}

export function makePopup(popups, x, y, text, hex, big) {
  popups.push({ x, y, text, hex, life: 1.1, maxLife: 1.1, big: !!big });
}

export function updateFalling(item, dt) {
  if (item.kind === 'fruit') {
    item.wobble += item.wobbleSpeed * dt;
    item.baseX = item.baseX || item.x;
    item.x = item.baseX + Math.sin(item.wobble) * item.wobbleAmp;
    item.y += item.vy * dt;
    item.rot += item.vr * dt;
  } else if (item.kind === 'shard') {
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    item.rot += item.vr * dt;
    if (item.x < 24) { item.x = 24; item.vx = Math.abs(item.vx); }
    if (item.x > VIEW.w - 24) { item.x = VIEW.w - 24; item.vx = -Math.abs(item.vx); }
  } else if (item.kind === 'comet') {
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    item.trail.push({ x: item.x, y: item.y });
    if (item.trail.length > 14) item.trail.shift();
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function updatePopups(popups, dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.y -= 46 * dt;
    p.life -= dt;
    if (p.life <= 0) popups.splice(i, 1);
  }
}

export function fellPastGround(item) {
  return item.y - item.r > GROUND_Y;
}
