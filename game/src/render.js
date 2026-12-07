// Sunset Strikers — everything the eye sees, drawn on one canvas.
// One job: turn the world state into a readable, colourful picture.

import { AWAY, GOAL, HOME, MATCH_SECONDS, PHYSICS, PITCH, VIEW } from './config.js';
import { clockText, controlledPlayer, resultText } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.55, '#c94b6d');
  sky.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 132);
  // Low sun, half-sunk behind the far stand.
  const sun = ctx.createRadialGradient(1060, 118, 4, 1060, 118, 90);
  sun.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  sun.addColorStop(0.5, 'rgba(255, 170, 80, 0.55)');
  sun.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(950, 10, 220, 122);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1060, 118, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOLDEN HOUR CUP  ·  SUNSET STRIKERS', 24, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '500 12px system-ui, sans-serif';
  ctx.fillText('Azure Waves  vs  Ember Foxes', 24, 44);
}

function crowdDotColor(i) {
  const palette = ['#ffd23f', '#ffffff', '#7ee081', '#ff8fa3', '#8ecbff', '#ffb347'];
  return palette[i % palette.length];
}

/** Stands wrap the pitch: two bands of bouncing crowd dots. */
function drawCrowd(ctx, world) {
  const bounce = world.crowdExcite * 7;
  const bands = [
    { y: 74, h: 52 },
    { y: PITCH.y + PITCH.height + 6, h: 52 },
  ];
  for (const band of bands) {
    ctx.fillStyle = '#241a33';
    ctx.fillRect(0, band.y, VIEW.width, band.h);
    for (let x = 14; x < VIEW.width - 10; x += 17) {
      for (let y = band.y + 12; y < band.y + band.h - 8; y += 16) {
        const seed = (x * 31 + y * 17) % 97;
        const jump = bounce * Math.abs(Math.sin(world.frame * 0.12 + seed));
        ctx.fillStyle = crowdDotColor(seed);
        ctx.beginPath();
        ctx.arc(x + (seed % 5), y - jump, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawPitch(ctx) {
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3da33d' : '#359235';
    ctx.fillRect(PITCH.x + (i * PITCH.width) / 10, PITCH.y, PITCH.width / 10, PITCH.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const boxW = 150;
    const boxH = 260;
    const sixW = 62;
    const sixH = 150;
    const bx = left ? PITCH.x : PITCH.x + PITCH.width - boxW;
    const by = PITCH.y + (PITCH.height - boxH) / 2;
    ctx.strokeRect(bx, by, boxW, boxH);
    const sx = left ? PITCH.x : PITCH.x + PITCH.width - sixW;
    const sy = PITCH.y + (PITCH.height - sixH) / 2;
    ctx.strokeRect(sx, sy, sixW, sixH);
    // Penalty spot and arc.
    const spotX = left ? PITCH.x + 108 : PITCH.x + PITCH.width - 108;
    const spotY = PITCH.y + PITCH.height / 2;
    ctx.beginPath();
    ctx.arc(spotX, spotY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, spotY, 58, left ? -0.9 : Math.PI - 0.9, left ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs: a quarter-circle facing into the pitch at each corner.
    const corners = [
      { x: PITCH.x, y: PITCH.y, a0: 0, a1: Math.PI / 2 },
      { x: PITCH.x + PITCH.width, y: PITCH.y, a0: Math.PI / 2, a1: Math.PI },
      { x: PITCH.x, y: PITCH.y + PITCH.height, a0: -Math.PI / 2, a1: 0 },
      { x: PITCH.x + PITCH.width, y: PITCH.y + PITCH.height, a0: Math.PI, a1: Math.PI * 1.5 },
    ];
    for (const c of corners) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 16, c.a0, c.a1);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.height / 2;
  const top = cy - GOAL.mouth / 2;
  for (const side of [0, 1]) {
    const left = side === 0;
    const x0 = left ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(left ? x0 : x0, top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + (GOAL.depth * i) / 4, top);
      ctx.lineTo(x0 + (GOAL.depth * i) / 4, top + GOAL.mouth);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x0, top + (GOAL.mouth * i) / 6);
      ctx.lineTo(x0 + GOAL.depth, top + (GOAL.mouth * i) / 6);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = GOAL.post;
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(left ? x0 - 0 : x0, top + GOAL.mouth);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(left ? x0 + GOAL.depth : x0 - GOAL.depth, top);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0, top + GOAL.mouth);
    ctx.lineTo(left ? x0 + GOAL.depth : x0 - GOAL.depth, top + GOAL.mouth);
    ctx.stroke();
  }
}

function drawBall(ctx, world) {
  const ball = world.ball;
  // Motion trail: fading ghost of where the ball has been.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const alpha = (i / ball.trail.length) * 0.28;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, PHYSICS.ballRadius * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow, then the ball itself.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 7, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, PHYSICS.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 5, ball.y - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 5, ball.y - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x, ball.y + 6, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, isControlled) {
  const team = player.team;
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PHYSICS.playerRadius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shirt.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PHYSICS.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);
  // Kick flash.
  if (player.flash > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${(player.flash * 2).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PHYSICS.playerRadius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Stamina bar under the controlled player.
  if (isControlled) {
    const w = 44;
    const x = player.x - w / 2;
    const y = player.y + PHYSICS.playerRadius + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, 6, 3);
    ctx.fill();
    ctx.fillStyle = player.stamina > 30 ? '#7ee081' : '#ffb347';
    roundRect(ctx, x, y, w * (player.stamina / 100), 6, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillText('YOU', player.x, y - 8);
  }
}

function drawScoreboard(ctx, world) {
  // Big scoreboard bar across the top.
  ctx.fillStyle = 'rgba(16, 12, 32, 0.92)';
  roundRect(ctx, 330, 8, 620, 58, 10);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Home side.
  ctx.fillStyle = HOME.color;
  roundRect(ctx, 348, 20, 108, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(HOME.name, 402, 38);
  // Away side.
  ctx.fillStyle = AWAY.color;
  roundRect(ctx, 824, 20, 108, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(AWAY.name, 878, 38);
  // Score, huge.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText(`${world.score.home}  :  ${world.score.away}`, 640, 38);
  // Clock.
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(clockText(world), 980, 38);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('2:00 MATCH', 980, 56);
  // Kick-off hint for the opening seconds.
  if (world.mode === 'play' && world.clock < 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('First to the ball wins it — WASD to move, SPACE to shoot', 640, 100);
  }
}

function drawHints(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'WASD / ARROWS move   ·   SPACE shoot   ·   CLICK pass   ·   SHIFT sprint   ·   R restart',
    VIEW.width / 2,
    VIEW.height - 14,
  );
}

function drawBanner(ctx, title, sub) {
  ctx.fillStyle = 'rgba(10, 8, 24, 0.72)';
  ctx.fillRect(0, 250, VIEW.width, 150);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW.width / 2, 310);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(sub, VIEW.width / 2, 362);
  }
}

function drawConfetti(ctx, world) {
  for (const p of world.particles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(12, 8, 28, 0.62)';
  ctx.fillRect(0, 132, VIEW.width, 500);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText('SUNSET STRIKERS', VIEW.width / 2, 280);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText('Golden Hour Cup — the beautiful game at dusk', VIEW.width / 2, 348);
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillStyle = '#bfe0ff';
  ctx.fillText('Azure Waves  vs  Ember Foxes', VIEW.width / 2, 392);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px system-ui, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(world.frame * 0.06);
  ctx.globalAlpha = pulse;
  ctx.fillText('Press ENTER or CLICK to kick off', VIEW.width / 2, 452);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Move with WASD or arrows · SPACE shoots · CLICK passes · SHIFT sprints', VIEW.width / 2, 500);
  ctx.fillText('Two minutes on the clock. Most goals wins.', VIEW.width / 2, 530);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(12, 8, 28, 0.78)';
  ctx.fillRect(0, 132, VIEW.width, 500);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 280);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(`${HOME.name} ${world.score.home}  :  ${world.score.away} ${AWAY.name}`, VIEW.width / 2, 368);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = '#bfe0ff';
  ctx.fillText(resultText(world), VIEW.width / 2, 428);
  const pulse = 0.65 + 0.35 * Math.sin(world.frame * 0.06);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to play again', VIEW.width / 2, 490);
  ctx.globalAlpha = 1;
}

/** Draw one frame. */
export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, world);
  drawCrowd(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  const controlled = controlledPlayer(world, HOME);
  for (const player of world.players) drawPlayer(ctx, player, player === controlled && world.mode === 'play');
  drawBall(ctx, world);
  drawConfetti(ctx, world);
  drawScoreboard(ctx, world);
  drawHints(ctx);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'goal') {
    const scorer = world.scorer === 'home' ? HOME : AWAY;
    drawBanner(ctx, 'GOAL!', `${scorer.full} score — ${world.score.home} : ${world.score.away}`);
  }
  if (world.mode === 'fulltime') drawFullTime(ctx, world);
  void MATCH_SECONDS;
}
