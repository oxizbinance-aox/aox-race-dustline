// ============================================================================
// DUSTLINE GRAND PRIX — a desert-canyon rally on a cliffside circuit.
// One rule, learned in ten seconds: stay on the asphalt, hit every
// checkpoint, cross the line first. Cut a corner and the lap does not count.
//
// THE GAME: 3 laps around "The Hook" — a long start/finish straight, a
// tight bottom-right hairpin, a kinked climb, a top straight over a canyon
// bridge, a sweeping 180-degree bowl, and fast S-curves down the left —
// against 3 AI rivals (Vex, Mara, Juno), each with its own racing line,
// pace and personality. Standing start, live position, race timer, current
// and best lap times, and a results table with standings when you finish.
//
// WHY THE FINISH LINE MEANS SOMETHING: four numbered checkpoint gates
// guard the lap. Crossing the checkered gantry counts a lap ONLY if all
// four gates were passed in order; skip one by cutting the infield and the
// HUD flashes LAP VOID — MISSED GATE n in red. The gates, the gate dots,
// the void flash and the photo-finish judge make the rule visible.
//
// SYSTEMS (12): 1. checkpoint gates with ordered validation
// (createCheckpointGates, photoFinishJudge) — 2. boost pads on both
// straights, +25% for 2.5 s (boostPadPickup, drawGlowingBoostPad) —
// 3. AI rivals on an FSM (RACE / CHASE / DEFEND) with a 5 Hz perception
// blackboard, curvature target speeds, a stuck guard and personalities
// (rivalPerception, rivalDecide, aiRivalOvertake, updateRivalFsmCar) —
// 4. off-track sand that caps speed and throws dust — 5. handbrake skids
// with skid marks — 6. wall bounces with sparks
// (collideCarWithCanyonWall, resolveCarToCarCollision) — 7. a live minimap
// with gate dots and a TRACK MAP label (minimapRenderer) — 8. a live
// standings strip and a NEXT GATE readout (drawStandingsStrip,
// drawLapTimerPill) — 9. a persistent best lap — 10. synthesised WebAudio
// engine/skid/chime/fanfare (createSynthEngineAudio, playSynthBlip) —
// 11. a photo-finish judge with confetti (photoFinishJudge) — 12. instant
// restart (R) and pause (P). No rubber-band catch-up: a clean lap wins by
// seconds, a sloppy lap loses by seconds.
//
// TRACK — THE HOOK: a 2,581 px lap of 28 waypoints — bottom straight,
// hairpin, kinked climb, canyon bridge over a dry riverbed, a 180-degree
// bowl, and esses. Four gates guard the lap (hairpin exit, bridge, esses,
// bottom straight); two boost pads sit on the straights. The headless
// bot's verified laps are 34.55 / 28.55 / 28.55 s, best lap 28.55 s.
//
// NUMBERS: top speed 235 km/h (112 px/s), boost 294 km/h (140 px/s),
// sand cap 109 km/h (52 px/s), 0-200 km/h in ~4 s, 3 laps, 4 gates,
// 3 rivals, 6 kerb spots, 70 rocks, 28 cacti, 40 tyre marks, 8 tumbleweed.
//
// CONTROLS: Up/W accelerate, Down/S brake, Left/Right or A/D steer, Space
// handbrake, R restart, P pause, M mute. Mouse clicks the title and
// results buttons. Keyboard + mouse, desktop browser, static files only —
// no network, no assets, no fonts, everything drawn in code.
// ============================================================================

import { GAME, PHYSICS } from './config.js';
import { clamp, formatTime, wrapAngle } from './utils.js';
import { bindKeyboardMouseInput, clearTransientInputEdges, consumeClick, consumePress, createKeyboardMouseInput } from './input.js';
import { createSynthEngineAudio, playBoostSweep, playFinishFanfare, playGateChime, playLapArpeggio, playVoidBuzz, setEngineSound, setMuted, unlockAudio } from './audio.js';
import { loadBestLap, saveBestLap } from './storage.js';
import { FINISH, LAP_LENGTH, TARGET_SPEEDS, gridSlotPosition, nearestTrackPoint, trackPointAtDistance } from './track.js';
import { createPlayerCar, resetPlayerCarForRace, updatePlayerCarPhysics } from './car.js';
import { aiRivalOvertake, createRivalCars, resetRivalCarsForRace, updateRivalFsmCar } from './rivals.js';
import { resolveCarToCarCollision } from './collision.js';
import { createDustSkidParticleSystem, drawDustSkidConfettiParticles, spawnConfetti, spawnDust, spawnFloatingWorldPopup, spawnSkid, spawnSparks, updateDustSkidConfettiParticles } from './particles.js';
import { drawDesertCanyonBackground, updateCanyonScenery } from './background.js';
import { drawHUD } from './hud.js';
import { drawCountdown, drawPause, drawResults, drawTitleScreen } from './screens.js';
import { computeShotFramingView, drawDesertCircuitWorld } from './render.js';
import { applyShot } from './shots.js';

const STEP = 1 / 60;
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const botMode = params.get('bot') === '1';
const timeScale = Math.max(0.25, Math.min(16, Number(params.get('speed') || 1)));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const shotMode = !!shotName;
canvas.width = GAME.width;
canvas.height = shotMode ? GAME.shotHeight : GAME.height;
// The stylesheet's aspect ratio is the play ratio; in shot mode the canvas
// is 1280x480, and without this the browser letterboxes it to 853 wide
// with dark bars on both sides.
canvas.style.aspectRatio = shotMode ? '1280 / 480' : '1280 / 720';

const input = createKeyboardMouseInput();
bindKeyboardMouseInput(input, canvas);
const audio = createSynthEngineAudio();

function computeGridStartSlots() {
  return [0, 1, 2, 3].map((slot) => gridSlotPosition(slot));
}

const starts = computeGridStartSlots();
const state = {
  screen: 'title',
  time: 0,
  renderTime: 0,
  raceTime: 0,
  player: createPlayerCar(starts[3]),
  rivals: createRivalCars(starts.slice(0, 3)),
  particles: createDustSkidParticleSystem(),
  flash: null,
  position: 4,
  prevOrder: [],
  countdownStep: 0,
  countdownTimer: 0,
  countdownLights: null,
  bestLap: loadBestLap(),
  standings: [],
  playerPositionText: '4th',
  paused: false,
  demoHeld: false,
  shotMode,
  resultsTimer: 0,
  resultsShown: false,
};

function setFlash(text, sub, color, seconds) {
  state.flash = { text, sub: sub || null, color: color || '#ffffff', until: state.time + (seconds || 1.6) };
}

function orderCarsByRaceProgress() {
  const cars = [state.player, ...state.rivals];
  return cars.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.sUnwrapped - a.sUnwrapped;
  });
}

function computeLiveRacePositions() {
  const order = orderCarsByRaceProgress();
  const changes = aiRivalOvertake(state.prevOrder, order);
  state.prevOrder = order;
  state.position = order.indexOf(state.player) + 1;
  if (state.screen === 'race' && !state.demoHeld) {
    for (const change of changes) {
      if (change.car === state.player) {
        const up = change.to < change.from;
        setFlash(`P${change.to}!`, up ? `OVERTAKE — UP TO P${change.to}` : `DROPPED TO P${change.to}`, up ? '#2fbf5a' : '#c81e1e', 1.4);
      }
    }
  }
}

function buildResultsStandings() {
  const order = orderCarsByRaceProgress();
  state.standings = order.map((car) => ({
    kind: car.kind,
    name: car.kind === 'player' ? 'YOU' : car.name,
    number: car.number,
    timeText: car.finished ? formatTime(car.finishTime) : `LAP ${Math.min(car.lap, GAME.laps)}/${GAME.laps}`,
  }));
  const pos = order.indexOf(state.player) + 1;
  state.playerPositionText = pos === 1 ? '1st' : pos === 2 ? '2nd' : pos === 3 ? '3rd' : `${pos}th`;
}

function handleRaceEvent(event) {
  const player = state.player;
  if (event.type === 'gate') {
    playGateChime(audio);
    spawnFloatingWorldPopup(state.particles, player.x, player.y - 30, `GATE ${event.gate}`, '#2fbf5a');
  } else if (event.type === 'lap') {
    const lapTime = player.lapTimes[player.lapTimes.length - 1];
    if (lapTime && (!state.bestLap || lapTime < state.bestLap)) {
      state.bestLap = lapTime;
      saveBestLap(lapTime);
    }
    playLapArpeggio(audio);
    if (player.lap <= GAME.laps) {
      setFlash(player.lap === GAME.laps ? 'FINAL LAP' : `LAP ${player.lap}`, null, '#ffffff', 1.6);
    }
  } else if (event.type === 'void') {
    playVoidBuzz(audio);
    setFlash('LAP VOID', `MISSED GATE ${event.missedGate} — LAP DOES NOT COUNT`, '#ff5a4e', 2.2);
  } else if (event.type === 'finish') {
    playFinishFanfare(audio);
    setFlash('FINISH!', 'DUSTLINE GRAND PRIX — RACE COMPLETE', '#ffffff', 2.5);
    spawnConfetti(state.particles, FINISH.x, FINISH.y, 90);
  } else if (event.type === 'boost') {
    playBoostSweep(audio);
    setFlash('BOOST!', null, '#5ff2e6', 0.9);
  } else if (event.type === 'wall') {
    spawnSparks(state.particles, event.x, event.y, 8);
  } else if (event.type === 'respawn') {
    setFlash('BACK ON TRACK', 'RESPAWNED AT THE LAST GATE', '#f5a623', 1.4);
  }
}

function startRace() {
  const freshStarts = computeGridStartSlots();
  resetPlayerCarForRace(state.player, freshStarts[3]);
  resetRivalCarsForRace(state.rivals, freshStarts.slice(0, 3));
  state.particles = createDustSkidParticleSystem();
  state.raceTime = 0;
  state.flash = null;
  state.countdownStep = 0;
  state.countdownTimer = 0;
  state.countdownLights = [false, false, false];
  state.screen = 'countdown';
  state.paused = false;
  state.resultsShown = false;
  state.resultsTimer = 0;
  state.prevOrder = [state.player, ...state.rivals];
  computeLiveRacePositions();
  unlockAudio(audio);
}

// The autopilot: a waypoint follower that brakes for corners. Used by the
// headless playtest (?bot=1) to prove a full 3-lap race completes.
function botWaypointAutopilotInput() {
  const car = state.player;
  const near = nearestTrackPoint(car.x, car.y);
  const ahead = trackPointAtDistance(near.s + 60);
  const desired = Math.atan2(ahead.y - car.y, ahead.x - car.x);
  const diff = wrapAngle(desired - car.angle);
  const aheadSpeed = TARGET_SPEEDS[ahead.segment];
  return {
    up: car.speed < aheadSpeed + 4,
    down: car.speed > aheadSpeed + 18,
    left: diff < -0.06,
    right: diff > 0.06,
    handbrake: Math.abs(diff) > 1.1 && car.speed > 42,
  };
}

function updateRaceSimulation(dt) {
  state.time += dt;
  updateCanyonScenery(dt);
  if (state.screen === 'title') {
    // Cars idle on the grid behind the title panel.
  } else if (state.screen === 'countdown') {
    state.countdownTimer += dt;
    const step = Math.min(3, Math.floor(state.countdownTimer / 0.75));
    state.countdownStep = step;
    state.countdownLights = [step >= 0, step >= 1, step >= 2];
    state.countdownLights.go = step >= 3;
    if (state.countdownTimer >= 2.85) {
      state.screen = 'race';
      state.raceTime = 0;
      state.player.lapStartTime = 0;
      setFlash('GO!', null, '#2fbf5a', 0.9);
    }
  } else if (state.screen === 'race' && !state.paused) {
    state.raceTime += dt;
    const drive = botMode ? botWaypointAutopilotInput() : input;
    const events = [];
    updatePlayerCarPhysics(state.player, drive, dt, state.raceTime, events);
    const cars = [state.player, ...state.rivals];
    for (const rival of state.rivals) {
      updateRivalFsmCar(rival, cars, dt, state.raceTime, events);
    }
    // Car-car bumps, every pair.
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        if (resolveCarToCarCollision(cars[i], cars[j])) {
          spawnSparks(state.particles, (cars[i].x + cars[j].x) / 2, (cars[i].y + cars[j].y) / 2, 4);
        }
      }
    }
    // Dust and skids from the player: off-track dust, handbrake skids.
    const player = state.player;
    if (player.offTrack && Math.abs(player.speed) > 20 && Math.random() < 0.6) {
      spawnDust(state.particles, player.x - Math.cos(player.angle) * 20, player.y - Math.sin(player.angle) * 20, 2);
    }
    if (player.handbraking && Math.abs(player.speed) > 20) {
      spawnSkid(state.particles, player.x - Math.cos(player.angle) * 18, player.y - Math.sin(player.angle) * 18, player.angle);
      spawnDust(state.particles, player.x, player.y, 1);
    }
    if (player.boostSeconds > 0 && Math.random() < 0.7) {
      spawnDust(state.particles, player.x - Math.cos(player.angle) * 24, player.y - Math.sin(player.angle) * 24, 1, '#5ff2e6');
    }
    for (const event of events) handleRaceEvent(event);
    computeLiveRacePositions();
    setEngineSound(audio, Math.abs(player.speed) / PHYSICS.topSpeed, true);
    if (player.finished) {
      state.resultsTimer += dt;
      if (state.resultsTimer > 1.4 && !state.resultsShown) {
        state.resultsShown = true;
        buildResultsStandings();
        state.screen = 'results';
      }
    }
  }
  updateDustSkidConfettiParticles(state.particles, dt);
}

function renderRaceFrame() {
  const view = computeShotFramingView(canvas, shotMode);
  drawDesertCanyonBackground(ctx, view, state.renderTime);
  drawDesertCircuitWorld(ctx, view, state, state.renderTime);
  drawDustSkidConfettiParticles(ctx, state.particles, view);
  if (state.screen === 'race' || state.screen === 'countdown') {
    drawHUD(ctx, state, shotMode);
  }
  if (state.screen === 'title') drawTitleScreen(ctx, state, state.renderTime, shotMode);
  if (state.screen === 'countdown') drawCountdown(ctx, state, shotMode);
  if (state.screen === 'results') drawResults(ctx, state, shotMode);
  if (state.paused && state.screen === 'race') drawPause(ctx, shotMode);
}

function handleMenuKeys() {
  if (consumePress(input, 'KeyM')) setMuted(audio, !audio.muted);
  if (state.screen === 'title') {
    if (consumePress(input, 'Enter') || consumeClick(input)) {
      unlockAudio(audio);
      startRace();
    }
  } else if (state.screen === 'race') {
    if (consumePress(input, 'KeyP')) state.paused = !state.paused;
    if (consumePress(input, 'KeyR')) startRace();
  } else if (state.screen === 'results') {
    if (consumePress(input, 'KeyR') || consumeClick(input)) startRace();
  } else if (state.screen === 'countdown') {
    if (consumePress(input, 'KeyR')) startRace();
  }
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000) * timeScale;
  last = now;
  state.renderTime += dt;
  handleMenuKeys();
  if (!state.demoHeld) {
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 40) {
      updateRaceSimulation(STEP);
      accumulator -= STEP;
      guard++;
    }
    if (guard >= 40) accumulator = 0;
  }
  renderRaceFrame();
  clearTransientInputEdges(input);
  requestAnimationFrame(frame);
}

// Stage the requested screenshot before the first frame, then hold it.
if (shotName) {
  applyShot(state, shotName);
  state.countdownLights = null;
}
computeLiveRacePositions();
if (botMode) {
  setTimeout(() => { if (state.screen === 'title') startRace(); }, 400);
}
requestAnimationFrame(frame);

// Headless hooks for the playtest: state, a race starter and the version.
window.__dustline = { state, startRace, version: '1.1.0', shotName: shotName || null };
