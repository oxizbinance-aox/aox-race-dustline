// Dust, skid marks, sparks, confetti and floating popups. Skid marks
// persist on the asphalt for a few seconds; everything else is short-lived.

import { createSeededRandom } from './utils.js';

export function createDustSkidParticleSystem() {
  return {
    dust: [],
    skids: [],
    sparks: [],
    confetti: [],
    popups: [],
  };
}

export function spawnDust(system, x, y, count, color) {
  for (let i = 0; i < count; i++) {
    system.dust.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 22,
      vy: (Math.random() - 0.5) * 22 - 8,
      life: 0.7 + Math.random() * 0.5,
      maxLife: 1.2,
      size: 5 + Math.random() * 9,
      color: color || '#d9c49a',
    });
  }
  if (system.dust.length > 320) system.dust.splice(0, system.dust.length - 320);
}

export function spawnSkid(system, x, y, angle) {
  system.skids.push({ x, y, angle, life: 4 });
  if (system.skids.length > 240) system.skids.shift();
}

export function spawnSparks(system, x, y, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    system.sparks.push({
      x, y,
      vx: Math.cos(a) * (60 + Math.random() * 120),
      vy: Math.sin(a) * (60 + Math.random() * 120),
      life: 0.35 + Math.random() * 0.25,
    });
  }
}

export function spawnConfetti(system, x, y, count) {
  const colors = ['#ff7a1a', '#19c2b8', '#f5a623', '#f5efe2', '#7b4fd0'];
  const random = createSeededRandom(20261203);
  for (let i = 0; i < count; i++) {
    system.confetti.push({
      x: x + (random() - 0.5) * 500,
      y: y + (random() - 0.5) * 60,
      vx: (random() - 0.5) * 40,
      vy: 30 + random() * 70,
      size: 4 + random() * 5,
      color: colors[i % colors.length],
      rot: random() * Math.PI,
      vr: (random() - 0.5) * 6,
      life: 2.5 + random(),
    });
  }
}

export function spawnFloatingWorldPopup(system, x, y, text, color) {
  system.popups.push({ x, y, text, color: color || '#ffffff', life: 1.2 });
}

export function updateDustSkidConfettiParticles(system, dt) {
  for (const p of system.dust) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  system.dust = system.dust.filter((p) => p.life > 0);
  for (const s of system.skids) s.life -= dt;
  system.skids = system.skids.filter((s) => s.life > 0);
  for (const s of system.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.92;
    s.vy *= 0.92;
    s.life -= dt;
  }
  system.sparks = system.sparks.filter((s) => s.life > 0);
  for (const c of system.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  system.confetti = system.confetti.filter((c) => c.life > 0);
  for (const p of system.popups) {
    p.y -= 26 * dt;
    p.life -= dt;
  }
  system.popups = system.popups.filter((p) => p.life > 0);
}

export function drawDustSkidConfettiParticles(ctx, system, view) {
  const s = view.scale;
  ctx.save();
  // Skid marks lie flat on the asphalt, under the cars.
  for (const skid of system.skids) {
    ctx.save();
    ctx.translate(view.ox + skid.x * s, view.oy + skid.y * s);
    ctx.rotate(skid.angle);
    ctx.globalAlpha = Math.min(0.55, skid.life * 0.4);
    ctx.fillStyle = '#241f1b';
    ctx.fillRect(-11 * s, -2.5 * s, 22 * s, 5 * s);
    ctx.restore();
  }
  for (const p of system.dust) {
    ctx.globalAlpha = Math.max(0, (p.life / p.maxLife) * 0.5);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(view.ox + p.x * s, view.oy + p.y * s, p.size * s, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const sp of system.sparks) {
    ctx.globalAlpha = Math.min(1, sp.life * 4);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(view.ox + sp.x * s - 1.5 * s, view.oy + sp.y * s - 1.5 * s, 3 * s, 3 * s);
  }
  for (const c of system.confetti) {
    ctx.save();
    ctx.translate(view.ox + c.x * s, view.oy + c.y * s);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.min(1, c.life);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size * s / 2, -c.size * s / 4, c.size * s, c.size * s / 2);
    ctx.restore();
  }
  ctx.restore();
}
