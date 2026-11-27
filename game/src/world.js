// The game world: the turkey, the farmer, the hazards, the pickups and
// the three stages. Pure logic — no canvas, no DOM — so the same step
// function drives live play and the staged screenshot scenes.
import {
  VIEW, GROUND_Y, STEP, TURKEY, RUN, ESCAPE_DISTANCE, START_LIVES,
  CORN_SCORE, FEATHER_SCORE, PIE_SCORE, STAGES, HAZARDS, CHASE,
} from './config.js';
import { makeRandom, range, pick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_CAUGHT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CHASE_START = 8;
export const EVENT_CHASE_END = 16;
export const EVENT_STUMBLE = 32;

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_PUDDLE = 'puddle';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';
export const KIND_POT = 'pot';
export const KIND_BRANCH = 'branch';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_PIE = 'pie';

const BRANCH_Y = GROUND_Y - 110;
const BRANCH_H = 60;
const MAX_FEATHERS = 3;

export function stageAt(distance) {
  for (const stage of STAGES) {
    if (distance < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

export function stageIndexAt(distance) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance < STAGES[i].to) return i;
  }
  return STAGES.length - 1;
}

export class World {
  constructor(seed = 1) {
    this.random = makeRandom(seed);
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.lives = START_LIVES;
    this.corn = 0;
    this.feathers = 1;
    this.pies = 0;
    this.speed = RUN.baseSpeed;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem('gobble-dash-best') || 0) || 0;
    } catch (error) { this.best = 0; }
    this.turkey = {
      y: GROUND_Y - TURKEY.height,
      vy: 0,
      jumps: 0,
      ducking: false,
      dashTimer: 0,
      invincibleTimer: 0,
      stumbleTimer: 0,
      squash: 0,
      grounded: true,
    };
    this.entities = [];
    this.particles = [];
    this.floaters = [];
    this.banner = null;
    this.bannerTimer = 0;
    this.spawnTimer = 1.1;
    this.knifeTimer = 3.5;
    this.chase = { state: 'gone', gap: 260, timer: 0, nextAt: CHASE.firstAtMetres };
    this.cameraShake = 0;
    this.runTime = 0;
    this.escaped = false;
    this.over = false;
    this.dustTimer = 0;
    this.spawnInitialCorn();
  }

  spawnInitialCorn() {
    for (let i = 0; i < 5; i += 1) {
      this.entities.push({
        kind: KIND_CORN, x: 560 + i * 46, y: GROUND_Y - 120 - Math.sin(i * 0.9) * 40,
        width: 30, height: 34, active: true, bob: this.random() * Math.PI * 2,
      });
    }
  }

  showBanner(text, seconds, tone = 'info') {
    this.banner = { text, tone };
    this.bannerTimer = seconds;
  }

  addFloater(x, y, text, tone = 'score') {
    this.floaters.push({ x, y, text, tone, life: 1.1 });
  }

  burst(x, y, count, color, speed = 220) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.random() * Math.PI * 2;
      const power = range(this.random, 0.3, 1) * speed;
      this.particles.push({
        x, y, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power - 120,
        life: range(this.random, 0.4, 0.9), maxLife: 0.9, size: range(this.random, 3, 8), color,
      });
    }
  }

  turkeyBox() {
    const height = this.turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    return { x: TURKEY.x, y: this.turkey.y + (TURKEY.height - height), width: TURKEY.width, height };
  }

  jump() {
    const t = this.turkey;
    if (t.stumbleTimer > 0) return false;
    if (t.grounded) {
      t.vy = TURKEY.jumpVelocity;
      t.grounded = false;
      t.jumps = 1;
      t.squash = -0.18;
      this.burst(TURKEY.x + 30, GROUND_Y, 6, '#d9c9a8', 120);
      return 'jump';
    }
    if (t.jumps < 2) {
      t.vy = TURKEY.doubleJumpVelocity;
      t.jumps = 2;
      t.squash = -0.12;
      this.burst(TURKEY.x + 30, t.y + 30, 8, '#ffffff', 160);
      return 'double';
    }
    return false;
  }

  dash() {
    const t = this.turkey;
    if (this.feathers <= 0 || t.dashTimer > 0 || t.stumbleTimer > 0) return false;
    this.feathers -= 1;
    t.dashTimer = TURKEY.dashTime;
    t.invincibleTimer = Math.max(t.invincibleTimer, TURKEY.dashTime + 0.15);
    this.burst(TURKEY.x, t.y + 30, 12, '#ffd76a', 260);
    return true;
  }

  runSpeed() {
    let speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + this.distance * RUN.speedPerMetre);
    if (this.turkey.dashTimer > 0) speed = TURKEY.dashSpeed;
    if (this.turkey.stumbleTimer > 0) speed *= 0.45;
    return speed;
  }

  hazardsForStage(stageIndex) {
    if (stageIndex === 0) return [KIND_FENCE, KIND_BALE, KIND_PUMPKIN, KIND_PUDDLE, KIND_BRANCH];
    if (stageIndex === 1) return [KIND_FENCE, KIND_BALE, KIND_PUMPKIN, KIND_PUDDLE, KIND_BRANCH, KIND_KNIFE];
    return [KIND_OVEN, KIND_POT, KIND_PUMPKIN, KIND_PUDDLE, KIND_KNIFE, KIND_BRANCH];
  }

  spawnHazard() {
    const stageIndex = stageIndexAt(this.distance);
    const kind = pick(this.random, this.hazardsForStage(stageIndex));
    const x = VIEW.width + 90;
    if (kind === KIND_KNIFE) {
      // A knife drops from the sky ahead of the turkey, sticks in the
      // ground, and then scrolls with the world like any ground hazard.
      // Never drop one on top of another hazard: a branch and a knife at
      // the same spot cannot both be dodged.
      const targetX = TURKEY.x + range(this.random, 280, 880);
      if (!this.entities.some((entity) => entity.active && Math.abs(entity.x - targetX) < 220)) {
        this.entities.push({
          kind, x: targetX, y: -90,
          width: HAZARDS.knife.w, height: HAZARDS.knife.h, active: true,
          vy: range(this.random, 460, 620), stuck: false, stuckTimer: 0,
        });
      }
      return;
    }
    if (kind === KIND_PUDDLE) {
      this.entities.push({
        kind, x, y: GROUND_Y - HAZARDS.puddle.h, width: HAZARDS.puddle.w,
        height: HAZARDS.puddle.h, active: true,
      });
      return;
    }
    if (kind === KIND_BRANCH) {
      this.entities.push({
        kind, x, y: BRANCH_Y, width: 70, height: BRANCH_H, active: true,
      });
      return;
    }
    const size = HAZARDS[kind];
    this.entities.push({
      kind, x, y: GROUND_Y - size.h, width: size.w, height: size.h, active: true,
    });
    // A corn arc over the obstacle rewards a good jump.
    if (this.random() < 0.75) {
      const arc = [0, 1, 2, 1, 0];
      for (let i = 0; i < arc.length; i += 1) {
        this.entities.push({
          kind: KIND_CORN, x: x + i * 44 - 30, y: GROUND_Y - 150 - arc[i] * 42,
          width: 30, height: 34, active: true, bob: this.random() * Math.PI * 2,
        });
      }
    }
  }

  spawnPickupLine() {
    const kind = this.random() < 0.12 ? KIND_FEATHER : KIND_CORN;
    const baseY = kind === KIND_FEATHER ? GROUND_Y - 210 : GROUND_Y - 120;
    const count = kind === KIND_FEATHER ? 1 : 4;
    for (let i = 0; i < count; i += 1) {
      this.entities.push({
        kind, x: VIEW.width + 90 + i * 48, y: baseY - Math.sin(i * 1.1) * 26,
        width: 30, height: 34, active: true, bob: this.random() * Math.PI * 2,
      });
    }
    if (this.lives < START_LIVES && this.random() < 0.25) {
      this.entities.push({
        kind: KIND_PIE, x: VIEW.width + 320, y: GROUND_Y - 170,
        width: 40, height: 36, active: true, bob: 0,
      });
    }
  }

  maybeStartChase() {
    if (this.chase.state !== 'gone') return EVENT_NONE;
    if (this.distance < this.chase.nextAt) return EVENT_NONE;
    this.chase.state = 'warn';
    this.chase.timer = CHASE.warnSeconds;
    this.chase.gap = 300;
    this.showBanner('THE FARMER SPOTTED YOU!', CHASE.warnSeconds, 'danger');
    return EVENT_NONE;
  }

  updateChase(dt) {
    const chase = this.chase;
    if (chase.state === 'warn') {
      chase.timer -= dt;
      chase.gap = Math.max(240, chase.gap - 260 * dt);
      if (chase.timer <= 0) {
        chase.state = 'chase';
        chase.timer = CHASE.chaseSeconds;
        this.showBanner('RUN! THE FARMER IS CHASING YOU!', 1.6, 'danger');
        return EVENT_CHASE_START;
      }
      return EVENT_NONE;
    }
    if (chase.state === 'chase') {
      chase.timer -= dt;
      // The farmer runs a little faster than the turkey's cruising speed:
      // stand still and he catches you in seconds, stumble and he gains
      // fast — but a golden-feather dash (980) pulls away from him.
      const cruiseSpeed = Math.min(RUN.maxSpeed, RUN.baseSpeed + this.distance * RUN.speedPerMetre);
      const farmerSpeed = cruiseSpeed + 55;
      chase.gap -= (farmerSpeed - this.speed) * dt;
      if (chase.gap <= CHASE.catchDistance) {
        return this.farmerCatches();
      }
      if (chase.timer <= 0 || chase.gap >= CHASE.giveUpDistance) {
        chase.state = 'gone';
        chase.nextAt = this.distance + CHASE.repeatEveryMetres;
        this.score += 100;
        this.addFloater(TURKEY.x + 60, this.turkey.y - 20, 'OUTRAN THE FARMER! +100', 'bonus');
        this.showBanner('YOU OUTRAN THE FARMER! +100', 1.8, 'good');
        return EVENT_CHASE_END;
      }
      return EVENT_NONE;
    }
    return EVENT_NONE;
  }

  farmerCatches() {
    const chase = this.chase;
    chase.state = 'gone';
    chase.nextAt = this.distance + CHASE.repeatEveryMetres;
    this.lives -= 1;
    this.turkey.invincibleTimer = 2;
    this.turkey.stumbleTimer = 0;
    this.cameraShake = 0.5;
    this.burst(TURKEY.x + 30, this.turkey.y + 30, 22, '#ffffff', 320);
    this.burst(TURKEY.x + 30, this.turkey.y + 30, 12, '#8a4a22', 240);
    this.showBanner('CAUGHT BY THE FARMER!', 1.6, 'danger');
    if (this.lives <= 0) {
      this.over = true;
      return EVENT_OVER;
    }
    return EVENT_CAUGHT;
  }

  hitHazard(entity) {
    const t = this.turkey;
    if (t.invincibleTimer > 0 || t.dashTimer > 0) return EVENT_NONE;
    if (entity.kind === KIND_PUDDLE) {
      entity.active = false;
      t.stumbleTimer = 0.8;
      this.cameraShake = 0.25;
      this.addFloater(TURKEY.x + 40, t.y - 10, 'SLIP!', 'danger');
      return EVENT_STUMBLE;
    }
    entity.active = false;
    this.lives -= 1;
    t.invincibleTimer = 2;
    this.cameraShake = 0.5;
    this.burst(TURKEY.x + 30, t.y + 30, 20, '#ff5a4e', 300);
    this.burst(TURKEY.x + 30, t.y + 30, 10, '#ffffff', 220);
    if (this.lives <= 0) {
      this.over = true;
      return EVENT_OVER;
    }
    this.showBanner('OUCH! ONE LIFE LOST', 1.2, 'danger');
    return EVENT_CAUGHT;
  }

  collect(entity) {
    entity.active = false;
    if (entity.kind === KIND_CORN) {
      this.corn += 1;
      this.score += CORN_SCORE;
      this.addFloater(entity.x, entity.y - 8, `+${CORN_SCORE}`, 'score');
      this.burst(entity.x + 15, entity.y + 15, 6, '#ffd76a', 140);
      return 'corn';
    }
    if (entity.kind === KIND_FEATHER) {
      this.feathers = Math.min(MAX_FEATHERS, this.feathers + 1);
      this.score += FEATHER_SCORE;
      this.addFloater(entity.x, entity.y - 8, `GOLDEN FEATHER +${FEATHER_SCORE}`, 'bonus');
      this.burst(entity.x + 15, entity.y + 15, 10, '#ffd76a', 200);
      return 'feather';
    }
    this.lives = Math.min(START_LIVES, this.lives + 1);
    this.pies += 1;
    this.score += PIE_SCORE;
    this.addFloater(entity.x, entity.y - 8, `PUMPKIN PIE +${PIE_SCORE}  +1 LIFE`, 'bonus');
    this.burst(entity.x + 15, entity.y + 15, 12, '#ff9d5c', 200);
    return 'pie';
  }

  overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  /** Advance the world one fixed step. `input` is {jump, duck, dash} booleans. */
  step(dt, input) {
    if (this.over || this.escaped) return EVENT_NONE;
    let events = EVENT_NONE;
    this.time += dt;
    this.runTime += dt;
    const t = this.turkey;
    this.speed = this.runSpeed();

    if (input.dash) this.dash();

    // Vertical physics.
    if (!t.grounded) {
      t.vy += TURKEY.gravity * dt;
      t.y += t.vy * dt;
      const floor = GROUND_Y - (t.ducking ? TURKEY.duckHeight : TURKEY.height);
      if (t.y >= floor) {
        t.y = floor;
        t.vy = 0;
        t.grounded = true;
        t.jumps = 0;
        t.squash = 0.22;
        this.burst(TURKEY.x + 30, GROUND_Y, 5, '#d9c9a8', 110);
      }
    }
    // The jump is read after the landing above, so a jump pressed on the
    // frame the turkey lands fires at once instead of being lost.
    if (input.jump) this.jump();
    // Ducking is read after the landing above, so holding Down ducks the
    // turkey on the very frame it lands under a branch.
    t.ducking = input.duck && t.grounded;
    t.squash *= Math.pow(0.0001, dt);
    if (t.dashTimer > 0) t.dashTimer -= dt;
    if (t.invincibleTimer > 0) t.invincibleTimer -= dt;
    if (t.stumbleTimer > 0) t.stumbleTimer -= dt;
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);

    // Distance and score.
    const metres = (this.speed * dt) / 14;
    this.distance += metres;
    this.score += metres;

    // Running dust.
    this.dustTimer -= dt;
    if (t.grounded && this.dustTimer <= 0) {
      this.dustTimer = 0.12;
      this.particles.push({
        x: TURKEY.x + 8, y: GROUND_Y - 4, vx: -90, vy: -40,
        life: 0.5, maxLife: 0.5, size: 5, color: '#d9c9a8',
      });
    }
    if (t.dashTimer > 0) {
      this.particles.push({
        x: TURKEY.x + 10, y: t.y + 30, vx: -260, vy: 0,
        life: 0.35, maxLife: 0.35, size: 6, color: '#ffd76a',
      });
    }

    // Spawning.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      if (this.random() < 0.32) this.spawnPickupLine();
      else this.spawnHazard();
      const difficulty = Math.min(1, this.distance / ESCAPE_DISTANCE);
      this.spawnTimer = range(this.random, 1.0, 1.7) * (1 - difficulty * 0.35);
    }
    this.knifeTimer -= dt;
    if (this.knifeTimer <= 0) {
      // Never drop a knife on top of another hazard: a branch and a knife
      // at the same spot cannot both be dodged.
      const targetX = TURKEY.x + range(this.random, 280, 880);
      const crowded = this.entities.some((entity) => entity.active && Math.abs(entity.x - targetX) < 220);
      if (!crowded) {
        this.entities.push({
          kind: KIND_KNIFE, x: targetX, y: -90,
          width: HAZARDS.knife.w, height: HAZARDS.knife.h, active: true,
          vy: range(this.random, 460, 620), stuck: false, stuckTimer: 0,
        });
      }
      this.knifeTimer = range(this.random, 3.2, 5.2) * (1 - Math.min(0.45, this.distance / ESCAPE_DISTANCE * 0.45));
    }

    events |= this.maybeStartChase();
    events |= this.updateChase(dt);

    // Move entities and resolve collisions.
    const box = this.turkeyBox();
    for (const entity of this.entities) {
      if (!entity.active) continue;
      if (entity.kind === KIND_KNIFE) {
        if (entity.stuck) {
          entity.x -= this.speed * dt;
          entity.stuckTimer -= dt;
          if (entity.stuckTimer <= 0) entity.active = false;
        } else {
          entity.y += entity.vy * dt;
          if (entity.y + entity.height >= GROUND_Y) {
            entity.y = GROUND_Y - entity.height;
            entity.stuck = true;
            entity.stuckTimer = 1.4;
            this.burst(entity.x + 11, GROUND_Y, 4, '#c9c9c9', 120);
          }
        }
        if (entity.x + entity.width < -40) entity.active = false;
      } else {
        entity.x -= this.speed * dt;
        if (entity.x + entity.width < -40) entity.active = false;
      }
      entity.bob = (entity.bob || 0) + dt * 3;
      if (!entity.active) continue;
      if (!this.overlaps(box, entity)) continue;
      if (entity.kind === KIND_CORN || entity.kind === KIND_FEATHER || entity.kind === KIND_PIE) {
        this.collect(entity);
      } else if (entity.kind === KIND_KNIFE) {
        if (this.turkey.invincibleTimer <= 0 && this.turkey.dashTimer <= 0) {
          events |= this.hitHazard(entity);
        }
      } else {
        events |= this.hitHazard(entity);
      }
      if (this.over) break;
    }
    this.entities = this.entities.filter((entity) => entity.active);

    // Particles and floaters.
    for (const particle of this.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.life -= dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    for (const floater of this.floaters) {
      floater.y -= 42 * dt;
      floater.life -= dt;
    }
    this.floaters = this.floaters.filter((floater) => floater.life > 0);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }

    // Escape!
    if (this.distance >= ESCAPE_DISTANCE) {
      this.escaped = true;
      this.score += 500;
      this.chase.state = 'gone';
      this.banner = null;
      this.bannerTimer = 0;
      if (this.score > this.best) {
        this.best = Math.floor(this.score);
        try { window.localStorage.setItem('gobble-dash-best', String(this.best)); } catch (error) {}
      }
      return events | EVENT_ESCAPED;
    }
    if (this.over && this.score > this.best) {
      this.best = Math.floor(this.score);
      try { window.localStorage.setItem('gobble-dash-best', String(this.best)); } catch (error) {}
    }
    if (this.over) {
      this.chase.state = 'gone';
      this.banner = null;
      this.bannerTimer = 0;
    }
    return events;
  }
}
