// Circle-versus-track and car-versus-car tests. The track is a ribbon,
// so every collision is a distance-to-centreline check; cars are circles
// for the car-car test, which keeps the bump fair at any angle.

import { TRACK_HALF_WIDTH, WALL_MARGIN, nearestTrackPoint } from './track.js';

// Push a car back inside the walls. Returns 'wall' when a bounce happened
// (the caller sheds speed and throws sparks), else null.
export function collideCarWithCanyonWall(car) {
  const near = nearestTrackPoint(car.x, car.y);
  const limit = TRACK_HALF_WIDTH + WALL_MARGIN;
  if (near.dist <= limit) return null;
  // Normal from the centreline to the car; reflect the heading across it.
  const nx = (car.x - near.px) / near.dist;
  const ny = (car.y - near.py) / near.dist;
  const vx = Math.cos(car.angle) * car.speed;
  const vy = Math.sin(car.angle) * car.speed;
  const dot = vx * nx + vy * ny;
  const rx = vx - 2 * dot * nx;
  const ry = vy - 2 * dot * ny;
  car.angle = Math.atan2(ry, rx);
  car.x = near.px + nx * limit;
  car.y = near.py + ny * limit;
  return 'wall';
}

// Soft car-car bump: separate the pair and trade a little speed. Returns
// true when the two cars touched.
export function resolveCarToCarCollision(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = a.radius + b.radius;
  if (d >= min || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  const push = (min - d) / 2;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  // The slower car loses a little speed; the faster one barely notices.
  if (a.speed > b.speed) b.speed *= 0.94;
  else a.speed *= 0.94;
  return true;
}

// Has the car crossed the boost pad's strip this step? The pad is a short
// rectangle across the track; crossing its centre line triggers it.
export function boostPadPickup(car, pad, prevX, prevY) {
  const dx = Math.cos(pad.angle);
  const dy = Math.sin(pad.angle);
  const before = (prevX - pad.x) * dx + (prevY - pad.y) * dy;
  const after = (car.x - pad.x) * dx + (car.y - pad.y) * dy;
  if (before < 0 && after >= 0) {
    const lateral = Math.abs((car.x - pad.x) * -dy + (car.y - pad.y) * dx);
    return lateral <= TRACK_HALF_WIDTH;
  }
  return false;
}
