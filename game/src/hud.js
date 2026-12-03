// The HUD: everything the brief demands be legible — lap counter, speed
// readout, position, timers, gate dots and the minimap. Dark ink on a
// light sand pill (never thin white on sand), sized from the canvas so the
// same layout reads at 1280x720 in play and at 1280x480 in the shots.

import { GAME, PALETTE, PHYSICS } from './config.js';
import { formatTime } from './utils.js';
import { GATES, WAYPOINTS } from './track.js';

function drawHudSandPill(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,33,24,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function setHudInkText(ctx, size, weight) {
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = `${weight || 'bold'} ${size}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

// The minimap: the whole circuit, shrunk, with one dot per car.
export function minimapRenderer(ctx, state, x, y, w, h) {
  drawHudSandPill(ctx, x, y, w, h);
  const pad = 12;
  const tw = 1200;
  const th = 360;
  const scale = Math.min((w - pad * 2) / tw, (h - pad * 2) / th);
  const ox = x + (w - tw * scale) / 2;
  const oy = y + (h - th * scale) / 2;
  ctx.strokeStyle = '#8a7a5f';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  WAYPOINTS.forEach(([wx, wy], i) => {
    const sx = ox + (wx - 40) * scale;
    const sy = oy + (wy - 180) * scale;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#3a3632';
  ctx.lineWidth = 2;
  ctx.stroke();
  const dots = [state.player, ...state.rivals];
  for (const car of dots) {
    ctx.fillStyle = car.kind === 'player' ? PALETTE.player : car.color;
    ctx.beginPath();
    ctx.arc(ox + (car.x - 40) * scale, oy + (car.y - 180) * scale, car.kind === 'player' ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Finish line tick on the minimap.
  ctx.fillStyle = '#111111';
  ctx.fillRect(ox + (600 - 40) * scale - 1, oy + (500 - 180) * scale - 4, 2, 8);
  // Gate dots on the minimap: green once passed, amber while pending.
  for (let i = 0; i < GATES.length; i++) {
    const gate = GATES[i];
    ctx.fillStyle = state.player.nextGate > i ? PALETTE.gateGreen : PALETTE.gateAmber;
    ctx.beginPath();
    ctx.arc(ox + (gate.x - 40) * scale, oy + (gate.y - 180) * scale, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Label above the pill so the minimap reads as a map, not a blob.
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = PALETTE.hudInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('TRACK MAP', x + w / 2, y - 6);
  ctx.textAlign = 'left';
}

export function drawLapPill(ctx, state, shotMode) {
  const k = shotMode ? 0.667 : 1;
  const x = 16 * k + (shotMode ? 0 : 0);
  const y = 14 * k;
  const w = 250 * k;
  const h = 96 * k;
  drawHudSandPill(ctx, x, y, w, h);
  const lapText = state.player.finished ? `LAP ${GAME.laps}/${GAME.laps}` : `LAP ${Math.min(state.player.lap, GAME.laps)}/${GAME.laps}`;
  setHudInkText(ctx, Math.round(52 * k));
  ctx.fillText(lapText, x + 16 * k, y + 52 * k);
  // Gate dots: green as passed, amber while pending.
  for (let i = 0; i < GAME.gates; i++) {
    const passed = state.player.nextGate > i;
    ctx.fillStyle = passed ? PALETTE.gateGreen : PALETTE.gateAmber;
    ctx.beginPath();
    ctx.arc(x + (24 + i * 34) * k, y + 78 * k, 9 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,33,24,0.4)';
    ctx.lineWidth = 1.5 * k;
    ctx.stroke();
    if (passed) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * k;
      ctx.beginPath();
      ctx.moveTo(x + (24 + i * 34) * k - 4 * k, y + 78 * k);
      ctx.lineTo(x + (24 + i * 34) * k - 1 * k, y + 78 * k + 3 * k);
      ctx.lineTo(x + (24 + i * 34) * k + 5 * k, y + 78 * k - 4 * k);
      ctx.stroke();
    }
  }
}

export function drawSpeedPill(ctx, state, shotMode) {
  const k = shotMode ? 0.667 : 1;
  const W = ctx.canvas.width;
  const w = 268 * k;
  const h = 118 * k;
  const x = W - w - 16 * k;
  const y = 14 * k;
  drawHudSandPill(ctx, x, y, w, h);
  const kmh = Math.round(Math.abs(state.player.speed) * PHYSICS.kmhPerPx);
  setHudInkText(ctx, Math.round(60 * k));
  ctx.fillText(String(kmh), x + 16 * k, y + 58 * k);
  setHudInkText(ctx, Math.round(24 * k), '600');
  ctx.fillText('km/h', x + (16 + String(kmh).length * 34) * k, y + 58 * k);
  // Speed bar.
  const barW = w - 32 * k;
  ctx.fillStyle = 'rgba(43,33,24,0.2)';
  ctx.fillRect(x + 16 * k, y + 68 * k, barW, 7 * k);
  ctx.fillStyle = state.player.boostSeconds > 0 ? PALETTE.boostTeal : PALETTE.player;
  ctx.fillRect(x + 16 * k, y + 68 * k, barW * Math.min(1, Math.abs(state.player.speed) / PHYSICS.boostTopSpeed), 7 * k);
  // Position + race timer under the bar.
  setHudInkText(ctx, Math.round(22 * k));
  const pos = state.position || 1;
  ctx.fillText(`POS ${pos}/4`, x + 16 * k, y + 92 * k);
  ctx.textAlign = 'right';
  ctx.fillText(formatTime(state.raceTime), x + w - 16 * k, y + 92 * k);
  ctx.textAlign = 'left';
  // Boost status: live countdown while a pad is active, otherwise a hint
  // that the pads live on the straights.
  if (state.player.boostSeconds > 0) {
    ctx.fillStyle = PALETTE.boostTeal;
    ctx.font = `bold ${Math.round(18 * k)}px sans-serif`;
    ctx.fillText(`BOOST +25% • ${state.player.boostSeconds.toFixed(1)}s`, x + 16 * k, y + 112 * k);
  } else {
    ctx.fillStyle = 'rgba(43,33,24,0.55)';
    ctx.font = `600 ${Math.round(16 * k)}px sans-serif`;
    ctx.fillText('BOOST PADS ON STRAIGHTS', x + 16 * k, y + 112 * k);
  }
}

export function drawLapTimerPill(ctx, state, shotMode) {
  const k = shotMode ? 0.667 : 1;
  const W = ctx.canvas.width;
  const lapTime = state.raceTime - state.player.lapStartTime;
  const best = state.bestLap;
  const nextGateText = state.player.finished ? 'ALL GATES CLEAR' : `NEXT GATE ${state.player.nextGate + 1}`;
  const text = `LAP ${formatTime(lapTime)}   BEST ${best ? formatTime(best) : '--:--.--'}   ${nextGateText}`;
  ctx.font = `${'600'} ${Math.round(22 * k)}px sans-serif`;
  const w = ctx.measureText(text).width + 28 * k;
  drawHudSandPill(ctx, (W - w) / 2, 14 * k, w, 34 * k);
  setHudInkText(ctx, Math.round(22 * k), '600');
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, 14 * k + 24 * k);
  ctx.textAlign = 'left';
}

export function drawCentreFlashBanner(ctx, state, shotMode) {
  if (!state.flash || state.time >= state.flash.until) return;
  const k = shotMode ? 0.667 : 1;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const age = state.flash.until - state.time;
  const alpha = Math.min(1, age / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `bold ${Math.round(56 * k)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8 * k;
  ctx.strokeStyle = 'rgba(43,33,24,0.85)';
  const y = H * 0.42;
  ctx.strokeText(state.flash.text, W / 2, y);
  ctx.fillStyle = state.flash.color || '#ffffff';
  ctx.fillText(state.flash.text, W / 2, y);
  if (state.flash.sub) {
    ctx.font = `bold ${Math.round(26 * k)}px sans-serif`;
    ctx.strokeText(state.flash.sub, W / 2, y + 44 * k);
    ctx.fillStyle = '#f8f4ea';
    ctx.fillText(state.flash.sub, W / 2, y + 44 * k);
  }
  ctx.restore();
}

// Live standings strip, bottom-left: the running order by lap progress
// (finish times once cars are home), the player highlighted in orange.
export function drawStandingsStrip(ctx, state, shotMode) {
  const k = shotMode ? 0.667 : 1;
  const cars = [state.player, ...state.rivals].slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.sUnwrapped - a.sUnwrapped;
  });
  const w = 330 * k;
  const h = 44 * k;
  const x = 16 * k;
  const y = ctx.canvas.height - h - 12 * k;
  drawHudSandPill(ctx, x, y, w, h);
  ctx.font = `bold ${Math.round(20 * k)}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  cars.forEach((car, i) => {
    const name = car.kind === 'player' ? 'YOU' : car.name.toUpperCase();
    ctx.fillStyle = car.kind === 'player' ? PALETTE.player : PALETTE.hudInk;
    ctx.fillText(`${i + 1} ${name}`, x + (16 + i * 80) * k, y + 30 * k);
  });
}

export function drawHUD(ctx, state, shotMode) {
  drawLapPill(ctx, state, shotMode);
  drawSpeedPill(ctx, state, shotMode);
  drawLapTimerPill(ctx, state, shotMode);
  drawStandingsStrip(ctx, state, shotMode);
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  if (shotMode) minimapRenderer(ctx, state, W - 170 - 10, H - 108 - 6, 170, 108);
  else minimapRenderer(ctx, state, W - 220 - 16, H - 150 - 16, 220, 150);
  drawCentreFlashBanner(ctx, state, shotMode);
}
