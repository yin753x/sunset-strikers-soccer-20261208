// Sunset Strikers — shared constants: pitch, teams, physics and match rules.
// One job: every number the rest of the game agrees on lives here.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits between the scoreboard bar (top) and the hint bar (bottom).
export const PITCH = { x: 80, y: 132, width: 1120, height: 500 };
export const GOAL = { mouth: 150, depth: 30, post: 6 };

export const MATCH_SECONDS = 120; // a two-minute match
export const GOAL_PAUSE_SECONDS = 2.6; // celebration freeze after a goal

export const HOME = {
  key: 'home',
  name: 'AZURE',
  full: 'Azure Waves',
  color: '#2f7fe0',
  dark: '#17457f',
  trim: '#bfe0ff',
  attack: 1, // attacks the right-hand goal
};

export const AWAY = {
  key: 'away',
  name: 'EMBER',
  full: 'Ember Foxes',
  color: '#e8590c',
  dark: '#8a2f04',
  trim: '#ffd9b0',
  attack: -1, // attacks the left-hand goal
};

export const PHYSICS = {
  playerAccel: 1500,
  playerMaxSpeed: 235,
  sprintMultiplier: 1.45,
  playerFriction: 0.86, // per-frame velocity retention while coasting
  ballFriction: 0.985, // per-frame velocity retention
  ballRadius: 9,
  playerRadius: 15,
  dribblePush: 55,
  passPower: 430,
  shootPower: 720,
  aiShootPower: 640,
  aiShootRange: 320,
  staminaDrain: 34, // per second while sprinting
  staminaRegen: 22, // per second while not sprinting
  minStaminaToSprint: 8,
};

// Formation spots, as fractions of the pitch (0..1 across, 0..1 down),
// written from the home team's point of view (attacking right).
// Roles: GK, DF, DF, FW, FW.
export const FORMATION = [
  { role: 'GK', x: 0.06, y: 0.5 },
  { role: 'DF', x: 0.3, y: 0.26 },
  { role: 'DF', x: 0.3, y: 0.74 },
  { role: 'FW', x: 0.56, y: 0.32 },
  { role: 'FW', x: 0.56, y: 0.68 },
];

export const SHIRT_NUMBERS = [1, 4, 5, 9, 10];
