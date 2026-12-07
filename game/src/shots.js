// Sunset Strikers — staged scenes for the entry's screenshots.
// One job: put the game into a named, photogenic state from a ?shot= URL,
// so every screenshot is a real render of the game's own code.

import { PITCH } from './config.js';
import { resetPositions } from './world.js';

function placePlayers(world, spots) {
  // spots: array of [playerIndex, x, y] in pitch fractions, home first (0-4), away (5-9).
  for (const [index, fx, fy] of spots) {
    const player = world.players[index];
    player.x = PITCH.x + fx * PITCH.width;
    player.y = PITCH.y + fy * PITCH.height;
    player.vx = 0;
    player.vy = 0;
  }
}

/**
 * Apply a named shot. Returns true when a shot was applied.
 *   start — title screen over the pitch in formation
 *   play  — mid-match: 0-0, clock running, ball at a forward's feet
 *   goal  — the GOAL! banner, 1-0, confetti in the air
 *   end   — full time, 2-1, result panel up
 */
export function applyShot(world, name) {
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  if (name === 'start') {
    world.mode = 'title';
    resetPositions(world, 'home');
    return true;
  }
  if (name === 'play') {
    world.mode = 'play';
    world.clock = 47;
    world.score.home = 0;
    world.score.away = 0;
    resetPositions(world, 'home');
    placePlayers(world, [
      [3, 0.52, 0.42],
      [4, 0.6, 0.62],
      [8, 0.47, 0.55],
      [9, 0.55, 0.3],
      [2, 0.35, 0.7],
      [7, 0.68, 0.5],
    ]);
    world.ball.x = cx + 40;
    world.ball.y = cy - 18;
    world.ball.vx = 190;
    world.ball.vy = 60;
    return true;
  }
  if (name === 'goal') {
    world.mode = 'goal';
    world.goalTimer = 99; // hold the banner for the screenshot
    world.clock = 63;
    world.score.home = 1;
    world.score.away = 0;
    world.scorer = 'home';
    world.crowdExcite = 1;
    resetPositions(world, 'home');
    placePlayers(world, [
      [3, 0.82, 0.42],
      [4, 0.78, 0.6],
      [5, 0.9, 0.5],
      [8, 0.7, 0.35],
    ]);
    world.ball.x = PITCH.x + PITCH.width + 18;
    world.ball.y = cy - 12;
    world.ball.vx = 60;
    world.ball.vy = 0;
    // Seed some confetti so the frame is already celebrating.
    for (let i = 0; i < 60; i++) {
      world.particles.push({
        x: PITCH.x + PITCH.width * (0.5 + Math.random() * 0.45),
        y: PITCH.y + Math.random() * 260,
        vx: (Math.random() - 0.5) * 120,
        vy: 40 + Math.random() * 120,
        life: 3,
        age: Math.random() * 0.9,
        size: 4 + Math.random() * 5,
        color: ['#ffd23f', '#ffffff', '#2f7fe0', '#e8590c'][i % 4],
        spin: (Math.random() - 0.5) * 8,
        angle: Math.random() * Math.PI,
      });
    }
    return true;
  }
  if (name === 'end') {
    world.mode = 'fulltime';
    world.clock = 120;
    world.score.home = 2;
    world.score.away = 1;
    world.message = 'FULL TIME';
    resetPositions(world, 'home');
    placePlayers(world, [
      [3, 0.45, 0.4],
      [4, 0.55, 0.62],
      [8, 0.6, 0.45],
      [9, 0.4, 0.6],
    ]);
    world.ball.x = cx - 30;
    world.ball.y = cy + 40;
    return true;
  }
  return false;
}
