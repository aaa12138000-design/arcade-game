// The game's state machine and its score: modes, lives, waves, the combo
// streak and every point that is ever awarded. No drawing here, no input.
import {
  MAX_LIVES,
  FRUIT_VALUE,
  COMET_VALUE,
  GRAZE_BONUS,
  GRAZE_BAND,
  MAX_COMBO,
  WAVE_QUOTA,
  WAVE_BONUS,
  WAVE_BREATHER,
  GROUND_Y,
  FRUIT_LABEL,
} from './config.js';
import { FRUIT_COLORS } from './config.js';

export class Game {
  constructor() {
    this.mode = 'title'; // title | playing | waveclear | gameover
    this.paused = false;
    this.score = 0;
    this.best = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.streakColor = null;
    this.caught = 0;
    this.caughtThisWave = 0;
    this.bonusColor = 'amber';
    this.bonusTimer = 8;
    this.breather = 0;
    this.invuln = 0;
    this.shake = 0;
    this.flash = 0;
    this.flashHex = '#ffffff';
    this.time = 0;
    this.dashCooldown = 0;
    this.dashTime = 0;
    this.banner = null; // { text, sub, life, maxLife }
    this.droneX = 640;
    this.droneDir = 1;
    this.droneTilt = 0;
  }

  start() {
    this.mode = 'playing';
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.streakColor = null;
    this.caught = 0;
    this.caughtThisWave = 0;
    this.bonusColor = FRUIT_COLORS[Math.floor(Math.random() * FRUIT_COLORS.length)];
    this.bonusTimer = 8;
    this.breather = 0;
    this.invuln = 0;
    this.shake = 0;
    this.flash = 0;
    this.banner = { text: 'WAVE 1', sub: 'CATCH THE STAR-FRUIT — DODGE THE SHARDS', life: 1.6, maxLife: 1.6 };
    this.droneX = 640;
    this.dashCooldown = 0;
    this.dashTime = 0;
  }

  toGameOver() {
    this.mode = 'gameover';
    if (this.score > this.best) this.best = this.score;
  }

  tick(dt) {
    this.time += dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.5);
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashTime > 0) this.dashTime -= dt;
    if (this.banner) {
      this.banner.life -= dt;
      if (this.banner.life <= 0) this.banner = null;
    }
    if (this.mode === 'playing') {
      this.bonusTimer -= dt;
      if (this.bonusTimer <= 0) {
        this.bonusTimer = 8;
        const others = FRUIT_COLORS.filter((c) => c !== this.bonusColor);
        this.bonusColor = others[Math.floor(Math.random() * others.length)];
      }
    }
    if (this.mode === 'waveclear') {
      this.breather -= dt;
      if (this.breather <= 0) {
        this.wave += 1;
        this.caughtThisWave = 0;
        this.mode = 'playing';
        this.banner = { text: 'WAVE ' + this.wave, sub: 'FASTER — MORE SHARDS', life: 1.6, maxLife: 1.6 };
      }
    }
  }

  // Catching the same colour twice in a row raises the multiplier; any other
  // colour, a miss, or a shard hit drops it back to one.
  catchFruit(fruit, graze) {
    if (this.streakColor === fruit.color) {
      this.combo = Math.min(MAX_COMBO, this.combo + 1);
    } else {
      this.combo = 1;
      this.streakColor = fruit.color;
    }
    let points = FRUIT_VALUE * this.combo;
    let bonus = false;
    if (fruit.color === this.bonusColor) {
      points *= 2;
      bonus = true;
    }
    if (graze) points += GRAZE_BONUS;
    this.score += points;
    this.caught += 1;
    this.caughtThisWave += 1;
    if (this.caughtThisWave >= WAVE_QUOTA(this.wave)) {
      this.score += WAVE_BONUS;
      this.mode = 'waveclear';
      this.breather = WAVE_BREATHER;
      this.banner = {
        text: 'WAVE ' + this.wave + ' CLEAR!',
        sub: '+' + WAVE_BONUS + ' BONUS — GET READY',
        life: WAVE_BREATHER,
        maxLife: WAVE_BREATHER,
      };
    }
    return { points, bonus, graze };
  }

  catchComet(comet) {
    this.combo = Math.min(MAX_COMBO, this.combo + 1);
    const points = COMET_VALUE * this.combo;
    this.score += points;
    this.caught += 1;
    this.caughtThisWave += 1;
    if (this.caughtThisWave >= WAVE_QUOTA(this.wave)) {
      this.score += WAVE_BONUS;
      this.mode = 'waveclear';
      this.breather = WAVE_BREATHER;
      this.banner = {
        text: 'WAVE ' + this.wave + ' CLEAR!',
        sub: '+' + WAVE_BONUS + ' BONUS — GET READY',
        life: WAVE_BREATHER,
        maxLife: WAVE_BREATHER,
      };
    }
    return points;
  }

  missFruit() {
    this.combo = 0;
    this.streakColor = null;
  }

  hitShard() {
    if (this.invuln > 0 || this.mode !== 'playing') return false;
    this.lives -= 1;
    this.combo = 0;
    this.streakColor = null;
    this.invuln = 1.6;
    this.shake = 0.55;
    this.flash = 0.6;
    this.flashHex = '#ff2e4d';
    if (this.lives <= 0) this.toGameOver();
    return true;
  }

  get quota() {
    return WAVE_QUOTA(this.wave);
  }

  get bonusLabel() {
    return FRUIT_LABEL[this.bonusColor];
  }

  // Fruit is caught when it reaches the drone's basket: close in x, and at
  // the drone's height. A catch near the ground line is a graze.
  catchBand(fruit) {
    const dx = Math.abs(fruit.x - this.droneX);
    const inX = dx < 56;
    const inY = fruit.y > 540 && fruit.y < 640;
    const graze = fruit.y > GROUND_Y - GRAZE_BAND;
    return { caught: inX && inY, graze: inX && inY && graze };
  }

  shardHits(shard) {
    const dx = shard.x - this.droneX;
    const dy = shard.y - 596;
    return dx * dx + dy * dy < (shard.r + 26) * (shard.r + 26);
  }
}
