// Sunset Strikers — keyboard and mouse input.
// One job: turn raw DOM events into a small, queryable input state.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, inside: false },
    // Clicks are queued with a timestamp so the game loop consumes each once.
    clicks: [],
    // Edge-triggered keys: pressed since the last consume.
    pressed: new Set(),
  };

  const canvasPos = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    input.keys.delete(key);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    input.mouse.x = pos.x;
    input.mouse.y = pos.y;
    input.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const pos = canvasPos(event);
    input.clicks.push({ x: pos.x, y: pos.y, time: performance.now() });
  });

  return input;
}

/** Held movement axis from WASD or the arrow keys, each component -1..1. */
export function moveAxis(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('w') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('s') || input.keys.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}

export function isDown(input, ...keys) {
  return keys.some((key) => input.keys.has(key));
}

/** True once per physical press; the game loop calls this every frame. */
export function wasPressed(input, key) {
  return input.pressed.has(key);
}

/** Drain the edge-triggered set at the end of each frame. */
export function endFrame(input) {
  input.pressed.clear();
}

/** Take and clear the oldest unhandled click, or null. */
export function takeClick(input) {
  return input.clicks.shift() ?? null;
}
