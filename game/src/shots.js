// Deterministic screenshot staging: each ?shot= name places the cars,
// the lap, the speed and the timer from the game's own code — nothing is
// drawn by hand. The staged scene is held (demoHeld) so the capture sees
// exactly this frame.

import { GAME, PHYSICS } from './config.js';
import { createSeededRandom } from './utils.js';
import { FINISH, GATES, LAP_LENGTH, gridSlotPosition, nearestTrackPoint, trackPointAtDistance } from './track.js';

export const SHOT_NAMES = ['cover', 'race', 'finish', 'overtake'];

function placeCarOnTrackAtDistance(car, s, lateral, speedKmh, lap) {
  const p = trackPointAtDistance(s);
  const nx = Math.cos(p.angle + Math.PI / 2) * lateral;
  const ny = Math.sin(p.angle + Math.PI / 2) * lateral;
  car.x = p.x + nx;
  car.y = p.y + ny;
  car.angle = p.angle;
  car.speed = speedKmh / PHYSICS.kmhPerPx;
  car.prevS = s % LAP_LENGTH;
  car.sUnwrapped = (lap - 1) * LAP_LENGTH + ((s - FINISH.s + LAP_LENGTH) % LAP_LENGTH);
  car.nextBoundaryU = lap * LAP_LENGTH;
  car.lap = lap;
  car.nextGate = 0;
  car.finished = false;
  car.offTrack = false;
  car.boostSeconds = 0;
}

function stageStartingGridCars(state) {
  state.player.lap = 1;
  state.player.nextGate = 0;
  const starts = [0, 1, 2, 3].map((slot) => gridSlotPosition(slot));
  state.rivals.forEach((rival, i) => {
    rival.x = starts[i].x;
    rival.y = starts[i].y;
    rival.angle = starts[i].angle;
    rival.speed = 0;
    rival.lap = 1;
    const near = nearestTrackPoint(starts[i].x, starts[i].y);
    rival.sUnwrapped = near.s - FINISH.s;
    rival.prevS = near.s;
    rival.nextBoundaryU = LAP_LENGTH;
  });
  const pStart = starts[3];
  state.player.x = pStart.x;
  state.player.y = pStart.y;
  state.player.angle = pStart.angle;
  state.player.speed = 0;
  const near = nearestTrackPoint(pStart.x, pStart.y);
  state.player.sUnwrapped = near.s - FINISH.s;
  state.player.prevS = near.s;
  state.player.nextBoundaryU = LAP_LENGTH;
}

function seedSkidMarksAndDust(state, spots) {
  const random = createSeededRandom(20261203);
  for (const spot of spots) {
    state.particles.skids.push({
      x: spot.x, y: spot.y, angle: spot.angle, life: 4,
    });
  }
  for (let i = 0; i < 14; i++) {
    state.particles.dust.push({
      x: spots[0].x + (random() - 0.5) * 90,
      y: spots[0].y + (random() - 0.5) * 40,
      vx: (random() - 0.5) * 20,
      vy: (random() - 0.5) * 20,
      life: 1.1, maxLife: 1.2,
      size: 6 + random() * 8,
      color: '#d9c49a',
    });
  }
}

// Shot 1 — the cover: title screen over the live track, all four cars on
// the grid under the gantry, best lap on the board.
export function stageCover(state) {
  state.screen = 'title';
  state.demoHeld = true;
  stageStartingGridCars(state);
  state.bestLap = 28.55; // the bot's verified best lap: a real recorded time
  state.raceTime = 0;
  state.flash = null;
  state.countdownLights = null;
}

// Shot 2 — mid-race, lap 2: the player mid-pack in the esses, a rival
// just ahead, the bottom-straight boost pad glowing ahead.
export function stageRace(state) {
  state.screen = 'race';
  state.demoHeld = true;
  state.bestLap = 28.55; // staged: the bot's verified best lap
  const essesS = 2320; // inside the esses, left side, heading for the straight
  placeCarOnTrackAtDistance(state.player, essesS, 10, 168, 2);
  state.player.nextGate = 2;
  state.player.lapStartTime = 34.58; // lap 1 took 34.58 s from the standing start
  state.player.boostSeconds = 1.5; // staged: mid-boost off the bottom-straight pad
  placeCarOnTrackAtDistance(state.rivals[0], essesS + 46, -12, 162, 2); // Vex just ahead
  placeCarOnTrackAtDistance(state.rivals[1], essesS - 70, 14, 158, 2); // Mara closing in
  placeCarOnTrackAtDistance(state.rivals[2], essesS - 190, -8, 152, 2); // Juno further back
  state.raceTime = 56.88;
  state.position = 2;
  state.flash = null;
  state.countdownLights = null;
  const p = trackPointAtDistance(essesS);
  seedSkidMarksAndDust(state, [
    { x: p.x - 30, y: p.y + 10, angle: p.angle },
    { x: p.x - 55, y: p.y + 16, angle: p.angle },
  ]);
}

// Shot 3 — the finish: lap 3, all four gates green, the player crossing
// the checkered gantry in 1st, confetti in the air, the clock stopped.
export function stageFinish(state) {
  state.screen = 'race';
  state.demoHeld = true;
  state.bestLap = 28.55; // staged: the bot's verified best lap
  placeCarOnTrackAtDistance(state.player, FINISH.s + 4, 0, 210, 3);
  state.player.nextGate = 4;
  state.player.finished = true;
  state.player.finishTime = 91.68;
  state.player.lapStartTime = 63.13; // laps 1+2 took 34.58 + 28.55 s
  placeCarOnTrackAtDistance(state.rivals[0], FINISH.s - 130, 12, 198, 3);
  placeCarOnTrackAtDistance(state.rivals[1], FINISH.s - 260, -10, 192, 3);
  placeCarOnTrackAtDistance(state.rivals[2], FINISH.s - 420, 8, 186, 3);
  state.raceTime = 91.68;
  state.position = 1;
  state.flash = { text: 'FINISH!', sub: 'DUSTLINE GRAND PRIX — YOU WIN', color: '#ffffff', until: 99999 };
  state.countdownLights = null;
  for (let i = 0; i < 60; i++) {
    const random = createSeededRandom(20261203 + i);
    state.particles.confetti.push({
      x: FINISH.x + (random() - 0.5) * 420,
      y: FINISH.y - 60 + (random() - 0.5) * 90,
      vx: (random() - 0.5) * 30,
      vy: 20 + random() * 40,
      size: 4 + random() * 5,
      color: ['#ff7a1a', '#19c2b8', '#f5a623', '#f5efe2', '#7b4fd0'][i % 5],
      rot: random() * Math.PI,
      vr: (random() - 0.5) * 5,
      life: 2.5,
    });
  }
}

// Shot 4 — the hairpin overtake: the player dives inside Mara at the
// bottom-right hairpin, handbrake dust and skid marks on the kerbs.
export function stageOvertake(state) {
  state.screen = 'race';
  state.demoHeld = true;
  state.bestLap = 28.55; // staged: the bot's verified best lap
  const hairpinS = 800; // into the hairpin, bottom-right
  placeCarOnTrackAtDistance(state.player, hairpinS, -14, 96, 2);
  state.player.nextGate = 0;
  state.player.lapStartTime = 34.58;
  state.player.handbraking = true;
  placeCarOnTrackAtDistance(state.rivals[1], hairpinS - 30, 16, 92, 2); // Mara outside, just passed
  placeCarOnTrackAtDistance(state.rivals[0], hairpinS + 150, -10, 110, 2); // Vex ahead
  placeCarOnTrackAtDistance(state.rivals[2], hairpinS - 130, 8, 104, 2); // Juno behind
  state.raceTime = 40.12;
  state.position = 2;
  state.flash = { text: 'P2!', sub: 'OVERTAKE — INSIDE MARA AT THE HAIRPIN', color: '#ffffff', until: 99999 };
  state.countdownLights = null;
  const p = trackPointAtDistance(hairpinS);
  seedSkidMarksAndDust(state, [
    { x: p.x - 40, y: p.y - 18, angle: p.angle + 0.5 },
    { x: p.x - 62, y: p.y - 26, angle: p.angle + 0.9 },
    { x: p.x - 84, y: p.y - 20, angle: p.angle + 1.2 },
  ]);
}

export function applyShot(state, shot) {
  if (shot === 'cover') stageCover(state);
  else if (shot === 'race') stageRace(state);
  else if (shot === 'finish') stageFinish(state);
  else if (shot === 'overtake') stageOvertake(state);
  else return false;
  state.shotMode = true;
  return true;
}
