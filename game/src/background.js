// The desert itself: sun-bleached sand, layered red-rock canyon walls,
// a dry riverbed under the bridge, tyre-mark decals, rocks, cacti and
// slow-drifting tumbleweed. Everything is drawn from code — no assets,
// no network — and the scenery is seeded, so the same desert appears
// in every session and every screenshot.

import { PALETTE } from './config.js';
import { createSeededRandom } from './utils.js';
import { BRIDGE, KERB_SPOTS, TRACK_HALF_WIDTH, WAYPOINTS } from './track.js';

function buildScenery(seed) {
  const random = createSeededRandom(seed);
  const rocks = [];
  const cacti = [];
  const tyreMarks = [];
  for (let i = 0; i < 46; i++) {
    rocks.push({
      x: 30 + random() * 1220,
      y: 30 + random() * 660,
      r: 3 + random() * 9,
      shade: random(),
    });
  }
  for (let i = 0; i < 18; i++) {
    cacti.push({
      x: 40 + random() * 1200,
      y: 40 + random() * 640,
      h: 16 + random() * 18,
    });
  }
  for (let i = 0; i < 26; i++) {
    tyreMarks.push({
      x: 80 + random() * 1120,
      y: 80 + random() * 560,
      angle: random() * Math.PI,
      len: 26 + random() * 40,
    });
  }
  const tumbleweed = [];
  for (let i = 0; i < 5; i++) {
    tumbleweed.push({ x: 100 + random() * 1080, y: 120 + random() * 480, vx: 12 + random() * 18, r: 7 + random() * 4 });
  }
  return { rocks, cacti, tyreMarks, tumbleweed };
}

export const SCENERY = buildScenery(20261203);

export function updateBackground(dt) {
  for (const t of SCENERY.tumbleweed) {
    t.x += t.vx * dt;
    if (t.x > 1300) t.x = -20;
  }
}

function traceCentreline(ctx, view) {
  ctx.beginPath();
  WAYPOINTS.forEach(([x, y], i) => {
    const sx = view.ox + x * view.scale;
    const sy = view.oy + y * view.scale;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
}

export function drawBackground(ctx, view, time) {
  const s = view.scale;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  // Sand base, full bleed.
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(0, 0, W, H);

  // Canyon walls: layered rock bands hugging the outside of the frame.
  const bands = [PALETTE.rockDeep, PALETTE.rockDark, PALETTE.rockMid, PALETTE.rockLight];
  bands.forEach((color, i) => {
    ctx.fillStyle = color;
    const m = 14 + i * 12;
    ctx.fillRect(0, i * 10, W, 10);
    ctx.fillRect(0, H - (i + 1) * 10, W, 10);
    ctx.fillRect(i * 10, 0, 10, H);
    ctx.fillRect(W - (i + 1) * 10, 0, 10, H);
    void m;
  });
  // Rocky texture: darker speckles along the top and bottom walls.
  ctx.fillStyle = 'rgba(122,47,16,0.35)';
  for (let x = 0; x < W; x += 37) {
    ctx.fillRect(x, 4, 18, 5);
    ctx.fillRect(x + 12, H - 9, 18, 5);
  }

  // Dry riverbed under the bridge: pale cracked earth, north-south.
  ctx.fillStyle = PALETTE.riverbed;
  ctx.fillRect(view.ox + BRIDGE.riverX0 * s, view.oy + 130 * s, (BRIDGE.riverX1 - BRIDGE.riverX0) * s, 190 * s);
  ctx.strokeStyle = PALETTE.riverCrack;
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const x0 = view.ox + (BRIDGE.riverX0 + 8 + i * 17) * s;
    ctx.moveTo(x0, view.oy + 140 * s);
    ctx.lineTo(x0 + 14 * s, view.oy + 210 * s);
    ctx.lineTo(x0 - 8 * s, view.oy + 300 * s);
  }
  ctx.stroke();

  // Tyre-mark decals and rocks scattered on the sand.
  ctx.strokeStyle = 'rgba(120,90,50,0.25)';
  ctx.lineWidth = 3 * s;
  for (const mark of SCENERY.tyreMarks) {
    ctx.beginPath();
    ctx.moveTo(view.ox + mark.x * s - Math.cos(mark.angle) * mark.len * s / 2, view.oy + mark.y * s - Math.sin(mark.angle) * mark.len * s / 2);
    ctx.lineTo(view.ox + mark.x * s + Math.cos(mark.angle) * mark.len * s / 2, view.oy + mark.y * s + Math.sin(mark.angle) * mark.len * s / 2);
    ctx.stroke();
  }
  for (const rock of SCENERY.rocks) {
    ctx.fillStyle = rock.shade > 0.5 ? '#b98d5f' : '#a87c50';
    ctx.beginPath();
    ctx.arc(view.ox + rock.x * s, view.oy + rock.y * s, rock.r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cacti: green columns with two arms.
  for (const cactus of SCENERY.cacti) {
    const x = view.ox + cactus.x * s;
    const y = view.oy + cactus.y * s;
    const h = cactus.h * s;
    ctx.strokeStyle = '#4d7a3a';
    ctx.lineWidth = 5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - h);
    ctx.moveTo(x, y - h * 0.55);
    ctx.lineTo(x - 7 * s, y - h * 0.55);
    ctx.lineTo(x - 7 * s, y - h * 0.75);
    ctx.moveTo(x, y - h * 0.45);
    ctx.lineTo(x + 7 * s, y - h * 0.45);
    ctx.lineTo(x + 7 * s, y - h * 0.68);
    ctx.stroke();
  }
  // Tumbleweed drifting across the sand.
  ctx.strokeStyle = '#8a6a3f';
  ctx.lineWidth = 1.5 * s;
  for (const t of SCENERY.tumbleweed) {
    const x = view.ox + t.x * s;
    const y = view.oy + t.y * s;
    ctx.beginPath();
    ctx.arc(x, y, t.r * s, 0, Math.PI * 2);
    ctx.moveTo(x - t.r * s, y);
    ctx.lineTo(x + t.r * s, y);
    ctx.moveTo(x, y - t.r * s);
    ctx.lineTo(x, y + t.r * s);
    ctx.stroke();
  }
  void time;
}

// Kerbs: red/white blocks on corner entries and exits.
export function drawKerbBlocks(ctx, view) {
  const s = view.scale;
  for (const spot of KERB_SPOTS) {
    const a = WAYPOINTS[spot.waypoint];
    const b = WAYPOINTS[(spot.waypoint + 1) % WAYPOINTS.length];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = Math.cos(angle + Math.PI / 2) * spot.side;
    const ny = Math.sin(angle + Math.PI / 2) * spot.side;
    for (let i = -1; i <= 1; i++) {
      const cx = a[0] + Math.cos(angle) * i * 16 + nx * (TRACK_HALF_WIDTH + 4);
      const cy = a[1] + Math.sin(angle) * i * 16 + ny * (TRACK_HALF_WIDTH + 4);
      ctx.save();
      ctx.translate(view.ox + cx * s, view.oy + cy * s);
      ctx.rotate(angle);
      ctx.fillStyle = i % 2 === 0 ? '#d23b2e' : '#f5efe2';
      ctx.fillRect(-8 * s, -5 * s, 16 * s, 10 * s);
      ctx.restore();
    }
  }
}
