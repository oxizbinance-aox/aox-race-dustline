// Title, countdown, results and pause — the screens around the race.
// The title carries the whole pitch: name, the one rule, the systems
// strip, the controls and the best lap, over the live track.

import { GAME, PALETTE } from './config.js';
import { formatTime } from './utils.js';

function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,33,24,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function titleText(ctx, text, y, size, color, weight) {
  ctx.font = `${weight || 'bold'} ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, ctx.canvas.width / 2, y);
}

export function drawTitleScreen(ctx, state, time, shotMode) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const k = shotMode ? 0.667 : 1;
  // Soft veil so the panel reads over the bright track.
  ctx.fillStyle = 'rgba(43,33,24,0.28)';
  ctx.fillRect(0, 0, W, H);
  const pw = 860 * k;
  const ph = 340 * k;
  const px = (W - pw) / 2;
  const py = (H - ph) / 2 - 90 * k;
  panel(ctx, px, py, pw, ph, 0.94);
  titleText(ctx, 'DUSTLINE GRAND PRIX', py + 48 * k, Math.round(56 * k), '#c85a28');
  titleText(ctx, 'A desert-canyon rally on a cliffside circuit', py + 88 * k, Math.round(22 * k), PALETTE.hudInk, '600');
  titleText(ctx, 'Stay on the asphalt, hit every checkpoint, cross the line first.', py + 124 * k, Math.round(24 * k), PALETTE.hudInk);
  titleText(ctx, 'Cut a corner and the lap does not count.', py + 150 * k, Math.round(24 * k), PALETTE.hudRed);
  // The systems strip: the whole game in one line.
  titleText(ctx, '4 GATES  •  3 LAPS  •  3 AI RIVALS  •  BOOST PADS  •  MINIMAP  •  PHOTO FINISH', py + 184 * k, Math.round(20 * k), '#1d6a5f');
  // The grid: who races, with each rival's personality on the line.
  titleText(ctx, 'GRID — YOU #7  •  VEX #2 FAST STARTER  •  MARA #3 LATE BRAKER  •  JUNO #4 STEADY', py + 212 * k, Math.round(18 * k), PALETTE.hudInk, '600');
  // The hook: the four corners that make the circuit.
  titleText(ctx, 'THE HOOK — HAIRPIN  •  ESSES  •  BOWL  •  CANYON BRIDGE', py + 238 * k, Math.round(18 * k), '#1d6a5f', '600');
  titleText(ctx, 'W / Up accelerate   •   S brake   •   A D steer   •   SPACE handbrake   •   R restart', py + 270 * k, Math.round(18 * k), PALETTE.hudInk, '600');
  const best = state.bestLap ? `BEST LAP ${formatTime(state.bestLap)}` : 'NO LAP YET — SET THE FIRST BEST LAP';
  titleText(ctx, best, py + 298 * k, Math.round(18 * k), '#7a5200', '600');
  // Blinking start prompt in play; steady in staged shots so the capture
  // never catches it in the off phase.
  if (shotMode || Math.floor(time * 2) % 2 === 0) {
    titleText(ctx, 'PRESS ENTER OR CLICK TO RACE', H - 46 * k, Math.round(26 * k), '#ffffff');
  }
}

export function drawCountdown(ctx, state, shotMode) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const k = shotMode ? 0.667 : 1;
  const label = state.countdownStep >= 3 ? 'GO!' : String(3 - state.countdownStep);
  ctx.save();
  ctx.font = `bold ${Math.round(120 * k)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10 * k;
  ctx.strokeStyle = 'rgba(43,33,24,0.9)';
  ctx.strokeText(label, W / 2, H * 0.4);
  ctx.fillStyle = state.countdownStep >= 3 ? '#2fbf5a' : '#ffffff';
  ctx.fillText(label, W / 2, H * 0.4);
  ctx.restore();
}

export function drawResults(ctx, state, shotMode) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const k = shotMode ? 0.667 : 1;
  ctx.fillStyle = 'rgba(43,33,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  const pw = 680 * k;
  const rows = state.standings.length;
  const ph = (150 + rows * 46) * k;
  const px = (W - pw) / 2;
  const py = (H - ph) / 2;
  panel(ctx, px, py, pw, ph, 0.96);
  titleText(ctx, 'RACE COMPLETE', py + 46 * k, Math.round(44 * k), '#c85a28');
  titleText(ctx, `You finished ${state.playerPositionText} — best lap ${state.bestLap ? formatTime(state.bestLap) : '--:--.--'}`, py + 88 * k, Math.round(22 * k), PALETTE.hudInk, '600');
  ctx.font = `${'600'} ${Math.round(22 * k)}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  state.standings.forEach((row, i) => {
    const y = py + (122 + i * 46) * k;
    ctx.fillStyle = row.kind === 'player' ? '#c85a28' : PALETTE.hudInk;
    ctx.fillText(`${i + 1}`, px + 40 * k, y);
    ctx.fillText(`${row.name}  #${row.number}`, px + 90 * k, y);
    ctx.textAlign = 'right';
    ctx.fillText(row.timeText, px + pw - 40 * k, y);
    ctx.textAlign = 'left';
  });
  titleText(ctx, 'PRESS R TO RACE AGAIN', py + ph - 28 * k, Math.round(22 * k), '#1d6a5f');
}

export function drawPause(ctx, shotMode) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const k = shotMode ? 0.667 : 1;
  ctx.fillStyle = 'rgba(43,33,24,0.5)';
  ctx.fillRect(0, 0, W, H);
  titleText(ctx, 'PAUSED', H / 2 - 20 * k, Math.round(64 * k), '#ffffff');
  titleText(ctx, 'P to resume   •   R to restart', H / 2 + 40 * k, Math.round(24 * k), '#f8f4ea', '600');
}
