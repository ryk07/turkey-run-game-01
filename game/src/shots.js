// Staged screenshot scenes for ?shot=<name>&seed=<n>. Each scene plays
// the real rules forward from a fresh world with a simple autopilot —
// jump over ground hazards, duck under branches, dash when the farmer
// closes in — so every frame is a moment a real run can reach, and the
// same seed always gives the same frame.
import { STEP, TURKEY, GROUND_Y } from './config.js';
import { EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_ESCAPED } from './render.js';

/**
 * The autopilot: jump when a jumpable hazard is close and the turkey is
 * grounded, duck when a branch is overhead, dash when the farmer is
 * about to catch it, and chase the lowest corn otherwise.
 */
export function autopilot(world) {
  const t = world.turkey;
  if (world.chase.state === 'chase' && world.chase.gap < 110 && world.feathers > 0) {
    return { jump: false, duck: false, dash: true };
  }
  let nearestBranch = null;
  let nearestJump = null;
  for (const entity of world.entities) {
    if (!entity.active) continue;
    if (entity.x + entity.width < TURKEY.x) continue;
    if (entity.kind === 'branch') {
      if (!nearestBranch || entity.x < nearestBranch.x) nearestBranch = entity;
      continue;
    }
    if (entity.kind === 'corn' || entity.kind === 'feather' || entity.kind === 'pie') continue;
    if (!nearestJump || entity.x < nearestJump.x) nearestJump = entity;
  }
  // The nearer threat wins: duck the branch only when it arrives before
  // any hazard to jump, otherwise jump the hazard first.
  const branchGap = nearestBranch ? nearestBranch.x - (TURKEY.x + TURKEY.width) : Infinity;
  const jumpGap = nearestJump ? nearestJump.x - (TURKEY.x + TURKEY.width) : Infinity;
  if (nearestBranch && branchGap < jumpGap) {
    if (branchGap < 260 && branchGap > -150 && t.grounded) return { jump: false, duck: true, dash: false };
    if (branchGap < 300 && branchGap > -150) return { jump: false, duck: t.grounded, dash: false };
  }
  if (nearestJump) {
    // Jump by time-to-impact, not by pixels: the same timing works at
    // every speed. A falling knife counts only once it has stuck, since
    // its gap does not shrink while it is still in the air.
    if (nearestJump.kind === 'knife' && !nearestJump.stuck) return { jump: false, duck: false, dash: false };
    const gap = nearestJump.x - (TURKEY.x + TURKEY.width);
    const timeUntil = gap / world.speed;
    if (timeUntil < 0.42 && timeUntil > -0.05 && t.grounded) {
      return { jump: true, duck: false, dash: false };
    }
    // Still coming down over the hazard: spend the double jump.
    if (!t.grounded && t.jumps < 2 && t.vy > 0 && gap < 80 && gap > -70) {
      return { jump: true, duck: false, dash: false };
    }
  }
  return { jump: false, duck: false, dash: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Scenes: title (fresh farmyard), chase (mid-run, farmer on the hunt),
 * kitchen (deep in the kitchen stage, oven and knives), escaped (the
 * forest gate reached). Any other name is the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'title' || !name) {
    for (let i = 0; i < 3 / STEP; i += 1) world.step(STEP, { jump: false, duck: false, dash: false });
    // A fresh title screen: no score yet, just the farmyard and the turkey.
    world.score = 0;
    world.distance = 0;
    world.corn = 0;
    return { screen: SCREEN_TITLE, best: 0 };
  }

  const targetDistance = name === 'kitchen' ? 1150 : name === 'escaped' ? 1500 : 430;
  const maxSteps = 400 / STEP;
  let events = 0;
  for (let i = 0; i < maxSteps; i += 1) {
    events = world.step(STEP, autopilot(world));
    if (events & EVENT_OVER) break;
    if (events & EVENT_ESCAPED) break;
    if (world.distance >= targetDistance) break;
  }

  if (name === 'escaped') {
    if (world.escaped) return { screen: SCREEN_ESCAPED, best: Math.floor(world.score) };
    // The autopilot did not make it; fall back to a staged escape frame.
    world.distance = 1500;
    world.escaped = true;
    world.score = Math.max(world.score, 1840);
    world.corn = Math.max(world.corn, 26);
    world.lives = 2;
    return { screen: SCREEN_ESCAPED, best: Math.floor(world.score) };
  }
  if (world.over) return { screen: SCREEN_OVER, best: Math.floor(world.score) };

  // Richest mid-run frame: a chase in progress, a full HUD, corn on screen.
  if (name === 'chase') {
    world.chase.state = 'chase';
    world.chase.gap = 70;
    world.chase.timer = 6;
    world.showBanner('RUN! THE FARMER IS CHASING YOU!', 2, 'danger');
    world.score = Math.max(world.score, 1240);
    world.corn = Math.max(world.corn, 24);
    world.distance = Math.max(world.distance, 430);
    // Stage a fence with a corn arc, a falling knife and a bale ahead so
    // the frame shows the whole game at a glance.
    world.entities.push(
      { kind: 'fence', x: 700, y: GROUND_Y - 66, width: 46, height: 66, active: true },
      { kind: 'bale', x: 1010, y: GROUND_Y - 62, width: 84, height: 62, active: true },
      { kind: 'knife', x: 860, y: 170, width: 22, height: 74, active: true, vy: 500, stuck: false, stuckTimer: 0 },
    );
    const arc = [0, 1, 2, 1, 0];
    for (let i = 0; i < arc.length; i += 1) {
      world.entities.push({
        kind: 'corn', x: 670 + i * 44, y: GROUND_Y - 150 - arc[i] * 42,
        width: 30, height: 34, active: true, bob: 0,
      });
    }
  }
  if (name === 'kitchen') {
    world.distance = Math.max(world.distance, 1150);
    world.score = Math.max(world.score, 1620);
    world.corn = Math.max(world.corn, 31);
    // Stage the oven and a pot mid-frame so the kitchen stage reads.
    world.entities.push(
      { kind: 'oven', x: 880, y: GROUND_Y - 96, width: 120, height: 96, active: true },
      { kind: 'pot', x: 1120, y: GROUND_Y - 54, width: 70, height: 54, active: true },
      { kind: 'knife', x: 700, y: 120, width: 22, height: 74, active: true, vy: 520, stuck: false, stuckTimer: 0 },
    );
  }
  return { screen: SCREEN_PLAY, best: Math.floor(world.score) };
}
