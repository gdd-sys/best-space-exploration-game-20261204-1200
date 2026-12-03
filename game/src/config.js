// AURORA DRIFT — tuning, palette and the Vela Reach star system.
// Every number and colour in one place. The world is a fixed 3200x2400
// logical star map; the camera follows the ship, so no rule below depends
// on the screen size.

export const WORLD = { width: 3200, height: 2400 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  turnSpeed: 3.4,
  thrust: 260,
  brake: 0.92,
  drag: 0.01,
  maxSpeed: 420,
  fuelBurn: 2.0,
  fuelMax: 100,
  hullMax: 100,
  scanCooldown: 1.2,
};

/** Salvage crates and fuel canisters drifting in open space. */
export const PICKUP = { radius: 12, salvage: 8, fuel: 18, count: 14 };

export const ASTEROID = { count: 26, minRadius: 14, maxRadius: 34, maxSpeed: 26 };

/** How far a scan reaches, and how long a survey takes once docked. */
export const SCAN = { range: 260, surveySeconds: 2.0, ringSpeed: 420 };

/** Refuel at Haven Ring: this much salvage buys this much fuel. */
export const REFUEL = { salvageCost: 10, fuelAmount: 25 };

/** Mission clock: one Sol is 60 real seconds; the log stamps Sol + time. */
export const SOL_SECONDS = 60;

/**
 * The bodies worth reaching. Each has an orbit around the system centre,
 * a look, a yield and a discovery written for it. The derelict Aurora is
 * the last one: it only appears on the scan once the other five are charted.
 */
export const BODIES = [
  {
    id: 'cinder', name: 'CINDER', kind: 'planet', orbit: 430, angle: 0.6,
    radius: 64, color: '#e8642c', dark: '#7a2a10', band: '#f5a623',
    salvage: 24, fuel: 0,
    blurb: 'A lava world, still cooling. Rivers of molten rock feed the old smelters.',
    find: 'Cinder surveyed: magma vents venting helium-3. Smelter ruins hold 24 salvage.',
  },
  {
    id: 'verdant', name: 'VERDANT', kind: 'planet', orbit: 620, angle: 2.4,
    radius: 78, color: '#3fae5a', dark: '#14532a', band: '#7ddc9a',
    salvage: 18, fuel: 0,
    blurb: 'An ocean world under one green continent. Something glints in the shallows.',
    find: 'Verdant surveyed: a drowned survey beacon, still pinging. 18 salvage recovered.',
  },
  {
    id: 'frostbite', name: 'FROSTBITE', kind: 'planet', orbit: 820, angle: 4.2,
    radius: 58, color: '#9fd8ef', dark: '#3a6a8a', band: '#e8f6ff',
    salvage: 20, fuel: 12,
    blurb: 'An ice world with geysers of frozen methane. Fuel ice hides in the cracks.',
    find: 'Frostbite surveyed: methane-ice geysers. +20 salvage, +12 fuel refined on site.',
  },
  {
    id: 'dunes', name: 'EMBER DUNES', kind: 'planet', orbit: 1010, angle: 5.6,
    radius: 70, color: '#d9a441', dark: '#7a4d16', band: '#f2d492',
    salvage: 26, fuel: 0,
    blurb: 'A desert of rust-red dunes. Half-buried hulls mark an old caravan route.',
    find: 'Ember Dunes surveyed: a buried caravan freighter. 26 salvage dug out.',
  },
  {
    id: 'tempest', name: 'TEMPEST', kind: 'giant', orbit: 1180, angle: 3.3,
    radius: 110, color: '#b07fd4', dark: '#5b2d7a', band: '#d9b3f0',
    salvage: 30, fuel: 20,
    blurb: 'A ringed storm giant. Its upper clouds rain liquid fuel; its rings hide wrecks.',
    find: 'Tempest surveyed: ring-wrecks stripped for 30 salvage, 20 fuel scooped from the clouds.',
  },
  {
    id: 'aurora', name: 'AURORA DERELICT', kind: 'derelict', orbit: 0, angle: 0,
    radius: 40, color: '#7ef0e0', dark: '#1d5a52', band: '#c8fff4',
    salvage: 50, fuel: 0, hidden: true,
    blurb: 'The lost colony ship Aurora. Its beacon went silent 40 years ago.',
    find: 'AURORA FOUND: the colony ship, intact, crew logs preserved. The Reach is charted.',
  },
];

export const STATION = {
  name: 'HAVEN RING', x: WORLD.width / 2, y: WORLD.height / 2,
  radius: 52, dockRange: 110, repairCost: 8, repairAmount: 25,
};

export const PALETTE = {
  space: '#05070f',
  nebulaA: '#1b2a5e',
  nebulaB: '#4a1d5e',
  nebulaC: '#0d3b3a',
  panel: 'rgba(8, 14, 28, 0.82)',
  panelEdge: '#2a4a6b',
  text: '#e8f1ff',
  muted: '#8fa8c4',
  accent: '#7ef0e0',
  warn: '#ffb347',
  danger: '#ff5d5d',
  fuel: '#ffb347',
  hull: '#7ef0e0',
  salvage: '#f2c94c',
  scan: '#7ef0e0',
  ship: '#e8f1ff',
  flame: '#ffb347',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'aurora-drift.best';
