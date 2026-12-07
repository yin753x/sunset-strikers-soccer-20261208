// Sunset Strikers — entry point: canvas, game loop and screen flow.
// One job: wire input, world and rendering together and own the modes.

import { VIEW } from './config.js';
import { createInput, endFrame, isDown, moveAxis, takeClick, wasPressed } from './input.js';
import { playCheer, playClick, playKick, playPass, playWhistle, unlockAudio } from './audio.js';
import { createWorld, startMatch, updateWorld } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const world = createWorld();
const input = createInput(canvas);
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let shotApplied = false;
if (shotName) {
  shotApplied = applyShot(world, shotName);
  // A goal banner held for the camera must not tick down.
  if (shotName === 'goal') world.goalTimer = 999;
}

// Exposed for the screenshot script and the playtest: the live game state,
// and a flag the camera waits for before it takes the picture.
window.__gameState = world;
window.__shotReady = false;

function announce(text) {
  if (status) status.textContent = text;
}

function sound(name) {
  if (name === 'kick') playKick();
  else if (name === 'pass') playPass();
  else if (name === 'goal') { playCheer(); playWhistle(1); }
}

let last = performance.now();
let frames = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  frames += 1;

  // --- mode flow ---------------------------------------------------------
  if (world.mode === 'title') {
    if (wasPressed(input, 'Enter') || wasPressed(input, ' ') || takeClick(input)) {
      unlockAudio();
      playClick();
      startMatch(world);
      playWhistle(1);
      announce('Kick-off! Azure Waves against Ember Foxes.');
    }
  } else if (world.mode === 'fulltime') {
    if (wasPressed(input, 'r') || wasPressed(input, 'R') || wasPressed(input, 'Enter') || takeClick(input)) {
      unlockAudio();
      playClick();
      startMatch(world);
      playWhistle(1);
      announce('Kick-off! A fresh match begins.');
    }
  } else if (world.mode === 'play') {
    if (wasPressed(input, 'r') || wasPressed(input, 'R')) {
      startMatch(world);
      playWhistle(1);
    }
  }

  // --- one tick -----------------------------------------------------------
  const click = world.mode === 'play' ? takeClick(input) : null;
  updateWorld(world, dt, {
    moveAxis: moveAxis(input),
    sprint: isDown(input, 'Shift'),
    shoot: wasPressed(input, ' '),
    pass: click,
    sound,
  });
  endFrame(input);

  // Consume a leftover click queued during title/fulltime so it does not
  // fire a pass on the first frame of the new match.
  if (world.mode !== 'play') input.clicks.length = 0;

  render(ctx, world);

  if (shotApplied && frames >= 3) window.__shotReady = true;
  if (!shotApplied) window.__shotReady = true;
  requestAnimationFrame(frame);
}

announce('Sunset Strikers. Press Enter or click to kick off.');
requestAnimationFrame(frame);
