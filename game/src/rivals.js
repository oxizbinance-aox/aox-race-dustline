// The three AI rivals — game-ai method: perceive (5 Hz blackboard) ->
// decide (FSM) -> path (waypoint racing line) -> steer -> animate.
// No A* needed: the closed loop's waypoint graph IS the path. Each rival
// has a personality pace and a lateral offset, so the three cars race
// differently instead of parading in a line.

import { AI, GAME, PHYSICS, RIVALS } from './config.js';
import { angleLerp, clamp, wrapAngle } from './utils.js';
import {
  BOOST_PADS, FINISH, LAP_LENGTH, TARGET_SPEEDS, TRACK_HALF_WIDTH,
  nearestTrackPoint, trackPointAtDistance,
} from './track.js';
import { boostPadPickup, collideCarWithCanyonWall } from './collision.js';

export function createRivalCars(gridStarts) {
  return RIVALS.map((def, i) => {
    const start = gridStarts[i];
    const near = nearestTrackPoint(start.x, start.y);
    return {
      kind: 'rival',
      id: def.id,
      name: def.name,
      number: def.number,
      color: def.color,
      trait: def.trait,
      x: start.x, y: start.y, angle: start.angle,
      speed: 0,
      radius: 15,
      lap: 1,
      nextGate: 0,
      sUnwrapped: near.s - FINISH.s,
      nextBoundaryU: LAP_LENGTH,
      prevS: near.s,
      boostSeconds: 0,
      state: 'RACE',
      stateSeconds: 0,
      lateralOffset: def.offset,
      baseOffset: def.offset,
      pace: AI.pace[def.id],
      // Blackboard, rewritten by the 5 Hz perception sensor.
      blackboard: { target: null, gapAhead: Infinity, gapBehind: Infinity },
      sensorTimer: Math.random() * 0.2,
      stuckTimer: 0,
      lastProgress: 0,
      finished: false,
      finishTime: 0,
      lapTimes: [],
      lapStartTime: 0,
      reactionTimer: AI.reactionDelay,
    };
  });
}

// Perceive: find the nearest car ahead and behind along the track and
// write it to the blackboard. Decisions read the board, never raycast.
export function rivalPerception(rival, cars) {
  const ahead = [];
  const behind = [];
  for (const other of cars) {
    if (other === rival) continue;
    const gap = other.sUnwrapped - rival.sUnwrapped;
    if (gap > 0 && gap < 400) ahead.push({ car: other, gap });
    if (gap < 0 && gap > -400) behind.push({ car: other, gap: -gap });
  }
  ahead.sort((a, b) => a.gap - b.gap);
  behind.sort((a, b) => a.gap - b.gap);
  rival.blackboard.target = ahead.length > 0 ? ahead[0].car : null;
  rival.blackboard.gapAhead = ahead.length > 0 ? ahead[0].gap : Infinity;
  rival.blackboard.gapBehind = behind.length > 0 ? behind[0].gap : Infinity;
}

// Decide: RACE -> CHASE when a car sits just ahead, -> DEFEND when the
// player breathes down the rival's neck on a straight. Thresholds differ
// on entry and exit (hysteresis) so the state never flickers.
export function rivalDecide(rival, dt, isStraight) {
  rival.stateSeconds += dt;
  const board = rival.blackboard;
  const canSwitch = rival.stateSeconds >= AI.minStateSeconds;
  if (rival.state === 'RACE' && canSwitch) {
    if (board.target && board.gapAhead < AI.chaseRange) {
      rival.state = 'CHASE';
      rival.stateSeconds = 0;
    } else if (board.gapBehind < AI.defendRange && isStraight) {
      rival.state = 'DEFEND';
      rival.stateSeconds = 0;
    }
  } else if (rival.state === 'CHASE' && canSwitch) {
    if (!board.target || board.gapAhead > AI.chaseGiveUp) {
      rival.state = 'RACE';
      rival.stateSeconds = 0;
    }
  } else if (rival.state === 'DEFEND' && canSwitch) {
    if (board.gapBehind > AI.defendRange * 1.6 || !isStraight) {
      rival.state = 'RACE';
      rival.stateSeconds = 0;
    }
  }
}

export function updateRivalFsmCar(rival, cars, dt, raceTime, events) {
  if (rival.reactionTimer > 0) {
    rival.reactionTimer -= dt;
    return;
  }
  const prevX = rival.x;
  const prevY = rival.y;
  const near = nearestTrackPoint(rival.x, rival.y);

  // Perception runs at 5 Hz; steering runs every step.
  rival.sensorTimer -= dt;
  if (rival.sensorTimer <= 0) {
    rival.sensorTimer = 1 / AI.sensorHz;
    rivalPerception(rival, cars);
  }
  const isStraight = TARGET_SPEEDS[near.segment] > PHYSICS.topSpeed * 0.92;
  rivalDecide(rival, dt, isStraight);

  // Racing line: aim ahead along the centreline, with the rival's own
  // lateral offset (inside on corners, outside on exits).
  const lookahead = clamp(26 + rival.speed * 0.55, 26, 90);
  const ahead = trackPointAtDistance(near.s + lookahead);
  let offset = rival.baseOffset;
  if (rival.state === 'CHASE' && rival.blackboard.target) {
    // Steer for the target's rear quarter instead of the line.
    const t = rival.blackboard.target;
    const tx = t.x - Math.cos(t.angle) * 26;
    const ty = t.y - Math.sin(t.angle) * 26;
    const desired = Math.atan2(ty - rival.y, tx - rival.x);
    rival.angle = angleLerp(rival.angle, desired, clamp(3.2 * dt, 0, 1));
  } else {
    if (rival.state === 'DEFEND') {
      // Block the inside line of the next corner.
      const nextTurn = Math.sin(ahead.angle - near.angle);
      offset = nextTurn > 0 ? -16 : 16;
    }
    // Wall-avoidance first: hug the centreline when close to the edge.
    if (near.dist > TRACK_HALF_WIDTH - 10) offset = 0;
    const nx = Math.cos(ahead.angle + Math.PI / 2) * offset;
    const ny = Math.sin(ahead.angle + Math.PI / 2) * offset;
    const desired = Math.atan2(ahead.y + ny - rival.y, ahead.x + nx - rival.x);
    rival.angle = angleLerp(rival.angle, desired, clamp(3.0 * dt, 0, 1));
  }

  // Speed: curvature table x personality, +4% while chasing. Rivals hit
  // the same boost pads as the player — the pads sit on the racing line.
  if (rival.boostSeconds > 0) rival.boostSeconds -= dt;
  const top = rival.boostSeconds > 0 ? PHYSICS.boostTopSpeed : PHYSICS.topSpeed;
  const waypointSpeed = Math.min(TARGET_SPEEDS[near.segment] * rival.pace, top);
  const targetSpeed = rival.state === 'CHASE' ? waypointSpeed * AI.chaseBoost : waypointSpeed;
  const accel = rival.speed < targetSpeed ? PHYSICS.accel * 0.9 : PHYSICS.brake * 1.4;
  rival.speed += clamp(targetSpeed - rival.speed, -accel * dt, accel * dt);
  rival.speed = clamp(rival.speed, 0, top);

  rival.x += Math.cos(rival.angle) * rival.speed * dt;
  rival.y += Math.sin(rival.angle) * rival.speed * dt;
  if (collideCarWithCanyonWall(rival) === 'wall') rival.speed *= PHYSICS.wallBounce;
  if (rival.boostSeconds <= 0) {
    for (const pad of BOOST_PADS) {
      if (boostPadPickup(rival, pad, prevX, prevY)) {
        rival.boostSeconds = PHYSICS.boostSeconds;
        break;
      }
    }
  }

  // Lap progress, same unwrapped bookkeeping as the player. Rivals stay
  // on the line, so their gates always clear in order.
  let delta = near.s - rival.prevS;
  if (delta > LAP_LENGTH / 2) delta -= LAP_LENGTH;
  if (delta < -LAP_LENGTH / 2) delta += LAP_LENGTH;
  rival.sUnwrapped += delta;
  rival.prevS = near.s;
  if (rival.sUnwrapped >= rival.nextBoundaryU && !rival.finished) {
    rival.nextBoundaryU += LAP_LENGTH;
    rival.lap += 1;
    rival.nextGate = 0;
    if (rival.lap > GAME.laps) {
      rival.finished = true;
      rival.finishTime = raceTime;
      events.push({ type: 'rivalFinish', name: rival.name });
    }
  }

  // Stuck guard: less than 10 px of progress in 2 s means the rival is
  // beached — respawn it at the next waypoint at 60% speed.
  const progress = rival.sUnwrapped - rival.lastProgress;
  if (progress < AI.stuckProgress) {
    rival.stuckTimer += dt;
    if (rival.stuckTimer > AI.stuckSeconds) {
      const p = trackPointAtDistance(near.s + 40);
      rival.x = p.x;
      rival.y = p.y;
      rival.angle = p.angle;
      rival.speed = PHYSICS.topSpeed * AI.respawnSpeed;
      rival.stuckTimer = 0;
      rival.lastProgress = rival.sUnwrapped;
    }
  } else {
    rival.stuckTimer = 0;
    rival.lastProgress = rival.sUnwrapped;
  }
}

export function resetRivalCarsForRace(rivals, gridStarts) {
  rivals.forEach((rival, i) => {
    const start = gridStarts[i];
    const near = nearestTrackPoint(start.x, start.y);
    rival.x = start.x;
    rival.y = start.y;
    rival.angle = start.angle;
    rival.speed = 0;
    rival.lap = 1;
    rival.nextGate = 0;
    rival.sUnwrapped = near.s - FINISH.s;
    rival.nextBoundaryU = LAP_LENGTH;
    rival.prevS = near.s;
    rival.boostSeconds = 0;
    rival.state = 'RACE';
    rival.stateSeconds = 0;
    rival.finished = false;
    rival.finishTime = 0;
    rival.lapTimes = [];
    rival.lapStartTime = 0;
    rival.reactionTimer = AI.reactionDelay;
    rival.stuckTimer = 0;
    rival.lastProgress = rival.sUnwrapped;
  });
}

// Position changes between two standings snapshots: the overtake flash
// ("P3 up to P2") the HUD shows when the player passes a rival.
export function aiRivalOvertake(prevOrder, nextOrder) {
  const changes = [];
  for (const car of nextOrder) {
    const before = prevOrder.indexOf(car);
    const after = nextOrder.indexOf(car);
    if (before !== -1 && before !== after) {
      changes.push({ car, from: before + 1, to: after + 1 });
    }
  }
  return changes;
}
