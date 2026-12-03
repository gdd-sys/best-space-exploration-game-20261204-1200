// AURORA DRIFT — the renderer: nebula starfield, planets, the ship,
// particles, scan rings, the HUD (fuel, hull, salvage, data, clock),
// the discovery log, the minimap and the title / win / lose screens.
// One canvas, logical 1280x720, scaled to the window.

import { PALETTE, SHIP, STATION, WORLD, FONT, FONT_MONO } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const VIEW = { width: 1280, height: 720 };
const TAU = Math.PI * 2;

const NEBULAE = [
  { x: 500, y: 400, r: 700, color: 'rgba(27,42,94,0.55)' },
  { x: 2600, y: 600, r: 800, color: 'rgba(74,29,94,0.5)' },
  { x: 1800, y: 1900, r: 750, color: 'rgba(13,59,58,0.5)' },
  { x: 700, y: 2000, r: 600, color: 'rgba(90,40,20,0.35)' },
  { x: 2900, y: 1900, r: 500, color: 'rgba(27,42,94,0.4)' },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(6, w * Math.min(1, frac)), h, 4);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 12px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  const rng = createRandom(1337);
  for (let i = 0; i < 520; i += 1) {
    stars.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height,
      r: 0.6 + rng() * 1.8, tw: rng() * TAU, bright: 0.4 + rng() * 0.6,
    });
  }

  function fitCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = VIEW.width * dpr;
    canvas.height = VIEW.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  function camera(state) {
    const ship = state.ship;
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 10 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 10 : 0;
    return {
      x: Math.max(0, Math.min(WORLD.width - VIEW.width, ship.x - VIEW.width / 2 + shakeX)),
      y: Math.max(0, Math.min(WORLD.height - VIEW.height, ship.y - VIEW.height / 2 + shakeY)),
    };
  }

  function drawBackground(cam, time) {
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    NEBULAE.forEach((n) => {
      const x = n.x - cam.x;
      const y = n.y - cam.y;
      if (x < -n.r || x > VIEW.width + n.r || y < -n.r || y > VIEW.height + n.r) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - n.r, y - n.r, n.r * 2, n.r * 2);
    });
    stars.forEach((s) => {
      const x = s.x - cam.x;
      const y = s.y - cam.y;
      if (x < -4 || x > VIEW.width + 4 || y < -4 || y > VIEW.height + 4) return;
      const a = s.bright * (0.7 + 0.3 * Math.sin(time * 2 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfeaff';
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawPlanet(ctx2, body, cam, time) {
    const x = body.x - cam.x;
    const y = body.y - cam.y;
    if (x < -body.radius - 80 || x > VIEW.width + body.radius + 80) return;
    if (y < -body.radius - 80 || y > VIEW.height + body.radius + 80) return;
    const g = ctx2.createRadialGradient(x - body.radius * 0.35, y - body.radius * 0.35, body.radius * 0.1, x, y, body.radius);
    g.addColorStop(0, body.color);
    g.addColorStop(1, body.dark);
    ctx2.fillStyle = g;
    ctx2.beginPath();
    ctx2.arc(x, y, body.radius, 0, TAU);
    ctx2.fill();
    // Surface bands, clipped to the disc.
    ctx2.save();
    ctx2.beginPath();
    ctx2.arc(x, y, body.radius, 0, TAU);
    ctx2.clip();
    ctx2.globalAlpha = 0.35;
    ctx2.fillStyle = body.band;
    for (let i = -2; i <= 2; i += 1) {
      ctx2.beginPath();
      ctx2.ellipse(x, y + i * body.radius * 0.38, body.radius * 1.05, body.radius * 0.14, 0.08 * i, 0, TAU);
      ctx2.fill();
    }
    ctx2.globalAlpha = 0.25;
    ctx2.fillStyle = body.dark;
    const cr = createRandom(body.radius * 7 + 5);
    for (let i = 0; i < 6; i += 1) {
      const a = cr() * TAU;
      const d = cr() * body.radius * 0.6;
      ctx2.beginPath();
      ctx2.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 3 + cr() * 7, 0, TAU);
      ctx2.fill();
    }
    ctx2.restore();
    // Atmosphere glow.
    ctx2.strokeStyle = body.color;
    ctx2.globalAlpha = 0.5;
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.arc(x, y, body.radius + 3, 0, TAU);
    ctx2.stroke();
    ctx2.globalAlpha = 1;
    if (body.kind === 'giant') {
      ctx2.strokeStyle = 'rgba(217,179,240,0.75)';
      ctx2.lineWidth = 5;
      ctx2.beginPath();
      ctx2.ellipse(x, y, body.radius * 1.55, body.radius * 0.32, -0.35, 0, TAU);
      ctx2.stroke();
      ctx2.strokeStyle = 'rgba(217,179,240,0.4)';
      ctx2.lineWidth = 3;
      ctx2.beginPath();
      ctx2.ellipse(x, y, body.radius * 1.75, body.radius * 0.42, -0.35, 0, TAU);
      ctx2.stroke();
    }
    if (body.kind === 'derelict') {
      // The lost ship: a long dark hull with a blinking beacon.
      ctx2.save();
      ctx2.translate(x, y);
      ctx2.rotate(0.5);
      ctx2.fillStyle = '#22303e';
      roundRect(ctx2, -46, -12, 92, 24, 8);
      ctx2.fill();
      ctx2.fillStyle = '#3a5468';
      ctx2.fillRect(-10, -20, 26, 8);
      ctx2.fillStyle = (Math.floor(time * 2) % 2 === 0) ? '#ff5d5d' : '#5a1a1a';
      ctx2.beginPath();
      ctx2.arc(38, 0, 4, 0, TAU);
      ctx2.fill();
      ctx2.restore();
    }
    // Label and survey state.
    ctx2.font = `700 13px ${FONT_MONO}`;
    ctx2.textAlign = 'center';
    ctx2.textBaseline = 'bottom';
    ctx2.fillStyle = body.surveyed ? '#7ef0e0' : PALETTE.text;
    ctx2.fillText(body.surveyed ? `✓ ${body.name}` : body.name, x, y - body.radius - 10);
    if (!body.surveyed && body.revealed) {
      ctx2.font = `11px ${FONT_MONO}`;
      ctx2.fillStyle = PALETTE.muted;
      ctx2.fillText('approach slowly to survey', x, y - body.radius + 22);
    }
  }

  function drawStation(cam, time) {
    const x = STATION.x - cam.x;
    const y = STATION.y - cam.y;
    if (x < -120 || x > VIEW.width + 120 || y < -120 || y > VIEW.height + 120) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.15);
    ctx.strokeStyle = '#9fd8ef';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#2a4a6b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius - 14, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#f2c94c';
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * STATION.radius, Math.sin(a) * STATION.radius, 5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#e8f1ff';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#05070f';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, TAU);
    ctx.fill();
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(STATION.name, x, y - STATION.radius - 10);
    ctx.font = `11px ${FONT_MONO}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('dock to refuel · repair', x, y + STATION.radius + 18);
  }

  function drawShip(state, cam, time) {
    const ship = state.ship;
    const x = ship.x - cam.x;
    const y = ship.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flick = 16 + Math.sin(time * 40) * 6;
      const g = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
      g.addColorStop(0, '#ffe08a');
      g.addColorStop(1, 'rgba(255,90,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(-14 - flick, 0);
      ctx.lineTo(-12, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7ef0e0';
    ctx.beginPath();
    ctx.arc(6, 0, 4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,241,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    // Nav line to the current target.
    if (state.navTarget) {
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(126,240,224,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(state.navTarget.x - cam.x, state.navTarget.y - cam.y);
      ctx.stroke();
      ctx.restore();
      ctx.font = `11px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.accent;
      ctx.fillText(`▸ ${state.navTarget.label}`, x + 18, y - 18);
    }
    // Survey progress ring.
    if (state.survey) {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.arc(x, y, 30, -Math.PI / 2, -Math.PI / 2 + state.survey.progress * TAU);
      ctx.stroke();
    }
  }

  function drawWorld(state, cam, time) {
    state.asteroids.forEach((a) => {
      const x = a.x - cam.x;
      const y = a.y - cam.y;
      if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a.rot);
      ctx.fillStyle = '#6b5a49';
      ctx.beginPath();
      a.points.forEach((p, i) => {
        const ang = (i / a.points.length) * TAU;
        const r = a.radius * p;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      });
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a7660';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });
    state.pickups.forEach((p) => {
      if (!p.active) return;
      const x = p.x - cam.x;
      const y = p.y - cam.y;
      if (x < -30 || x > VIEW.width + 30 || y < -30 || y > VIEW.height + 30) return;
      const bob = Math.sin(p.bob * 2) * 3;
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.strokeStyle = p.kind === 'fuel' ? '#ffb347' : '#f2c94c';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -8, 16, 16);
      ctx.fillStyle = p.kind === 'fuel' ? '#ffb347' : '#f2c94c';
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.kind === 'fuel' ? 'F' : '$', 0, 0.5);
      ctx.restore();
    });
    state.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (state.scanRing) {
      const r = state.scanRing.r;
      ctx.strokeStyle = `rgba(126,240,224,${Math.max(0, 1 - r / 280)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(state.scanRing.x - cam.x, state.scanRing.y - cam.y, r, 0, TAU);
      ctx.stroke();
    }
  }

  function drawHud(state, muted) {
    // Top-left status panel.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 12, 12, 264, 118, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('AURORA DRIFT', 24, 34);
    ctx.font = `11px ${FONT_MONO}`;
    ctx.fillStyle = PALETTE.muted;
    const sol = 1 + Math.floor(state.time / 60);
    ctx.fillText(`SOL ${sol}   T+${Math.floor(state.time)}s`, 24, 52);
    bar(ctx, 24, 60, 240, 16, state.fuel / SHIP.fuelMax, state.fuel < 25 ? PALETTE.danger : PALETTE.fuel, `FUEL ${Math.ceil(state.fuel)}`);
    bar(ctx, 24, 82, 240, 16, state.hull / SHIP.hullMax, state.hull < 30 ? PALETTE.danger : PALETTE.hull, `HULL ${Math.ceil(state.hull)}`);
    ctx.fillStyle = PALETTE.salvage;
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillText(`SALVAGE ${state.salvage} ⬡`, 24, 116);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(`DATA ${state.data}/6`, 150, 116);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(muted ? 'MUTED [M]' : 'SOUND ON [M]', 1256, 30);
    ctx.textAlign = 'left';

    // Objective strip, top centre.
    const objective = state.data >= 6
      ? 'ALL BODIES CHARTED'
      : state.data >= 5
        ? 'OBJECTIVE: reach the AURORA DERELICT'
        : `OBJECTIVE: survey ${6 - state.data} more ${6 - state.data === 1 ? 'body' : 'bodies'} — scan [E], dock slow`;
    ctx.font = `600 13px ${FONT_MONO}`;
    const w = ctx.measureText(objective).width + 28;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, (VIEW.width - w) / 2, 12, w, 30, 15);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.textAlign = 'center';
    ctx.fillText(objective, VIEW.width / 2, 32);
    ctx.textAlign = 'left';

    // Dock prompt.
    if (state.docked) {
      const line = state.fuel < SHIP.fuelMax && state.salvage >= 10
        ? '[F] refuel +25 fuel for 10 salvage'
        : state.hull < SHIP.hullMax && state.salvage >= 8
          ? '[F] repair +25 hull for 8 salvage'
          : 'Docked — fully stocked';
      ctx.font = `600 13px ${FONT_MONO}`;
      const lw = ctx.measureText(line).width + 28;
      ctx.fillStyle = 'rgba(20,40,60,0.9)';
      roundRect(ctx, (VIEW.width - lw) / 2, VIEW.height - 96, lw, 30, 15);
      ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.textAlign = 'center';
      ctx.fillText(line, VIEW.width / 2, VIEW.height - 76);
      ctx.textAlign = 'left';
    }

    // Centre message.
    if (state.messageTime > 0 && state.message) {
      ctx.font = `600 14px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(state.message, VIEW.width / 2, 64);
      ctx.textAlign = 'left';
    }

    // Controls hint, bottom centre.
    ctx.font = `11px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(143,168,196,0.85)';
    ctx.textAlign = 'center';
    ctx.fillText('W thrust · A/D steer · S brake · E scan · F dock/trade · click map to set nav · P pause', VIEW.width / 2, VIEW.height - 14);
    ctx.textAlign = 'left';
  }

  function drawLog(state) {
    const x = VIEW.width - 312;
    const y = 54;
    const h = 250;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, 300, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('▤ DISCOVERY LOG', x + 14, y + 22);
    ctx.font = `11px ${FONT_MONO}`;
    const shown = state.log.slice(0, 8);
    shown.forEach((entry, i) => {
      const ly = y + 46 + i * 26;
      ctx.fillStyle = entry.kind === 'discovery' ? '#7ef0e0' : entry.kind === 'alert' ? '#ffb347' : entry.kind === 'pickup' ? '#f2c94c' : '#8fa8c4';
      ctx.fillText(`● ${entry.time}`, x + 14, ly);
      ctx.fillStyle = PALETTE.text;
      const text = entry.text.length > 30 ? `${entry.text.slice(0, 30)}…` : entry.text;
      ctx.fillText(text, x + 14, ly + 13);
    });
    if (state.log.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Nothing found yet. Fly out and scan.', x + 14, y + 48);
    }
  }

  function drawMinimap(state) {
    const mw = 210;
    const mh = 158;
    const x = 12;
    const y = VIEW.height - mh - 12;
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, mw, mh, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('VELA REACH', x + 10, y + 16);
    state.bodies.forEach((b) => {
      if (!b.revealed) return;
      ctx.fillStyle = b.surveyed ? '#7ef0e0' : b.color;
      ctx.beginPath();
      ctx.arc(x + b.x * sx, y + b.y * sy, b.surveyed ? 4 : 3, 0, TAU);
      ctx.fill();
    });
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(x + STATION.x * sx - 3, y + STATION.y * sy - 3, 6, 6);
    if (state.navTarget) {
      ctx.strokeStyle = '#7ef0e0';
      ctx.lineWidth = 1.5;
      const nx = x + state.navTarget.x * sx;
      const ny = y + state.navTarget.y * sy;
      ctx.beginPath();
      ctx.moveTo(nx - 5, ny);
      ctx.lineTo(nx + 5, ny);
      ctx.moveTo(nx, ny - 5);
      ctx.lineTo(nx, ny + 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + state.ship.x * sx, y + state.ship.y * sy, 3.5, 0, TAU);
    ctx.fill();
    // Viewport box.
    const cam = camera(state);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + cam.x * sx, y + cam.y * sy, VIEW.width * sx, VIEW.height * sy);
  }

  function drawTitle(state, best) {
    const t = state.time;
    drawBackground({ x: 1000 - Math.sin(t * 0.05) * 60, y: 800 }, t);
    // A hero planet on the title screen, kept clear of the centred text.
    const g = ctx.createRadialGradient(1060, 560, 40, 1060, 560, 180);
    g.addColorStop(0, '#b07fd4');
    g.addColorStop(1, '#5b2d7a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(1060, 560, 160, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,179,240,0.7)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(1060, 560, 240, 48, -0.3, 0, TAU);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 16px ${FONT_MONO}`;
    ctx.fillText('— A SPACE EXPLORATION GAME —', VIEW.width / 2, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 84px system-ui, sans-serif';
    ctx.fillText('AURORA DRIFT', VIEW.width / 2, 240);
    ctx.font = `400 20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Chart the Vela Reach. Find the lost ship Aurora. Mind your fuel.', VIEW.width / 2, 282);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 15px ${FONT_MONO}`;
    if (Math.floor(t * 2) % 2 === 0) ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', VIEW.width / 2, 350);
    ctx.font = `13px ${FONT_MONO}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('W thrust · A/D steer · S brake · E scan · F dock & trade · click to set nav', VIEW.width / 2, 400);
    ctx.fillText('Survey all 6 bodies: 5 planets and the derelict Aurora. Asteroids hurt. Fuel is life.', VIEW.width / 2, 424);
    if (best > 0) {
      ctx.fillStyle = PALETTE.salvage;
      ctx.fillText(`BEST RUN: ${best} salvage`, VIEW.width / 2, 462);
    }
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(5,7,15,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    if (state.won) {
      ctx.fillStyle = PALETTE.accent;
      ctx.font = '700 56px system-ui, sans-serif';
      ctx.fillText('THE REACH IS CHARTED', VIEW.width / 2, 240);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `400 20px ${FONT}`;
      ctx.fillText('The Aurora is found. Her crew logs are safe. You mapped it all.', VIEW.width / 2, 284);
    } else {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = '700 56px system-ui, sans-serif';
      ctx.fillText('MISSION LOST', VIEW.width / 2, 240);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `400 20px ${FONT}`;
      ctx.fillText(state.loseReason || 'The drift took you.', VIEW.width / 2, 284);
    }
    ctx.font = `600 16px ${FONT_MONO}`;
    ctx.fillStyle = PALETTE.salvage;
    ctx.fillText(`SALVAGE ${state.salvage}   ·   DATA ${state.data}/6   ·   TIME ${Math.floor(state.time)}s`, VIEW.width / 2, 340);
    if (state.won && state.salvage > best) {
      ctx.fillStyle = PALETTE.accent;
      ctx.fillText('★ NEW BEST RUN ★', VIEW.width / 2, 376);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 15px ${FONT_MONO}`;
    if (Math.floor(state.time * 2) % 2 === 0) ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', VIEW.width / 2, 430);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,7,15,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = `15px ${FONT_MONO}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P to resume', VIEW.width / 2, 372);
    ctx.textAlign = 'left';
  }

  return {
    draw(state, screen, best, muted) {
      const time = state.time;
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      const cam = camera(state);
      drawBackground(cam, time);
      state.bodies.forEach((b) => {
        if (b.revealed) drawPlanet(ctx, b, cam, time);
      });
      drawStation(cam, time);
      drawWorld(state, cam, time);
      drawShip(state, cam, time);
      drawHud(state, muted);
      drawLog(state);
      drawMinimap(state);
      if (screen === SCREEN_OVER) drawOver(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}
