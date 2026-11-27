// Tuning and constants for Gobble Dash — the great turkey escape.
// One screen is 1280x720. The turkey runs left to right through three
// stages (farmyard, barn, kitchen) and escapes at ESCAPE_DISTANCE metres.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 620;
export const STEP = 1 / 60;

export const TURKEY = {
  x: 220,
  width: 74,
  height: 62,
  duckHeight: 38,
  jumpVelocity: -900,
  doubleJumpVelocity: -780,
  gravity: 2000,
  dashSpeed: 980,
  dashTime: 0.55,
};

export const RUN = {
  baseSpeed: 340,
  maxSpeed: 620,
  speedPerMetre: 0.09,
  chaseSpeedBonus: 120,
};

export const ESCAPE_DISTANCE = 1500;
export const START_LIVES = 3;
export const CORN_SCORE = 10;
export const FEATHER_SCORE = 25;
export const PIE_SCORE = 50;

// Stage boundaries in metres. Each stage changes the palette, the
// scenery and which hazards spawn.
export const STAGES = [
  { name: 'FARMYARD', from: 0, to: 500, sky: '#f6c453', skyTop: '#e8873a', ground: '#8a5a2b', groundTop: '#a9713a' },
  { name: 'THE BARN', from: 500, to: 1000, sky: '#c96f2e', skyTop: '#8a4a22', ground: '#6e4520', groundTop: '#8a5a2b' },
  { name: 'THE KITCHEN', from: 1000, to: 1500, sky: '#7a3b2e', skyTop: '#4a2320', ground: '#5d2f24', groundTop: '#7a4030' },
];

// Hazard kinds and their sizes (width x height in pixels).
export const HAZARDS = {
  fence: { w: 46, h: 66 },
  bale: { w: 84, h: 62 },
  puddle: { w: 110, h: 18 },
  pumpkin: { w: 56, h: 52 },
  knife: { w: 22, h: 74 },
  oven: { w: 120, h: 96 },
  pot: { w: 70, h: 54 },
};

// A farmer chase event: the farmer sprints in from the left and hunts
// the turkey for CHASE_SECONDS; outrun him and he gives up.
export const CHASE = {
  warnSeconds: 2.2,
  chaseSeconds: 9,
  catchDistance: 46,
  giveUpDistance: 320,
  firstAtMetres: 320,
  repeatEveryMetres: 420,
};

export const KEYS = {
  jump: ['Space', 'ArrowUp', 'KeyW'],
  duck: ['ArrowDown', 'KeyS'],
  dash: ['ShiftLeft', 'ShiftRight', 'KeyD'],
  restart: ['KeyR', 'Enter'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
};
