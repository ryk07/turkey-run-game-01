// Every pixel of Gobble Dash is drawn here with plain canvas shapes —
// the turkey, the farmer, the farm and the kitchen, the HUD and the
// title / game-over / escaped screens. No image files, no network.
import { VIEW, GROUND_Y, TURKEY, ESCAPE_DISTANCE, START_LIVES, STAGES } from './config.js';
import { stageAt, stageIndexAt } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';
export const SCREEN_PAUSED = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold', font = 'Trebuchet MS, Verdana, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, outline, align = 'left', weight = '900') {
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = outline;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  drawBackground(world, screen) {
    const ctx = this.ctx;
    const stage = stageAt(world.distance);
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(1, stage.sky);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);

    // Sun and drifting clouds.
    const sunX = 1080 - (world.distance * 2 % 60);
    ctx.fillStyle = '#fff3c4';
    ellipse(ctx, sunX, 90, 52, 52);
    ctx.fillStyle = 'rgba(255,244,200,0.35)';
    ellipse(ctx, sunX, 90, 72, 72);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + 120 - world.distance * 6) % 1400 + 1400) % 1400 - 60;
      const cy = 70 + i * 42;
      ellipse(ctx, cx, cy, 62, 20);
      ellipse(ctx, cx + 40, cy + 6, 44, 16);
    }

    // Parallax hills and the stage's landmark silhouettes.
    const stageIndex = stageIndexAt(world.distance);
    ctx.fillStyle = stageIndex === 2 ? '#5d2f24' : '#7a9b4a';
    for (let i = -1; i < 5; i += 1) {
      const hx = i * 340 - (world.distance * 22 % 340);
      ctx.beginPath();
      ctx.moveTo(hx, GROUND_Y);
      ctx.quadraticCurveTo(hx + 170, GROUND_Y - 150, hx + 340, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    if (stageIndex === 1) {
      // Barn silhouettes in the distance.
      ctx.fillStyle = '#8a3b22';
      for (let i = 0; i < 3; i += 1) {
        const bx = ((i * 520 + 200 - world.distance * 40) % 1500 + 1500) % 1500 - 100;
        ctx.fillRect(bx, GROUND_Y - 150, 150, 150);
        ctx.beginPath();
        ctx.moveTo(bx - 10, GROUND_Y - 150);
        ctx.lineTo(bx + 75, GROUND_Y - 210);
        ctx.lineTo(bx + 160, GROUND_Y - 150);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (stageIndex === 2) {
      // Kitchen window frames glowing in the dusk.
      ctx.fillStyle = '#ffd76a';
      for (let i = 0; i < 3; i += 1) {
        const wx = ((i * 460 + 260 - world.distance * 30) % 1400 + 1400) % 1400 - 60;
        ctx.fillRect(wx, 180, 90, 120);
        ctx.fillStyle = '#4a2320';
        ctx.fillRect(wx + 42, 180, 6, 120);
        ctx.fillRect(wx, 236, 90, 6);
        ctx.fillStyle = '#ffd76a';
      }
    }

    // Falling autumn leaves in the farmyard and barn.
    if (stageIndex < 2) {
      ctx.fillStyle = 'rgba(214,120,40,0.9)';
      for (let i = 0; i < 10; i += 1) {
        const lx = ((i * 173 + 80 - world.distance * 90 - world.time * 40) % 1350 + 1350) % 1350 - 30;
        const ly = (i * 97 + world.time * 55) % 480 + 40;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(Math.sin(world.time * 2 + i) * 0.7);
        ctx.fillRect(-6, -3, 12, 6);
        ctx.restore();
      }
    }

    // Ground.
    const ground = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW.height);
    ground.addColorStop(0, stage.groundTop);
    ground.addColorStop(1, stage.ground);
    ctx.fillStyle = ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
    // Ground tufts rushing past.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i += 1) {
      const gx = ((i * 97 + 40 - world.distance * 140) % 1350 + 1350) % 1350 - 30;
      ctx.beginPath();
      ctx.moveTo(gx, GROUND_Y + 46);
      ctx.lineTo(gx + 6, GROUND_Y + 32);
      ctx.moveTo(gx + 10, GROUND_Y + 46);
      ctx.lineTo(gx + 14, GROUND_Y + 34);
      ctx.stroke();
    }
    if (screen === SCREEN_TITLE) {
      // A calm farmyard fence on the title screen.
      this.drawFence(ctx, 60, GROUND_Y - 66, 1160, 66);
    }
  }

  drawFence(ctx, x, y, w, h) {
    ctx.fillStyle = '#6e4520';
    ctx.fillRect(x, y + 8, w, 10);
    ctx.fillRect(x, y + h - 22, w, 10);
    for (let px = x + 10; px < x + w; px += 90) {
      ctx.fillRect(px, y, 12, h);
    }
  }

  drawTurkey(ctx, world) {
    const t = world.turkey;
    const ducking = t.ducking;
    const height = ducking ? TURKEY.duckHeight : TURKEY.height;
    const cx = TURKEY.x + TURKEY.width / 2;
    const feetY = GROUND_Y;
    const squash = 1 + t.squash;
    const stretch = 1 - t.squash * 0.7;
    const blink = t.invincibleTimer > 0 && Math.floor(world.time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;

    ctx.save();
    ctx.translate(cx, feetY);
    ctx.scale(stretch, squash);
    const runPhase = world.time * 14;
    const airborne = !t.grounded;
    const legSwing = airborne ? 0.5 : Math.sin(runPhase) * 0.55;

    // Tail feather fan.
    const tailColors = ['#c96f2e', '#e8873a', '#8a4a22', '#f6c453', '#c96f2e'];
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.5 - i * 0.35;
      ctx.save();
      ctx.translate(-26, -height + 26);
      ctx.rotate(angle);
      ctx.fillStyle = tailColors[i];
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d2f24';
      ctx.beginPath();
      ctx.ellipse(0, -44, 4, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Legs.
    ctx.strokeStyle = '#e8873a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const legY = airborne ? -8 : 0;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-8 + Math.sin(legSwing) * 12, legY);
    ctx.moveTo(8, -14);
    ctx.lineTo(8 - Math.sin(legSwing) * 12, legY);
    ctx.stroke();

    // Body.
    ctx.fillStyle = '#8a4a22';
    ellipse(ctx, 0, -height / 2 - 4, 34, height / 2 - 2);
    ctx.fillStyle = '#a9713a';
    ellipse(ctx, 6, -height / 2 + 2, 24, height / 2 - 8);
    // Wing.
    ctx.fillStyle = '#6e3a1a';
    ctx.save();
    ctx.translate(-4, -height / 2);
    ctx.rotate(airborne ? -0.7 : Math.sin(runPhase) * 0.15);
    ctx.beginPath();
    ctx.ellipse(-6, 0, 18, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head, beak and wattle.
    const headY = -height - 2;
    ctx.fillStyle = '#8a4a22';
    ellipse(ctx, 22, headY, 15, 14);
    ctx.fillStyle = '#e8873a';
    ctx.beginPath();
    ctx.moveTo(34, headY - 2);
    ctx.lineTo(50, headY + 3);
    ctx.lineTo(34, headY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d43d2a';
    ellipse(ctx, 30, headY + 12, 5, 8);
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, 26, headY - 5, 4.5, 4.5);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 27, headY - 5, 2.2, 2.2);
    // Red head crest.
    ctx.fillStyle = '#d43d2a';
    ellipse(ctx, 20, headY - 13, 6, 4);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawFarmer(ctx, world) {
    const chase = world.chase;
    if (chase.state === 'gone') return;
    const gap = chase.gap;
    const fx = TURKEY.x - gap - 70;
    const runPhase = world.time * 16;
    const legSwing = Math.sin(runPhase) * 0.6;
    ctx.save();
    ctx.translate(fx, GROUND_Y);
    // Legs.
    ctx.strokeStyle = '#3a5a8a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + Math.sin(legSwing) * 16, 0);
    ctx.moveTo(6, -52);
    ctx.lineTo(6 - Math.sin(legSwing) * 16, 0);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = '#d43d2a';
    ctx.fillRect(-20, -108, 40, 44);
    ctx.fillStyle = '#3a5a8a';
    ctx.fillRect(-18, -72, 36, 22);
    ctx.fillRect(-18, -72, 12, 34);
    ctx.fillRect(6, -72, 12, 34);
    // Arms reaching forward, pitchfork in hand.
    ctx.strokeStyle = '#d43d2a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, -96);
    ctx.lineTo(44, -78);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(40, -120);
    ctx.lineTo(56, -52);
    ctx.stroke();
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 6, -120);
      ctx.lineTo(44 + i * 7, -138);
      ctx.stroke();
    }
    // Head with straw hat and angry brows.
    ctx.fillStyle = '#f2c89b';
    ellipse(ctx, 0, -124, 16, 15);
    ctx.fillStyle = '#f6c453';
    ctx.beginPath();
    ctx.ellipse(0, -136, 30, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-13, -152, 26, 16);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 7, -126, 2.4, 2.4);
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, -134);
    ctx.lineTo(12, -131);
    ctx.stroke();
    ctx.fillStyle = '#8a4a22';
    ctx.fillRect(-8, -112, 16, 4);
    // Shout bubble during the warning.
    if (chase.state === 'warn') {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 30, -196, 150, 44, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(44, -152);
      ctx.lineTo(56, -138);
      ctx.lineTo(58, -152);
      ctx.closePath();
      ctx.fill();
      text(ctx, 'HEY! MY DINNER!', 105, -168, 20, '#d43d2a', 'center');
    }
    ctx.restore();
  }

  drawEntity(ctx, world, entity) {
    const bobY = entity.kind === 'corn' || entity.kind === 'feather' || entity.kind === 'pie'
      ? Math.sin(entity.bob || 0) * 5 : 0;
    const x = entity.x;
    const y = entity.y + bobY;
    switch (entity.kind) {
      case 'fence': this.drawFence(ctx, x, y, entity.width, entity.height); break;
      case 'bale': {
        ctx.fillStyle = '#d9a441';
        ellipse(ctx, x + entity.width / 2, y + entity.height / 2, entity.width / 2, entity.height / 2);
        ctx.strokeStyle = '#a9713a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x + entity.width / 2, y + entity.height / 2, entity.width / 2 - 10, entity.height / 2 - 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'pumpkin': {
        ctx.fillStyle = '#e8873a';
        ellipse(ctx, x + 28, y + 28, 26, 24);
        ctx.fillStyle = '#d96f1e';
        ellipse(ctx, x + 18, y + 28, 12, 22);
        ellipse(ctx, x + 38, y + 28, 12, 22);
        ctx.fillStyle = '#5d7a2e';
        ctx.fillRect(x + 24, y - 6, 8, 12);
        break;
      }
      case 'puddle': {
        ctx.fillStyle = '#5a8ab5';
        ellipse(ctx, x + entity.width / 2, y + 9, entity.width / 2, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ellipse(ctx, x + entity.width / 2 - 18, y + 7, 18, 3);
        break;
      }
      case 'branch': {
        ctx.fillStyle = '#5d7a2e';
        ctx.fillRect(x, y, entity.width, 12);
        ctx.beginPath();
        ctx.ellipse(x + entity.width / 2, y + 30, entity.width / 2, 28, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#3a5a1a';
        for (let i = 0; i < 4; i += 1) ellipse(ctx, x + 10 + i * 15, y + 44, 6, 8);
        break;
      }
      case 'knife': {
        ctx.save();
        ctx.translate(x + 11, y + 37);
        ctx.rotate(0.5);
        ctx.fillStyle = '#c9c9c9';
        ctx.beginPath();
        ctx.moveTo(0, -30);
        ctx.lineTo(7, -8);
        ctx.lineTo(4, 22);
        ctx.lineTo(-4, 22);
        ctx.lineTo(-7, -8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#6e4520';
        ctx.fillRect(-5, 22, 10, 14);
        ctx.restore();
        break;
      }
      case 'oven': {
        ctx.fillStyle = '#3a3a3a';
        roundRect(ctx, x, y, entity.width, entity.height, 8);
        ctx.fill();
        ctx.fillStyle = '#1a1a1a';
        roundRect(ctx, x + 10, y + 14, entity.width - 20, 44, 6);
        ctx.fill();
        // Fire glow inside the oven door.
        ctx.fillStyle = '#ff7a2a';
        ellipse(ctx, x + entity.width / 2, y + 36, 34, 14);
        ctx.fillStyle = '#ffd76a';
        ellipse(ctx, x + entity.width / 2, y + 38, 20, 8);
        ctx.fillStyle = '#c9c9c9';
        ctx.fillRect(x + 10, y + 66, entity.width - 20, 6);
        for (let i = 0; i < 3; i += 1) {
          ellipse(ctx, x + 26 + i * 34, y + 82, 6, 6);
        }
        break;
      }
      case 'pot': {
        ctx.fillStyle = '#2e2e2e';
        ellipse(ctx, x + 35, y + 26, 34, 24);
        ctx.fillStyle = '#7ab5d9';
        ellipse(ctx, x + 35, y + 18, 28, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ellipse(ctx, x + 35, y + 4, 8, 14);
        ellipse(ctx, x + 48, y + 2, 6, 10);
        break;
      }
      case 'corn': {
        ctx.fillStyle = '#ffd76a';
        ellipse(ctx, x + 15, y + 17, 11, 15);
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + 15 + i * 5, y + 5);
          ctx.lineTo(x + 15 + i * 5, y + 29);
          ctx.stroke();
        }
        ctx.fillStyle = '#5d7a2e';
        ctx.beginPath();
        ctx.moveTo(x + 15, y + 30);
        ctx.lineTo(x + 6, y + 40);
        ctx.lineTo(x + 15, y + 36);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'feather': {
        ctx.save();
        ctx.translate(x + 15, y + 17);
        ctx.rotate(-0.5);
        ctx.fillStyle = '#ffd76a';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, -4, 4, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'pie': {
        ctx.fillStyle = '#e8873a';
        ctx.beginPath();
        ctx.moveTo(x, y + 30);
        ctx.lineTo(x + 20, y);
        ctx.lineTo(x + 40, y + 30);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f6c453';
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 28);
        ctx.lineTo(x + 20, y + 6);
        ctx.lineTo(x + 36, y + 28);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#d43d2a';
        ellipse(ctx, x + 20, y + 8, 5, 4);
        break;
      }
      default: break;
    }
  }

  drawParticles(ctx, world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, world) {
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      const color = f.tone === 'danger' ? '#ff5a4e' : f.tone === 'bonus' ? '#ffd76a' : '#ffffff';
      outlinedText(ctx, f.text, f.x, f.y, 24, color, 'rgba(43,26,18,0.9)', 'center');
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, world, screen) {
    const stage = stageAt(world.distance);
    // Top bar.
    ctx.fillStyle = 'rgba(43,26,18,0.55)';
    ctx.fillRect(0, 0, VIEW.width, 64);
    text(ctx, `SCORE  ${Math.floor(world.score)}`, 24, 42, 30, '#ffffff');
    text(ctx, `CORN ${world.corn}`, 300, 42, 24, '#ffd76a');
    text(ctx, `FEATHERS ${world.feathers}`, 440, 42, 24, '#ffd76a');
    // Distance progress.
    const barX = 640;
    const barW = 380;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, barX, 22, barW, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
    if (progress > 0) {
      roundRect(ctx, barX, 22, barW * progress, 20, 10);
      ctx.fill();
    }
    // Turkey marker on the progress bar.
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, barX + barW * progress, 32, 12, 9);
    text(ctx, `${Math.floor(world.distance)}m / ${ESCAPE_DISTANCE}m — ${stage.name}`, barX + barW / 2, 62, 16, '#ffe9b0', 'center');
    // Lives as hearts.
    for (let i = 0; i < START_LIVES; i += 1) {
      const hx = 1090 + i * 42;
      const hy = 32;
      ctx.fillStyle = i < world.lives ? '#ff5a4e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 10);
      ctx.bezierCurveTo(hx - 14, hy - 4, hx - 8, hy - 14, hx, hy - 5);
      ctx.bezierCurveTo(hx + 8, hy - 14, hx + 14, hy - 4, hx, hy + 10);
      ctx.fill();
    }
    text(ctx, `BEST ${world.best}`, 1180, 62, 15, '#ffe9b0', 'right');

    // Farmer proximity bar while a chase is on.
    if (world.chase.state === 'warn' || world.chase.state === 'chase') {
      const label = world.chase.state === 'warn' ? 'THE FARMER IS COMING…' : 'FARMER — DASH TO ESCAPE!';
      outlinedText(ctx, label, VIEW.width / 2, 108, 26, '#ff5a4e', 'rgba(43,26,18,0.9)', 'center');
      const gapRatio = Math.max(0, Math.min(1, world.chase.gap / 320));
      ctx.fillStyle = 'rgba(43,26,18,0.6)';
      roundRect(ctx, VIEW.width / 2 - 190, 120, 380, 14, 7);
      ctx.fill();
      ctx.fillStyle = gapRatio > 0.5 ? '#7ac74f' : gapRatio > 0.25 ? '#ffd76a' : '#ff5a4e';
      roundRect(ctx, VIEW.width / 2 - 190, 120, 380 * gapRatio, 14, 7);
      ctx.fill();
    }

    // Event banner.
    if (world.banner && world.bannerTimer > 0) {
      const alpha = Math.min(1, world.bannerTimer * 2);
      ctx.globalAlpha = alpha;
      const color = world.banner.tone === 'danger' ? '#ff5a4e' : world.banner.tone === 'good' ? '#7ac74f' : '#ffd76a';
      outlinedText(ctx, world.banner.text, VIEW.width / 2, 190, 40, color, 'rgba(43,26,18,0.95)', 'center');
      ctx.globalAlpha = 1;
    }
  }

  drawTitle(ctx, world) {
    ctx.fillStyle = 'rgba(43,26,18,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    outlinedText(ctx, 'GOBBLE DASH', VIEW.width / 2, 150, 92, '#ffd76a', '#7a3b10', 'center');
    outlinedText(ctx, 'THE GREAT TURKEY ESCAPE', VIEW.width / 2, 205, 34, '#ffffff', 'rgba(43,26,18,0.9)', 'center');
    text(ctx, 'Thanksgiving is coming — and YOU are the dinner.', VIEW.width / 2, 250, 24, '#ffe9b0', 'center');
    text(ctx, 'Outrun the farmer, dodge the oven and the carving knives,', VIEW.width / 2, 282, 24, '#ffe9b0', 'center');
    text(ctx, 'grab the corn and reach the forest gate 1500m away.', VIEW.width / 2, 312, 24, '#ffe9b0', 'center');
    // Controls card.
    ctx.fillStyle = 'rgba(43,26,18,0.65)';
    roundRect(ctx, VIEW.width / 2 - 330, 350, 660, 150, 14);
    ctx.fill();
    text(ctx, 'SPACE / CLICK — jump (twice for a double jump)', VIEW.width / 2, 392, 22, '#ffffff', 'center');
    text(ctx, 'DOWN — duck under branches    SHIFT — feather dash', VIEW.width / 2, 428, 22, '#ffffff', 'center');
    text(ctx, 'P — pause    M — mute    R — restart', VIEW.width / 2, 464, 22, '#ffffff', 'center');
    if (world.best > 0) {
      outlinedText(ctx, `BEST SCORE: ${world.best}`, VIEW.width / 2, 545, 30, '#ffd76a', 'rgba(43,26,18,0.9)', 'center');
    }
    const pulse = 0.65 + Math.sin(world.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    outlinedText(ctx, 'PRESS SPACE OR CLICK TO RUN', VIEW.width / 2, 620, 30, '#ffffff', 'rgba(43,26,18,0.9)', 'center');
    ctx.globalAlpha = 1;
  }

  drawEnd(ctx, world, escaped) {
    ctx.fillStyle = escaped ? 'rgba(46,90,40,0.55)' : 'rgba(90,20,10,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (escaped) {
      outlinedText(ctx, 'YOU ESCAPED!', VIEW.width / 2, 190, 88, '#7ac74f', '#1e3a14', 'center');
      text(ctx, 'The turkey reached the forest gate — no Thanksgiving dinner today!', VIEW.width / 2, 245, 26, '#ffffff', 'center');
    } else {
      outlinedText(ctx, 'CAUGHT!', VIEW.width / 2, 190, 88, '#ff5a4e', '#4a0e08', 'center');
      text(ctx, 'The farmer got his dinner after all…', VIEW.width / 2, 245, 26, '#ffffff', 'center');
    }
    text(ctx, `SCORE  ${Math.floor(world.score)}`, VIEW.width / 2, 320, 40, '#ffd76a', 'center');
    text(ctx, `DISTANCE  ${Math.floor(world.distance)}m  •  CORN ${world.corn}  •  BEST ${world.best}`, VIEW.width / 2, 368, 24, '#ffffff', 'center');
    if (Math.floor(world.score) >= world.best && world.best > 0) {
      outlinedText(ctx, 'NEW BEST SCORE!', VIEW.width / 2, 420, 30, '#ffd76a', 'rgba(43,26,18,0.9)', 'center');
    }
    const pulse = 0.65 + Math.sin(world.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    outlinedText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW.width / 2, 520, 30, '#ffffff', 'rgba(43,26,18,0.9)', 'center');
    ctx.globalAlpha = 1;
  }

  drawPaused(ctx, world) {
    ctx.fillStyle = 'rgba(43,26,18,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    outlinedText(ctx, 'PAUSED', VIEW.width / 2, 330, 72, '#ffffff', 'rgba(43,26,18,0.9)', 'center');
    text(ctx, 'Press P or click to keep running', VIEW.width / 2, 390, 26, '#ffe9b0', 'center');
  }

  draw(world, screen) {
    const ctx = this.ctx;
    ctx.save();
    if (world.cameraShake > 0) {
      const magnitude = world.cameraShake * 14;
      ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
    }
    this.drawBackground(world, screen);
    if (screen === SCREEN_TITLE) {
      this.drawTurkey(ctx, world);
      this.drawHud(ctx, world, screen);
      this.drawTitle(ctx, world);
      ctx.restore();
      return;
    }
    for (const entity of world.entities) this.drawEntity(ctx, world, entity);
    this.drawFarmer(ctx, world);
    this.drawTurkey(ctx, world);
    this.drawParticles(ctx, world);
    this.drawFloaters(ctx, world);
    this.drawHud(ctx, world, screen);
    if (screen === SCREEN_OVER) this.drawEnd(ctx, world, false);
    if (screen === SCREEN_ESCAPED) this.drawEnd(ctx, world, true);
    if (screen === SCREEN_PAUSED) this.drawPaused(ctx, world);
    ctx.restore();
  }
}
