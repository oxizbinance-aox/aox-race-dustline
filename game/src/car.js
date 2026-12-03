// The player car: arcade physics on fixed 1/60 s steps. Speed is a
// scalar along the heading; steering grip falls as speed rises; sand caps
// the speed and throws dust; the handbrake trades grip for rotation.
// Lap and gate progress live here too, because only the player can void
// a lap — the finish line means something only if cutting a corner costs.

import { GAME, PHYSICS } from './config.js';
import { clamp, wrapAngle } from './utils.js';
import {
  FINISH, GATES, LAP_LENGTH, TRACK_HALF_WIDTH,
  isOnAsphalt, nearestTrackPoint, trackPointAtDistance,
} from './track.js';
import { boostPadPickup, collideCarWithCanyonWall } from './collision.js';
import { BOOST_PADS } from './track.js';

export function createPlayerCar(start) {
  const near = nearestTrackPoint(start.x, start.y);
  return {
    kind: 'player',
    number: 7,
    x: start.x, y: start.y, angle: start.angle,
    speed: 0,
    radius: 15,
    lap: 1,
    nextGate: 0,
    sUnwrapped: near.s - FINISH.s, // behind the line: negative
    nextBoundaryU: LAP_LENGTH, // finish-line crossing judged once per lap
    prevS: near.s,
    offTrackSeconds: 0,
    boostSeconds: 0,
    lastGateS: FINISH.s,
    lapStartTime: 0,
    lapTimes: [],
    finished: false,
    finishTime: 0,
    offTrack: false,
    handbraking: false,
  };
}

// Advance the continuous lap distance from the wrapped centreline distance.
function advanceCarLapDistance(car, s) {
  let delta = s - car.prevS;
  if (delta > LAP_LENGTH / 2) delta -= LAP_LENGTH;
  if (delta < -LAP_LENGTH / 2) delta += LAP_LENGTH;
  car.sUnwrapped += delta;
  car.prevS = s;
}

// The finish-line judge: a lap counts only when every gate was passed in
// order. Crossing the line early voids the lap and flashes the reason.
// The car must cross ON the asphalt; the line is judged once per lap.
export function photoFinishJudge(car, raceTime, events, nearDist) {
  if (car.sUnwrapped < car.nextBoundaryU) return;
  if (nearDist > TRACK_HALF_WIDTH + 20) return; // off-track: not on the line yet
  car.nextBoundaryU += LAP_LENGTH;
  if (car.nextGate >= GAME.gates) {
    car.lapTimes.push(raceTime - car.lapStartTime);
    car.lapStartTime = raceTime;
    car.lap += 1;
    car.nextGate = 0;
    events.push({ type: 'lap', lap: car.lap });
    if (car.lap > GAME.laps) {
      car.finished = true;
      car.finishTime = raceTime;
      events.push({ type: 'finish', time: raceTime });
    }
  } else {
    const missed = car.nextGate + 1;
    car.nextGate = 0;
    events.push({ type: 'void', missedGate: missed });
  }
}

export function updatePlayerCarPhysics(car, input, dt, raceTime, events) {
  const prevX = car.x;
  const prevY = car.y;
  const near = nearestTrackPoint(car.x, car.y);
  car.offTrack = near.dist > TRACK_HALF_WIDTH;

  const boosting = car.boostSeconds > 0;
  if (boosting) car.boostSeconds -= dt;
  const top = boosting ? PHYSICS.boostTopSpeed : PHYSICS.topSpeed;
  const cappedTop = car.offTrack ? Math.min(top, PHYSICS.sandCap) : top;

  // Throttle / brake / reverse.
  if (input.up) car.speed += PHYSICS.accel * dt;
  else if (input.down) {
    car.speed -= (car.speed > 2 ? PHYSICS.brake : PHYSICS.accel * 0.6) * dt;
  } else {
    car.speed -= car.speed * PHYSICS.drag * dt;
  }
  if (car.offTrack) car.speed -= car.speed * PHYSICS.offTrackDrag * dt;
  car.handbraking = !!input.handbrake && Math.abs(car.speed) > 12;
  if (car.handbraking) car.speed -= car.speed * PHYSICS.handbrakeDrag * dt;
  car.speed = clamp(car.speed, -PHYSICS.reverseMax, cappedTop);

  // Steering: less grip the faster the car goes, none at a standstill.
  const speedFactor = clamp(Math.abs(car.speed) / 24, 0, 1);
  const grip = 1 - PHYSICS.turnHighSpeedFalloff * clamp(Math.abs(car.speed) / PHYSICS.topSpeed, 0, 1);
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  const turnRate = PHYSICS.turnBase * grip * (car.handbraking ? PHYSICS.handbrakeTurn : 1) * speedFactor;
  car.angle += steer * turnRate * dt * (car.speed < 0 ? -1 : 1);

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Walls bounce, boost pads fire, gates and the line are judged.
  if (collideCarWithCanyonWall(car) === 'wall') {
    car.speed *= PHYSICS.wallBounce;
    events.push({ type: 'wall', x: car.x, y: car.y });
  }
  for (const pad of BOOST_PADS) {
    if (car.boostSeconds <= 0 && boostPadPickup(car, pad, prevX, prevY)) {
      car.boostSeconds = PHYSICS.boostSeconds;
      events.push({ type: 'boost', x: pad.x, y: pad.y });
    }
  }
  advanceCarLapDistance(car, near.s);
  // A gate counts only when the car drives THROUGH it on the asphalt.
  // The check is a plane crossing on the car's real position, not a
  // window on the projected lap distance: near the hairpin and the esses
  // the nearest-centreline projection can jump 50 px in one step as the
  // closest segment flips, and a window would be skipped entirely.
  // Cutting the infield still misses the gate: crossing the gate's plane
  // far from its centre fails the lateral test, so the lap voids.
  const g = car.nextGate;
  if (g < GAME.gates) {
    const gate = GATES[g];
    const dx = Math.cos(gate.angle);
    const dy = Math.sin(gate.angle);
    const dPrev = (prevX - gate.x) * dx + (prevY - gate.y) * dy;
    const dNow = (car.x - gate.x) * dx + (car.y - gate.y) * dy;
    if (dPrev < 0 && dNow >= 0) {
      const lat = (car.x - gate.x) * -dy + (car.y - gate.y) * dx;
      if (Math.abs(lat) <= TRACK_HALF_WIDTH + 20) {
        car.nextGate = g + 1;
        events.push({ type: 'gate', gate: g + 1 });
      }
    }
  }
  photoFinishJudge(car, raceTime, events, near.dist);

  // Stuck far off the track with no progress: respawn at the last gate.
  if (car.offTrack && Math.abs(car.speed) < 4) car.offTrackSeconds += dt;
  else car.offTrackSeconds = 0;
  if (car.offTrackSeconds > PHYSICS.respawnSeconds) {
    respawnPlayerAtLastGate(car);
    events.push({ type: 'respawn' });
  }
  return events;
}

export function respawnPlayerAtLastGate(car) {
  const gateIndex = Math.max(0, car.nextGate - 1);
  const gateWrapped = GATES[gateIndex].s;
  const u = (car.lap - 1) * LAP_LENGTH + ((gateWrapped - FINISH.s + LAP_LENGTH) % LAP_LENGTH) + 10;
  const p = trackPointAtDistance((gateWrapped + 10) % LAP_LENGTH);
  car.x = p.x;
  car.y = p.y;
  car.angle = p.angle;
  car.speed = PHYSICS.topSpeed * 0.4;
  car.sUnwrapped = u;
  car.prevS = (gateWrapped + 10) % LAP_LENGTH;
  car.offTrackSeconds = 0;
  car.offTrack = false;
}

export function resetPlayerCarForRace(car, start) {
  car.x = start.x;
  car.y = start.y;
  car.angle = start.angle;
  car.speed = 0;
  car.lap = 1;
  car.nextGate = 0;
  const near = nearestTrackPoint(start.x, start.y);
  car.prevS = near.s;
  car.sUnwrapped = near.s - FINISH.s; // behind the line: negative
  car.nextBoundaryU = LAP_LENGTH;
  car.offTrackSeconds = 0;
  car.boostSeconds = 0;
  car.lapStartTime = 0;
  car.lapTimes = [];
  car.finished = false;
  car.finishTime = 0;
}
