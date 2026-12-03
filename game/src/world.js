// AURORA DRIFT — the world: ship physics, scanning, surveys, pickups,
// asteroids, fuel and hull, the discovery log and the win/lose rules.
// Pure simulation: no drawing and no input here, so the screenshot scenes
// can drive it with scripted inputs and get the same frame every time.

import {
  ASTEROID, BODIES, PICKUP, REFUEL, SCAN, SHIP, SOL_SECONDS, STATION, WORLD,
} from './config.js';
import { range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SCAN = 1 << 0;
export const EVENT_SURVEY = 1 << 1;
export const EVENT_PICKUP = 1 << 2;
export const EVENT_HIT = 1 << 3;
export const EVENT_DOCK = 1 << 4;
export const EVENT_WIN = 1 << 5;
export const EVENT_LOSE = 1 << 6;
export const EVENT_REFUEL = 1 << 7;

const TAU = Math.PI * 2;

function bodyPosition(body, time) {
  if (body.kind === 'derelict') return { x: WORLD.width / 2 + 560, y: WORLD.height / 2 - 980 };
  const a = body.angle + time * 0.012;
  return {
    x: WORLD.width / 2 + Math.cos(a) * body.orbit,
    y: WORLD.height / 2 + Math.sin(a) * body.orbit * 0.82,
  };
}

function makeAsteroid(random) {
  const angle = random() * TAU;
  const dist = 260 + random() * 900;
  const points = [];
  const n = 7 + Math.floor(random() * 4);
  for (let i = 0; i < n; i += 1) points.push(0.72 + random() * 0.5);
  return {
    x: WORLD.width / 2 + Math.cos(angle) * dist,
    y: WORLD.height / 2 + Math.sin(angle) * dist,
    vx: range(random, -ASTEROID.maxSpeed, ASTEROID.maxSpeed),
    vy: range(random, -ASTEROID.maxSpeed, ASTEROID.maxSpeed),
    radius: range(random, ASTEROID.minRadius, ASTEROID.maxRadius),
    rot: random() * TAU,
    spin: range(random, -0.4, 0.4),
    points,
  };
}

function makePickup(random, index) {
  const angle = (index / PICKUP.count) * TAU + random() * 0.5;
  const dist = 300 + random() * 950;
  return {
    x: WORLD.width / 2 + Math.cos(angle) * dist,
    y: WORLD.height / 2 + Math.sin(angle) * dist,
    kind: index % 3 === 0 ? 'fuel' : 'salvage',
    active: true,
    bob: random() * TAU,
  };
}

/** Build a fresh state object from `random` (no logging, no recursion). */
function initState(random) {
  const state = {
    time: 0,
    ship: {
      x: STATION.x, y: STATION.y + STATION.radius + 60,
      vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false,
    },
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    salvage: 0,
    data: 0,
    scanCooldown: 0,
    scanRing: null,
    survey: null,
    docked: false,
    navTarget: null,
    log: [],
    bodies: BODIES.map((b) => ({
      ...b, surveyed: false, revealed: !b.hidden, x: 0, y: 0,
    })),
    asteroids: [],
    pickups: [],
    particles: [],
    shake: 0,
    message: '',
    messageTime: 0,
    over: false,
    won: false,
    loseReason: '',
  };
  for (let i = 0; i < ASTEROID.count; i += 1) state.asteroids.push(makeAsteroid(random));
  for (let i = 0; i < PICKUP.count; i += 1) state.pickups.push(makePickup(random, i));
  state.bodies.forEach((b) => {
    const p = bodyPosition(b, 0);
    b.x = p.x;
    b.y = p.y;
  });
  return state;
}

/** Build a fresh world from `random`. */
export function createWorld(random) {
  const state = initState(random);

  function stamp() {
    const sol = 1 + Math.floor(state.time / SOL_SECONDS);
    const secs = Math.floor(state.time % SOL_SECONDS);
    return `Sol ${sol} ${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  }

  function addLog(text, kind) {
    state.log.unshift({ time: stamp(), text, kind: kind ?? 'info' });
    if (state.log.length > 24) state.log.length = 24;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const s = speed * (0.3 + Math.random() * 0.7);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, color, size: 2 + Math.random() * 3 });
    }
  }

  function surveyBody(body) {
    body.surveyed = true;
    state.data += 1;
    state.salvage += body.salvage;
    state.fuel = Math.min(SHIP.fuelMax, state.fuel + body.fuel);
    addLog(body.find, 'discovery');
    burst(body.x, body.y, '#7ef0e0', 26, 160);
    if (body.id === 'aurora') return EVENT_SURVEY | EVENT_WIN;
    if (state.data === 5) {
      const aurora = state.bodies.find((b) => b.id === 'aurora');
      aurora.revealed = true;
      addLog('Deep scan: a faint beacon at the system edge — the AURORA. New nav target set.', 'alert');
      state.navTarget = { x: aurora.x, y: aurora.y, label: 'AURORA DERELICT' };
    }
    return EVENT_SURVEY;
  }

  function reset() {
    const fresh = initState(random);
    Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
    addLog('Departed Haven Ring. Chart all six bodies of the Vela Reach.', 'info');
    addLog('Tip: fly close and press E to scan. Dock slow to survey.', 'info');
  }

  addLog('Departed Haven Ring. Chart all six bodies of the Vela Reach.', 'info');
  addLog('Tip: fly close and press E to scan. Dock slow to survey.', 'info');

  return {
    state,
    reset,
    addLog,
    burst,

    /** Advance the world one fixed step. `input` is {thrust, turn, brake, scan, dock}. */
    step(dt, input) {
      if (state.over) return EVENT_NONE;
      let events = EVENT_NONE;
      state.time += dt;
      const ship = state.ship;
      state.scanCooldown = Math.max(0, state.scanCooldown - dt);
      state.messageTime = Math.max(0, state.messageTime - dt);
      state.shake = Math.max(0, state.shake - dt * 3);

      state.bodies.forEach((b) => {
        const p = bodyPosition(b, state.time);
        b.x = p.x;
        b.y = p.y;
      });

      // Steering: turn, thrust with fuel burn and drift, brake to kill velocity.
      ship.angle += (input.turn ?? 0) * SHIP.turnSpeed * dt;
      ship.thrusting = false;
      if (input.thrust && state.fuel > 0) {
        ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
        ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
        state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
        ship.thrusting = true;
        state.particles.push({
          x: ship.x - Math.cos(ship.angle) * 18, y: ship.y - Math.sin(ship.angle) * 18,
          vx: -Math.cos(ship.angle) * 90 + range(Math.random, -20, 20),
          vy: -Math.sin(ship.angle) * 90 + range(Math.random, -20, 20),
          life: 0.35, max: 0.35, color: '#ffb347', size: 3,
        });
      }
      if (input.brake) {
        ship.vx *= Math.pow(SHIP.brake, dt * 60);
        ship.vy *= Math.pow(SHIP.brake, dt * 60);
      }
      const drag = Math.pow(1 - SHIP.drag, dt * 60);
      ship.vx *= drag;
      ship.vy *= drag;
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > SHIP.maxSpeed) {
        ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
        ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
      }
      ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x + ship.vx * dt));
      ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y + ship.vy * dt));

      // Scan pulse: reveals what is in range and pings the log.
      if (input.scan && state.scanCooldown <= 0) {
        state.scanCooldown = SHIP.scanCooldown;
        state.scanRing = { x: ship.x, y: ship.y, r: 20 };
        events |= EVENT_SCAN;
        let found = 0;
        state.bodies.forEach((b) => {
          if (b.revealed || b.surveyed) return;
          if (Math.hypot(b.x - ship.x, b.y - ship.y) < SCAN.range + b.radius) {
            b.revealed = true;
            found += 1;
            addLog(`Scan contact: ${b.name} — ${b.blurb}`, 'scan');
          }
        });
        if (found === 0) addLog('Scan complete: no new contacts in range.', 'scan');
      }
      if (state.scanRing) {
        state.scanRing.r += SCAN.ringSpeed * dt;
        if (state.scanRing.r > SCAN.range) state.scanRing = null;
      }

      // Docking at Haven Ring: refuel and repair for salvage.
      const stationDist = Math.hypot(STATION.x - ship.x, STATION.y - ship.y);
      const nearStation = stationDist < STATION.dockRange;
      if (nearStation && !state.docked) {
        state.docked = true;
        events |= EVENT_DOCK;
        addLog('Docked at Haven Ring. Fuel and hull services available.', 'info');
      } else if (!nearStation && state.docked) {
        state.docked = false;
        addLog('Undocked. The Reach is waiting.', 'info');
      }
      if (input.dock && state.docked) {
        if (state.salvage >= REFUEL.salvageCost && state.fuel < SHIP.fuelMax) {
          state.salvage -= REFUEL.salvageCost;
          state.fuel = Math.min(SHIP.fuelMax, state.fuel + REFUEL.fuelAmount);
          events |= EVENT_REFUEL;
          addLog(`Refuelled +${REFUEL.fuelAmount} fuel for ${REFUEL.salvageCost} salvage.`, 'info');
        } else if (state.salvage >= STATION.repairCost && state.hull < SHIP.hullMax) {
          state.salvage -= STATION.repairCost;
          state.hull = Math.min(SHIP.hullMax, state.hull + STATION.repairAmount);
          addLog(`Hull patched +${STATION.repairAmount} for ${STATION.repairCost} salvage.`, 'info');
        }
      }

      // Survey: hold still close to a body to chart it.
      const speedNow = Math.hypot(ship.vx, ship.vy);
      let nearBody = null;
      state.bodies.forEach((b) => {
        if (b.surveyed || !b.revealed) return;
        if (Math.hypot(b.x - ship.x, b.y - ship.y) < b.radius + 46) nearBody = b;
      });
      if (nearBody && speedNow < 70) {
        if (!state.survey || state.survey.body !== nearBody) {
          state.survey = { body: nearBody, progress: 0 };
          state.message = `Surveying ${nearBody.name}… hold steady`;
          state.messageTime = 1;
        }
        state.survey.progress += dt / SCAN.surveySeconds;
        if (state.survey.progress >= 1) {
          events |= surveyBody(nearBody);
          state.survey = null;
          if (events & EVENT_WIN) {
            state.over = true;
            state.won = true;
          }
        }
      } else {
        state.survey = null;
      }

      // Pickups: drift close to collect salvage crates and fuel canisters.
      state.pickups.forEach((p) => {
        if (!p.active) return;
        p.bob += dt;
        if (Math.hypot(p.x - ship.x, p.y - ship.y) < PICKUP.radius + SHIP.radius) {
          p.active = false;
          events |= EVENT_PICKUP;
          if (p.kind === 'fuel') {
            state.fuel = Math.min(SHIP.fuelMax, state.fuel + PICKUP.fuel);
            addLog(`Fuel canister recovered: +${PICKUP.fuel} fuel.`, 'pickup');
          } else {
            state.salvage += PICKUP.salvage;
            addLog(`Salvage crate recovered: +${PICKUP.salvage} salvage.`, 'pickup');
          }
          burst(p.x, p.y, '#f2c94c', 10, 90);
        }
      });

      // Asteroids: drift, spin, and hurt on impact.
      state.asteroids.forEach((a) => {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.rot += a.spin * dt;
        if (a.x < 20 || a.x > WORLD.width - 20) a.vx *= -1;
        if (a.y < 20 || a.y > WORLD.height - 20) a.vy *= -1;
        const d = Math.hypot(a.x - ship.x, a.y - ship.y);
        if (d < a.radius + SHIP.radius) {
          const nx = (ship.x - a.x) / (d || 1);
          const ny = (ship.y - a.y) / (d || 1);
          ship.vx = nx * 220;
          ship.vy = ny * 220;
          ship.x = a.x + nx * (a.radius + SHIP.radius + 2);
          ship.y = a.y + ny * (a.radius + SHIP.radius + 2);
          state.hull = Math.max(0, state.hull - 12);
          state.shake = 1;
          events |= EVENT_HIT;
          addLog('Hull strike! Asteroid impact, −12 hull.', 'alert');
          burst(ship.x, ship.y, '#ff5d5d', 14, 140);
        }
      });

      // Particles fade.
      state.particles = state.particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });

      // Lose: hull gone, or out of fuel and adrift far from the station.
      if (state.hull <= 0) {
        state.over = true;
        state.won = false;
        state.loseReason = 'Hull destroyed by impacts.';
        events |= EVENT_LOSE;
      } else if (state.fuel <= 0 && speedNow < 5 && stationDist > STATION.dockRange + 40 && !state.docked) {
        state.over = true;
        state.won = false;
        state.loseReason = 'Out of fuel, adrift in the dark.';
        events |= EVENT_LOSE;
      }
      return events;
    },
  };
}
