// Every pixel the game shows. The HUD is drawn on the canvas so it is part
// of every screenshot: score across the top, lives top-left, wave top-right,
// combo under the score, and the final score on the game-over panel.
import {
  VIEW,
  GROUND_Y,
  DRONE,
  FRUIT_HEX,
  MAX_LIVES,
  FONT,
} from './config.js';
import { mulberry32, range } from './rng.js';

// A fixed star field, seeded once: the sky looks the same on every load.
const stars = [];
{
  const rng = mulberry32(20261201);
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: range(rng, 0, VIEW.w),
      y: range(rng, 0, 560),
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      sp: range(rng, 0.6, 2.2),
    });
  }
}

function starPath(ctx, x, y, r, points, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * inner;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, '#0b0620');
  sky.addColorStop(0.55, '#160a3a');
  sky.addColorStop(1, '#241145');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Nebula blobs.
  const blobs = [
    [220, 150, 260, 'rgba(255,79,216,0.10)'],
    [980, 110, 300, 'rgba(46,230,255,0.09)'],
    [640, 420, 320, 'rgba(255,176,46,0.07)'],
  ];
  for (const [x, y, r, c] of blobs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * s.sp + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Distant orchard hills.
  ctx.fillStyle = '#1b0f38';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(320, GROUND_Y - 46, 640, GROUND_Y - 8);
  ctx.quadraticCurveTo(960, GROUND_Y + 30, VIEW.w, GROUND_Y - 18);
  ctx.lineTo(VIEW.w, VIEW.h);
  ctx.lineTo(0, VIEW.h);
  ctx.closePath();
  ctx.fill();

  // Ground line and glow.
  ctx.strokeStyle = 'rgba(46,230,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(VIEW.w, GROUND_Y);
  ctx.stroke();
  const glow = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 34);
  glow.addColorStop(0, 'rgba(46,230,255,0.18)');
  glow.addColorStop(1, 'rgba(46,230,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, GROUND_Y, VIEW.w, 34);
}

export function drawDrone(ctx, game, time) {
  const x = game.droneX;
  const y = DRONE.y;
  const blink = game.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(game.droneTilt * 0.22);
  if (blink) ctx.globalAlpha = 0.35;

  // Thruster flame.
  const flame = 14 + Math.sin(time * 34) * 5 + (game.dashTime > 0 ? 16 : 0);
  const fg = ctx.createLinearGradient(0, 16, 0, 16 + flame);
  fg.addColorStop(0, '#ffe08a');
  fg.addColorStop(0.5, '#ff7a2e');
  fg.addColorStop(1, 'rgba(255,46,77,0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-9, 14);
  ctx.lineTo(9, 14);
  ctx.lineTo(0, 16 + flame);
  ctx.closePath();
  ctx.fill();

  // Dash trail.
  if (game.dashTime > 0) {
    ctx.strokeStyle = 'rgba(46,230,255,0.7)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-game.droneDir * i * 16, -6 + i * 4);
      ctx.lineTo(-game.droneDir * i * 26, -6 + i * 4);
      ctx.stroke();
    }
  }

  // Hull: a little harvest basket-ship.
  const hg = ctx.createLinearGradient(0, -18, 0, 18);
  hg.addColorStop(0, '#3ec6ff');
  hg.addColorStop(0.5, '#1b7fd4');
  hg.addColorStop(1, '#0d4d8f');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-46, -4);
  ctx.quadraticCurveTo(-48, 14, -30, 16);
  ctx.lineTo(30, 16);
  ctx.quadraticCurveTo(48, 14, 46, -4);
  ctx.quadraticCurveTo(20, -14, 0, -14);
  ctx.quadraticCurveTo(-20, -14, -46, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(223,233,255,0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Canopy.
  ctx.fillStyle = 'rgba(190,240,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(0, -8, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Basket weave.
  ctx.strokeStyle = 'rgba(11,6,32,0.55)';
  ctx.lineWidth = 2;
  for (const bx of [-28, -10, 10, 28]) {
    ctx.beginPath();
    ctx.moveTo(bx, -2);
    ctx.lineTo(bx, 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFruitShape(ctx, item, time) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot);
  ctx.shadowColor = item.hex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = item.hex;
  starPath(ctx, 0, 0, item.r + 3, 5, 0.55);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  starPath(ctx, -3, -4, 5, 5, 0.55);
  ctx.fill();
  ctx.fillStyle = '#1b0f38';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShardShape(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot);
  ctx.shadowColor = '#ff2e4d';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#3a3348';
  ctx.beginPath();
  for (let i = 0; i < item.spikes * 2; i++) {
    const rad = i % 2 === 0 ? item.r + 7 : item.r * 0.55;
    const a = (i * Math.PI) / item.spikes;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff2e4d';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd7de';
  ctx.beginPath();
  ctx.arc(-2, -2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCometShape(ctx, item, time) {
  ctx.save();
  // Trail.
  for (let i = 0; i < item.trail.length; i++) {
    const t = item.trail[i];
    const f = i / item.trail.length;
    ctx.globalAlpha = f * 0.55;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 4 + f * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.translate(item.x, item.y);
  ctx.shadowColor = '#ffd94d';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffe98a';
  starPath(ctx, 0, 0, item.r + 6, 4, 0.45);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6c8';
  starPath(ctx, 0, 0, 9, 4, 0.45);
  ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, game, world, time) {
  for (const f of world.fruits) drawFruitShape(ctx, f, time);
  for (const s of world.shards) drawShardShape(ctx, s);
  for (const c of world.comets) drawCometShape(ctx, c, time);

  for (const p of world.particles) {
    const f = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = f;
    ctx.fillStyle = p.hex;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * f + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const p of world.popups) {
    const f = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = Math.min(1, f * 1.6);
    ctx.fillStyle = p.hex;
    ctx.font = (p.big ? 'bold 30px ' : 'bold 22px ') + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  // The title screen poses falling fruit behind the text; the drone only
  // appears once play starts, so it never collides with the title lines.
  if (game.mode !== 'title') drawDrone(ctx, game, time);
}

function livesIcons(ctx, game) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfe9ff';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < MAX_LIVES; i++) {
    const x = 34 + i * 34;
    const y = 52;
    ctx.save();
    ctx.translate(x, y);
    if (i < game.lives) {
      ctx.fillStyle = '#3ec6ff';
      ctx.beginPath();
      ctx.moveTo(-13, -2);
      ctx.quadraticCurveTo(-13, 6, -8, 7);
      ctx.lineTo(8, 7);
      ctx.quadraticCurveTo(13, 6, 13, -2);
      ctx.quadraticCurveTo(0, -8, -13, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(190,240,255,0.92)';
      ctx.beginPath();
      ctx.ellipse(0, -3, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(223,233,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-13, -2);
      ctx.quadraticCurveTo(-13, 6, -8, 7);
      ctx.lineTo(8, 7);
      ctx.quadraticCurveTo(13, 6, 13, -2);
      ctx.quadraticCurveTo(0, -8, -13, -2);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawHud(ctx, game) {
  // Score across the top, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dfe9ff';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillText('SCORE', VIEW.w / 2, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px ' + FONT;
  ctx.shadowColor = 'rgba(46,230,255,0.8)';
  ctx.shadowBlur = 14;
  ctx.fillText(String(game.score).padStart(6, '0'), VIEW.w / 2, 68);
  ctx.shadowBlur = 0;

  // Combo meter under the score.
  if (game.combo > 1) {
    const label = 'COMBO ×' + game.combo;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillStyle = FRUIT_HEX[game.streakColor] || '#ffffff';
    ctx.fillText(label, VIEW.w / 2, 98);
    const w = 120;
    const frac = game.combo / 8;
    ctx.fillStyle = 'rgba(223,233,255,0.25)';
    roundRect(ctx, VIEW.w / 2 - w / 2, 106, w, 6, 3);
    ctx.fill();
    ctx.fillStyle = FRUIT_HEX[game.streakColor] || '#ffffff';
    roundRect(ctx, VIEW.w / 2 - w / 2, 106, w * frac, 6, 3);
    ctx.fill();
  }

  livesIcons(ctx, game);

  // Wave top-right, with the quota progress.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#dfe9ff';
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillText('WAVE', VIEW.w - 24, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px ' + FONT;
  ctx.fillText(String(game.wave), VIEW.w - 24, 68);
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillStyle = '#9fb2d8';
  ctx.fillText('FRUIT ' + game.caughtThisWave + '/' + game.quota, VIEW.w - 24, 94);
  ctx.fillStyle = FRUIT_HEX[game.bonusColor];
  ctx.fillText('BONUS ● ' + game.bonusLabel + ' ×2', VIEW.w - 24, 116);

  // Dash readiness, bottom-left; credits, bottom-right.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px ' + FONT;
  if (game.dashCooldown > 0) {
    ctx.fillStyle = 'rgba(159,178,216,0.8)';
    ctx.fillText('DASH ' + Math.ceil(game.dashCooldown * 10) / 10 + 's', 24, VIEW.h - 20);
  } else {
    ctx.fillStyle = '#2ee6ff';
    ctx.fillText('DASH READY  [SPACE]', 24, VIEW.h - 20);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fb2d8';
  ctx.fillText('CREDIT 01', VIEW.w - 24, VIEW.h - 20);

  // Centre banner.
  if (game.banner) {
    const f = Math.min(1, game.banner.life / (game.banner.maxLife * 0.4));
    ctx.globalAlpha = Math.min(1, f * 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px ' + FONT;
    ctx.shadowColor = 'rgba(255,176,46,0.9)';
    ctx.shadowBlur = 24;
    ctx.fillText(game.banner.text, VIEW.w / 2, 300);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillStyle = '#ffe08a';
    ctx.fillText(game.banner.sub, VIEW.w / 2, 336);
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(11,6,32,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';

  const bob = Math.sin(time * 1.4) * 6;
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('★ A NEON HARVEST ARCADE ★', VIEW.w / 2, 158 + bob * 0.3);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px ' + FONT;
  ctx.shadowColor = 'rgba(255,79,216,0.9)';
  ctx.shadowBlur = 30;
  ctx.fillText('VOID', VIEW.w / 2, 268 + bob);
  ctx.fillText('ORCHARD', VIEW.w / 2, 358 + bob);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#9fb2d8';
  ctx.font = '22px ' + FONT;
  ctx.fillText('Catch the star-fruit. Dodge the shards. Chase the gold.', VIEW.w / 2, 412 + bob);

  ctx.fillStyle = '#dfe9ff';
  ctx.font = 'bold 20px ' + FONT;
  const pulse = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW.w / 2, 478);
  ctx.globalAlpha = 1;

  ctx.font = '18px ' + FONT;
  ctx.fillStyle = '#9fb2d8';
  ctx.fillText('MOUSE / ← →  move      SPACE / CLICK  dash      P  pause      M  mute', VIEW.w / 2, 530);
  ctx.fillText('Same colour twice in a row builds your combo — catch the BONUS colour for ×2.', VIEW.w / 2, 560);
  ctx.fillText('Catch low for a GRAZE bonus. A shard costs a life. Three lives, then the orchard closes.', VIEW.w / 2, 588);

  if (game.best > 0) {
    ctx.fillStyle = '#ffe08a';
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('BEST  ' + String(game.best).padStart(6, '0'), VIEW.w / 2, 636);
  }
}

export function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(11,6,32,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const cx = VIEW.w / 2;
  ctx.fillStyle = 'rgba(22,10,58,0.92)';
  roundRect(ctx, cx - 330, 150, 660, 420, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,46,77,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 330, 150, 660, 420, 18);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff2e4d';
  ctx.font = 'bold 64px ' + FONT;
  ctx.shadowColor = 'rgba(255,46,77,0.8)';
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', cx, 240);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#dfe9ff';
  ctx.font = 'bold 16px ' + FONT;
  ctx.fillText('FINAL SCORE', cx, 292);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px ' + FONT;
  ctx.fillText(String(game.score).padStart(6, '0'), cx, 372);

  ctx.fillStyle = '#9fb2d8';
  ctx.font = '20px ' + FONT;
  ctx.fillText('WAVE REACHED  ' + game.wave + '      FRUIT CAUGHT  ' + game.caught, cx, 424);
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText('BEST  ' + String(game.best).padStart(6, '0'), cx, 458);

  const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#dfe9ff';
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', cx, 522);
  ctx.globalAlpha = 1;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(11,6,32,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px ' + FONT;
  ctx.fillText('PAUSED', VIEW.w / 2, 350);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '20px ' + FONT;
  ctx.fillText('Press P to keep playing', VIEW.w / 2, 392);
}

export function drawFlash(ctx, game) {
  if (game.flash <= 0) return;
  ctx.globalAlpha = Math.min(0.45, game.flash * 0.5);
  ctx.fillStyle = game.flashHex;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.globalAlpha = 1;
}
