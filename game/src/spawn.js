// The wave director: what falls, how fast, and how mean it gets. Waves are
// cleared by catching a quota of fruit; between waves nothing spawns.
import { spawnGap, shardChance, VIEW } from './config.js';
import { makeFruit, makeShard, makeComet } from './entities.js';
import { chance, range } from './rng.js';

export class Director {
  constructor() {
    this.timer = 0.6;
    this.cometTimer = 14;
    this.rng = Math.random;
  }

  reset() {
    this.timer = 0.6;
    this.cometTimer = 14;
  }

  update(dt, game, world) {
    if (game.mode !== 'playing') return;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = spawnGap(game.wave) * range(Math.random, 0.75, 1.25);
      // Never stack two shards on the same column: keep it readable.
      if (chance(Math.random, shardChance(game.wave))) {
        world.shards.push(makeShard(Math.random, game.wave));
      } else {
        world.fruits.push(makeFruit(Math.random, game.wave));
      }
      // Late waves sometimes drop a pair.
      if (game.wave >= 3 && chance(Math.random, 0.22)) {
        world.fruits.push(makeFruit(Math.random, game.wave));
      }
    }
    this.cometTimer -= dt;
    if (this.cometTimer <= 0) {
      this.cometTimer = range(Math.random, 16, 24);
      world.comets.push(makeComet(Math.random));
    }
  }
}
