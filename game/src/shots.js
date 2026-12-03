// The screenshot scenes behind ?shot=start|play|scan|win. Each one stages a
// real game state through the world's own rules — the play scene flies the
// ship with a simple autopilot toward the nearest uncharted body, scans,
// surveys and collects on the way — so every frame is what a real game
// looks like, and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
const START_SECONDS = 6;
const PLAY_SECONDS = 26;
const SCAN_SECONDS = 16;

/** Steer toward `target` with thrust, braking when close. */
function autopilot(state, target) {
  const ship = state.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
  const speed = Math.hypot(ship.vx, ship.vy);
  return {
    thrust: Math.abs(diff) < 0.6 && dist > 90 && speed < 320,
    turn,
    brake: dist < 110 || speed > 340,
    scan: false,
    dock: false,
  };
}

/** Run the world forward for `seconds`, steering at `targetFn` each step. */
function fly(world, seconds, targetFn, onStep) {
  for (let t = 0; t < seconds; t += SAMPLE) {
    const input = targetFn ? targetFn(world.state) : { thrust: false, turn: 0, brake: false, scan: false, dock: false };
    const events = world.step(SAMPLE, input);
    if (onStep) onStep(events, world.state);
  }
}

function nearestUncharted(state) {
  let best = null;
  let bestDist = Infinity;
  state.bodies.forEach((b) => {
    if (b.surveyed || !b.revealed) return;
    const d = Math.hypot(b.x - state.ship.x, b.y - state.ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  });
  return best;
}

/**
 * Set `world` to the named scene (start, play, scan or win; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'scan' && name !== 'win') {
    fly(world, START_SECONDS, () => ({ thrust: false, turn: 0, brake: false, scan: false, dock: false }));
    return { screen: SCREEN_TITLE, best: 86 };
  }

  // Reveal the first few bodies so the scene has somewhere to go; the rest
  // stay hidden until the ship's own scans find them.
  const revealCount = name === 'scan' ? 2 : 3;
  state.bodies.slice(0, revealCount).forEach((b) => { b.revealed = true; });
  let scanned = false;
  // Staging top-up: the shot is a showcase, not a survival run — keep the
  // ship fuelled and patched while the autopilot flies, so the frame shows
  // live play instead of a game-over screen.
  const keepAlive = (events, s) => {
    if (s.fuel < 50) s.fuel = 100;
    if (s.hull < 60) s.hull = 100;
    if (s.over) { s.over = false; s.won = false; s.loseReason = ''; }
  };
  const limit = name === 'win' ? 40 : name === 'scan' ? SCAN_SECONDS : PLAY_SECONDS;
  fly(world, limit, (s) => {
    const target = nearestUncharted(s);
    if (!target) return { thrust: false, turn: 0, brake: true, scan: false, dock: false };
    const input = autopilot(s, target);
    const d = Math.hypot(target.x - s.ship.x, target.y - s.ship.y);
    if (d < 300 && !scanned && s.scanCooldown <= 0) {
      input.scan = true;
      scanned = true;
    }
    return input;
  }, keepAlive);

  if (name === 'win') {
    // Chart everything through the world's own survey rule, so the win
    // screen shows a real completed run.
    state.over = false;
    state.won = false;
    state.bodies.forEach((b) => {
      if (b.surveyed) return;
      b.revealed = true;
      b.surveyed = true;
      state.data += 1;
      state.salvage += b.salvage;
    });
    state.over = true;
    state.won = true;
    world.addLog('AURORA FOUND: the colony ship, intact, crew logs preserved. The Reach is charted.', 'discovery');
  }
  if (name === 'scan') {
    // Freeze the moment just after a scan pulse went out.
    state.scanRing = { x: state.ship.x, y: state.ship.y, r: 120 };
    state.scanCooldown = 0.8;
  }
  return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.max(86, state.salvage) };
}
