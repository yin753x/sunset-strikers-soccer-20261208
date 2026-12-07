// Sunset Strikers — match state, physics and AI.
// One job: own the players, the ball, the clock and the rules of the match.

import { AWAY, FORMATION, GOAL, HOME, MATCH_SECONDS, PHYSICS, PITCH, SHIRT_NUMBERS } from './config.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Formation spot for a team, mirrored for the away side. */
function spotFor(team, index) {
  const spot = FORMATION[index];
  const fx = team.attack === 1 ? spot.x : 1 - spot.x;
  return {
    x: PITCH.x + fx * PITCH.width,
    y: PITCH.y + spot.y * PITCH.height,
  };
}

function makePlayer(team, index) {
  const spot = spotFor(team, index);
  return {
    team,
    index,
    role: FORMATION[index].role,
    number: SHIRT_NUMBERS[index],
    x: spot.x,
    y: spot.y,
    homeX: spot.x,
    homeY: spot.y,
    vx: 0,
    vy: 0,
    stamina: 100,
    kickCooldown: 0,
    flash: 0, // white ring timer after this player touches the ball
  };
}

export function createWorld() {
  const world = {
    mode: 'title', // title | play | goal | fulltime
    clock: 0,
    score: { home: 0, away: 0 },
    scorer: null, // 'home' | 'away' | null, who scored the last goal
    goalTimer: 0,
    ball: { x: 0, y: 0, vx: 0, vy: 0, trail: [] },
    players: [],
    particles: [], // confetti pieces
    crowdExcite: 0, // 0..1, crowd bounce energy
    message: '',
    messageTimer: 0,
    lastTouch: null, // team key of the last player to touch the ball
    kickoffTeam: 'home',
    frame: 0,
  };
  for (let i = 0; i < 5; i++) world.players.push(makePlayer(HOME, i));
  for (let i = 0; i < 5; i++) world.players.push(makePlayer(AWAY, i));
  resetPositions(world, 'home');
  return world;
}

/** Put everyone on their formation spot and the ball on the centre spot. */
export function resetPositions(world, kickoffTeam) {
  world.kickoffTeam = kickoffTeam;
  for (const player of world.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.kickCooldown = 0;
  }
  // The kick-off team's forwards start tight to the ball.
  const kickers = world.players.filter((p) => p.team.key === kickoffTeam && p.role === 'FW');
  if (kickers[0]) { kickers[0].x = PITCH.x + PITCH.width / 2 - 26; kickers[0].y = PITCH.y + PITCH.height / 2; }
  if (kickers[1]) { kickers[1].x = PITCH.x + PITCH.width / 2 - 60; kickers[1].y = PITCH.y + PITCH.height / 2 + 34; }
  world.ball.x = PITCH.x + PITCH.width / 2;
  world.ball.y = PITCH.y + PITCH.height / 2;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.trail.length = 0;
}

/** The outfield player of `team` nearest the ball; the human controls this one. */
export function controlledPlayer(world, team) {
  let best = null;
  let bestDist = Infinity;
  for (const player of world.players) {
    if (player.team !== team || player.role === 'GK') continue;
    const d = distance(player.x, player.y, world.ball.x, world.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

function goalMouth() {
  const cy = PITCH.y + PITCH.height / 2;
  return { top: cy - GOAL.mouth / 2, bottom: cy + GOAL.mouth / 2, cy };
}

function inMouth(y) {
  const mouth = goalMouth();
  return y > mouth.top && y < mouth.bottom;
}

/** Bounce the ball off the pitch walls, except through an open goal mouth. */
function bounceBall(world) {
  const ball = world.ball;
  const r = PHYSICS.ballRadius;
  if (ball.y < PITCH.y + r) { ball.y = PITCH.y + r; ball.vy = Math.abs(ball.vy) * 0.7; }
  if (ball.y > PITCH.y + PITCH.height - r) { ball.y = PITCH.y + PITCH.height - r; ball.vy = -Math.abs(ball.vy) * 0.7; }
  if (ball.x < PITCH.x + r && !inMouth(ball.y)) { ball.x = PITCH.x + r; ball.vx = Math.abs(ball.vx) * 0.7; }
  if (ball.x > PITCH.x + PITCH.width - r && !inMouth(ball.y)) { ball.x = PITCH.x + PITCH.width - r; ball.vx = -Math.abs(ball.vx) * 0.7; }
}

/** Has the ball crossed a goal line inside the mouth? Returns the scoring team. */
function checkGoal(world) {
  const ball = world.ball;
  if (ball.x < PITCH.x - GOAL.depth && inMouth(ball.y)) return 'away';
  if (ball.x > PITCH.x + PITCH.width + GOAL.depth && inMouth(ball.y)) return 'home';
  return null;
}

function burstConfetti(world, x, y, count) {
  const colors = ['#ffd23f', '#ffffff', '#2f7fe0', '#e8590c', '#7ee081'];
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 320,
      vy: -Math.random() * 320 - 60,
      life: 1.4 + Math.random() * 0.8,
      age: 0,
      size: 4 + Math.random() * 5,
      color: colors[i % colors.length],
      spin: (Math.random() - 0.5) * 12,
      angle: Math.random() * Math.PI,
    });
  }
}

function awardGoal(world, teamKey) {
  world.score[teamKey] += 1;
  world.scorer = teamKey;
  world.mode = 'goal';
  world.goalTimer = 2.6;
  world.crowdExcite = 1;
  const mouth = goalMouth();
  const gx = teamKey === 'home'
    ? PITCH.x + PITCH.width + 10
    : PITCH.x - 10;
  burstConfetti(world, gx, mouth.cy, 90);
  burstConfetti(world, PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 40);
}

/** Kick the ball from `player` toward a point with a given power. */
function kickBall(world, player, targetX, targetY, power) {
  const dx = targetX - world.ball.x;
  const dy = targetY - world.ball.y;
  const len = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / len) * power;
  world.ball.vy = (dy / len) * power;
  player.kickCooldown = 0.45;
  player.flash = 0.35;
  world.lastTouch = player.team.key;
}

/** Shoot at the opponent's goal, aiming at the far post from the ball. */
function shootAtGoal(world, player, power) {
  const mouth = goalMouth();
  const targetX = player.team.attack === 1
    ? PITCH.x + PITCH.width + GOAL.depth
    : PITCH.x - GOAL.depth;
  // Aim slightly off-centre so goals feel earned, not automatic.
  const aimY = mouth.cy + (world.ball.y > mouth.cy ? -1 : 1) * GOAL.mouth * 0.22;
  kickBall(world, player, targetX, aimY, power);
  return true;
}

/** Pass toward a point on the pitch. */
function passToward(world, player, x, y, power) {
  kickBall(world, player, clamp(x, PITCH.x, PITCH.x + PITCH.width), clamp(y, PITCH.y, PITCH.y + PITCH.height), power);
  return true;
}

function steer(player, targetX, targetY, dt, speedScale = 1) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const speed = PHYSICS.playerMaxSpeed * speedScale;
  player.vx += (dx / len) * PHYSICS.playerAccel * dt;
  player.vy += (dy / len) * PHYSICS.playerAccel * dt;
  const v = Math.hypot(player.vx, player.vy);
  if (v > speed) {
    player.vx = (player.vx / v) * speed;
    player.vy = (player.vy / v) * speed;
  }
}

/** One AI player: chase, support, mark, or guard the goal. */
function updateAiPlayer(world, player, dt) {
  const ball = world.ball;
  const isAway = player.team === AWAY;
  const ballDist = distance(player.x, player.y, ball.x, ball.y);
  const myGoalX = player.team.attack === 1 ? PITCH.x : PITCH.x + PITCH.width;
  const oppGoalX = player.team.attack === 1 ? PITCH.x + PITCH.width : PITCH.x;
  const mouth = goalMouth();

  if (player.role === 'GK') {
    // Guard the line: track the ball's height, step out when it comes close.
    const guardX = myGoalX + (player.team.attack === 1 ? 34 : -34);
    const chase = ballDist < 170 && Math.abs(ball.x - myGoalX) < 260;
    const targetX = chase ? clamp(ball.x, Math.min(guardX, myGoalX), Math.max(guardX, myGoalX)) : guardX;
    const targetY = clamp(ball.y, mouth.top - 30, mouth.bottom + 30);
    steer(player, targetX, targetY, dt, chase ? 1.15 : 0.85);
    if (ballDist < PHYSICS.playerRadius + PHYSICS.ballRadius + 6 && player.kickCooldown <= 0) {
      // Clear it upfield, away from danger.
      passToward(world, player, oppGoalX + (player.team.attack === 1 ? -260 : 260), ball.y + (Math.random() - 0.5) * 160, PHYSICS.passPower);
    }
    return;
  }

  const teammates = world.players.filter((p) => p.team === player.team && p.role !== 'GK');
  const nearest = teammates.reduce((best, p) => (
    distance(p.x, p.y, ball.x, ball.y) < distance(best.x, best.y, ball.x, ball.y) ? p : best
  ), teammates[0]);

  if (player === nearest && ballDist < 420) {
    // Press the ball; shoot when in range of the goal.
    const goalDist = distance(ball.x, ball.y, oppGoalX, mouth.cy);
    if (ballDist < PHYSICS.playerRadius + PHYSICS.ballRadius + 8 && player.kickCooldown <= 0) {
      if (goalDist < PHYSICS.aiShootRange) {
        shootAtGoal(world, player, PHYSICS.aiShootPower);
        return;
      }
      // Dribble: nudge the ball toward the goal.
      kickBall(world, player, oppGoalX, mouth.cy + (Math.random() - 0.5) * 60, 300);
      return;
    }
    steer(player, ball.x, ball.y, dt, 1.02);
    return;
  }

  // Support: drift to a spot between home and the ball, or mark up.
  const bias = 0.35;
  const targetX = player.homeX + (ball.x - player.homeX) * bias;
  const targetY = player.homeY + (ball.y - player.homeY) * bias;
  steer(player, targetX, targetY, dt, 0.8);
}

/** The human's player: direct control, sprint, shoot and pass. */
function updateHumanPlayer(world, player, dt, input, actions) {
  const axis = actions.moveAxis;
  const sprinting = actions.sprint && player.stamina > PHYSICS.minStaminaToSprint && (axis.x !== 0 || axis.y !== 0);
  if (sprinting) player.stamina = Math.max(0, player.stamina - PHYSICS.staminaDrain * dt);
  else player.stamina = Math.min(100, player.stamina + PHYSICS.staminaRegen * dt);

  const speed = PHYSICS.playerMaxSpeed * (sprinting ? PHYSICS.sprintMultiplier : 1);
  player.vx += axis.x * PHYSICS.playerAccel * dt;
  player.vy += axis.y * PHYSICS.playerAccel * dt;
  const v = Math.hypot(player.vx, player.vy);
  if (v > speed) {
    player.vx = (player.vx / v) * speed;
    player.vy = (player.vy / v) * speed;
  }

  const ball = world.ball;
  const nearBall = distance(player.x, player.y, ball.x, ball.y) < PHYSICS.playerRadius + PHYSICS.ballRadius + 10;
  if (nearBall && player.kickCooldown <= 0) {
    if (actions.shoot) {
      shootAtGoal(world, player, PHYSICS.shootPower);
      actions.sound('kick');
    } else if (actions.pass) {
      passToward(world, player, actions.pass.x, actions.pass.y, PHYSICS.passPower);
      actions.sound('pass');
    }
  }
}

function integratePlayer(player, dt) {
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.vx *= Math.pow(PHYSICS.playerFriction, dt * 60);
  player.vy *= Math.pow(PHYSICS.playerFriction, dt * 60);
  player.x = clamp(player.x, PITCH.x - GOAL.depth - 4, PITCH.x + PITCH.width + GOAL.depth + 4);
  player.y = clamp(player.y, PITCH.y + 8, PITCH.y + PITCH.height - 8);
  player.kickCooldown = Math.max(0, player.kickCooldown - dt);
  player.flash = Math.max(0, player.flash - dt);
}

/** Ball meets player: dribble contact pushes the ball along. */
function collideBallWithPlayers(world) {
  const ball = world.ball;
  for (const player of world.players) {
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const dist = Math.hypot(dx, dy);
    const min = PHYSICS.playerRadius + PHYSICS.ballRadius;
    if (dist < min && dist > 0.01) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = player.x + nx * min;
      ball.y = player.y + ny * min;
      const push = PHYSICS.dribblePush;
      ball.vx += nx * push + player.vx * 0.55;
      ball.vy += ny * push + player.vy * 0.55;
      if (Math.abs(ball.vx) + Math.abs(ball.vy) > 60) world.lastTouch = player.team.key;
      player.flash = Math.max(player.flash, 0.12);
    }
  }
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.age += dt;
    p.vy += 520 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.spin * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life && p.y < 760);
}

function formatClock(seconds) {
  const total = Math.floor(seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function clockText(world) {
  return formatClock(world.clock);
}

/** One tick of the match. `actions` carries this frame's human input. */
export function updateWorld(world, dt, input) {
  world.frame += 1;
  world.crowdExcite = Math.max(0, world.crowdExcite - dt * 0.25);
  updateParticles(world, dt);

  if (world.mode === 'goal') {
    world.goalTimer -= dt;
    world.ball.vx *= 0.94;
    world.ball.vy *= 0.94;
    world.ball.x += world.ball.vx * dt;
    world.ball.y += world.ball.vy * dt;
    if (world.goalTimer <= 0) {
      resetPositions(world, world.scorer === 'home' ? 'away' : 'home');
      world.mode = 'play';
      world.scorer = null;
    }
    return;
  }
  if (world.mode !== 'play') return;

  world.clock += dt;
  if (world.clock >= MATCH_SECONDS) {
    world.clock = MATCH_SECONDS;
    world.mode = 'fulltime';
    world.message = 'FULL TIME';
    world.messageTimer = 999;
    return;
  }

  const controlled = controlledPlayer(world, HOME);
  const actions = {
    moveAxis: input.moveAxis,
    sprint: input.sprint,
    shoot: input.shoot,
    pass: input.pass,
    sound: input.sound,
  };
  for (const player of world.players) {
    if (player === controlled) updateHumanPlayer(world, player, dt, input, actions);
    else updateAiPlayer(world, player, dt);
  }
  for (const player of world.players) integratePlayer(player, dt);

  const ball = world.ball;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(PHYSICS.ballFriction, dt * 60);
  ball.vy *= Math.pow(PHYSICS.ballFriction, dt * 60);
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
  bounceBall(world);
  collideBallWithPlayers(world);

  const scorer = checkGoal(world);
  if (scorer) {
    // Home attacks the right-hand goal, away the left: a ball over the
    // left line is an away goal, over the right line a home goal.
    awardGoal(world, scorer);
    input.sound('goal');
  }
}

/** Start a fresh match from the title screen. */
export function startMatch(world) {
  world.score.home = 0;
  world.score.away = 0;
  world.clock = 0;
  world.scorer = null;
  world.particles.length = 0;
  world.crowdExcite = 0;
  resetPositions(world, 'home');
  world.mode = 'play';
}

/** Result line for the full-time screen. */
export function resultText(world) {
  if (world.score.home > world.score.away) return 'Azure Waves take the Golden Hour Cup!';
  if (world.score.away > world.score.home) return 'Ember Foxes steal it at the death!';
  return 'Honours even under the sunset — a draw!';
}
