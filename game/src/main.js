// Gobble Dash — the great turkey escape. Wires input, sound, the world
// and the renderer together, runs the frame loop, and stages a
// deterministic screenshot scene when the page is opened with
// ?shot=<title|chase|kitchen|escaped>&seed=<n>.
import { STEP, KEYS } from './config.js';
import { World, EVENT_CAUGHT, EVENT_OVER, EVENT_ESCAPED, EVENT_CHASE_START, EVENT_STUMBLE } from './world.js';
import { Renderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_ESCAPED, SCREEN_PAUSED } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);
const world = new World(seed);

let screen = SCREEN_TITLE;
let shotMode = false;
let lastTime = 0;
let accumulator = 0;

// A read-only handle for the browser console and for play-testing:
// window.GOBBLE_DASH.world.score, .lives, .distance and .screen.
window.GOBBLE_DASH = {
  world,
  get screen() { return screen; },
};

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  sounds.ensure();
  sounds.gobble();
}

function restart() {
  startRun();
}

function handleEvents(events) {
  if (events & EVENT_CHASE_START) sounds.spotted();
  if (events & EVENT_CAUGHT) sounds.hit();
  if (events & EVENT_STUMBLE) sounds.hit();
  if (events & EVENT_OVER) {
    screen = SCREEN_OVER;
    sounds.caught();
  }
  if (events & EVENT_ESCAPED) {
    screen = SCREEN_ESCAPED;
    sounds.escaped();
    for (let i = 0; i < 60; i += 1) {
      world.burst(200 + Math.random() * 880, 100 + Math.random() * 300, 1, ['#ffd76a', '#ff5a4e', '#7ac74f', '#ffffff'][i % 4], 260);
    }
  }
}

function update(dt) {
  if (screen === SCREEN_TITLE) {
    world.time += dt;
    if (input.anyPressed(KEYS.jump) || input.click()) startRun();
    return;
  }
  if (screen === SCREEN_PAUSED) {
    if (input.anyPressed(KEYS.pause) || input.click()) screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
    world.time += dt;
    if (input.anyPressed(KEYS.restart) || input.click()) restart();
    return;
  }

  // Playing.
  if (input.anyPressed(KEYS.pause)) {
    screen = SCREEN_PAUSED;
    return;
  }
  if (input.anyPressed(KEYS.mute)) {
    sounds.ensure();
    sounds.toggleMute();
  }
  const jumpPressed = input.anyPressed(KEYS.jump) || input.click();
  let events = 0;
  const stepInput = {
    jump: jumpPressed,
    duck: input.anyHeld(KEYS.duck),
    dash: input.anyPressed(KEYS.dash),
  };
  // Sound hooks for the actions the step just took.
  const beforeJumps = world.turkey.jumps;
  const beforeFeathers = world.feathers;
  const beforeCorn = world.corn;
  events = world.step(dt, stepInput);
  if (world.turkey.jumps > beforeJumps) {
    sounds.ensure();
    if (world.turkey.jumps === 1) sounds.jump();
    else sounds.doubleJump();
  }
  if (world.feathers < beforeFeathers) sounds.dash();
  if (world.corn > beforeCorn) sounds.corn();
  handleEvents(events);
}

function frame(timestamp) {
  requestAnimationFrame(frame);
  if (shotMode) return;
  if (!lastTime) lastTime = timestamp;
  let dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (dt > 0.25) dt = 0.25;
  accumulator += dt;
  while (accumulator >= STEP) {
    update(STEP);
    accumulator -= STEP;
  }
  renderer.draw(world, screen);
  input.endFrame();
}

// A staged screenshot scene: play the world forward once, draw one
// frame, and stop — the page is a still for the screenshot tool.
if (shotName) {
  shotMode = true;
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  world.best = staged.best;
  renderer.draw(world, screen);
  document.title = `Gobble Dash — shot ${shotName}`;
} else {
  requestAnimationFrame(frame);
}
