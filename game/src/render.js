// Everything the race looks like: the asphalt ribbon, the canyon bridge,
// the checkpoint gates, the checkered gantry, the boost pads and the four
// cars. The view transform maps world coordinates to screen coordinates:
// 1:1 in play (1280x720), scaled to fit the 1280x480 shot frame, where the
// whole circuit and the HUD must fit without a blind crop.

import { PALETTE } from './config.js';
import {
  BOOST_PADS, BRIDGE, FINISH, GATES, TRACK_HALF_WIDTH, WAYPOINTS,
} from './track.js';
import { drawKerbBlocks } from './background.js';

export function computeView(canvas, shotMode) {
  if (!shotMode) return { scale: 1, ox: 0, oy: 0 };
  // Track box is x 40..1240, y 180..540 (1200x360). In the shot frame the
  // top 64 px hold the HUD and the bottom 96 px hold the minimap, so the
  // track gets a 1260x320 box: scale 0.889, centred on (640, 224).
  const scale = 0.889;
  return { scale, ox: 640 - 640 * scale, oy: 224 - 360 * scale };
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

function drawCheckpointGate(ctx, view, gate, passed) {
  const s = view.scale;
  ctx.save();
  ctx.translate(view.ox + gate.x * s, view.oy + gate.y * s);
  ctx.rotate(gate.angle);
  // Arch band across the full track width.
  ctx.fillStyle = passed ? PALETTE.gateGreen : PALETTE.gateAmber;
  ctx.fillRect(-5 * s, -(TRACK_HALF_WIDTH + 8) * s, 10 * s, (TRACK_HALF_WIDTH + 8) * 2 * s);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-5 * s, -(TRACK_HALF_WIDTH + 8) * s, 10 * s, 4 * s);
  // Number plate on the asphalt just past the gate.
  ctx.rotate(-gate.angle);
  ctx.fillStyle = passed ? '#1d7a37' : '#7a5200';
  ctx.font = `bold ${Math.round(20 * s)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(gate.index + 1), 0, -(TRACK_HALF_WIDTH + 22) * s);
  ctx.restore();
}

function drawBoostPad(ctx, view, pad, time) {
  const s = view.scale;
  const pulse = 0.65 + 0.35 * Math.sin(time * 5);
  ctx.save();
  ctx.translate(view.ox + pad.x * s, view.oy + pad.y * s);
  ctx.rotate(pad.angle);
  ctx.shadowColor = PALETTE.boostGlow;
  ctx.shadowBlur = 18 * s * pulse;
  ctx.fillStyle = PALETTE.boostTeal;
  ctx.globalAlpha = 0.55 + 0.35 * pulse;
  ctx.fillRect(-13 * s, -TRACK_HALF_WIDTH * s, 26 * s, TRACK_HALF_WIDTH * 2 * s);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  // Chevrons pointing along the driving direction.
  ctx.fillStyle = '#eafffb';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 8 - 4) * s, -14 * s);
    ctx.lineTo((i * 8 + 4) * s, 0);
    ctx.lineTo((i * 8 - 4) * s, 14 * s);
    ctx.lineTo((i * 8 + 1) * s, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFinishGantry(ctx, view, countdownLights) {
  const s = view.scale;
  const fx = view.ox + FINISH.x * s;
  const fy = view.oy + FINISH.y * s;
  const half = TRACK_HALF_WIDTH * s;
  // Checkered band across the full track width.
  const cols = 8;
  const rows = 2;
  const cw = (half * 2) / cols;
  const ch = 9 * s;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f8f4ea';
      ctx.fillRect(fx - half + c * cw, fy - ch + r * ch, cw + 0.5, ch + 0.5);
    }
  }
  // Gantry, read from above: two posts at the track edges and a banner
  // strip just outside the track, carrying the name and the start lights.
  const beamY = fy + half + 16 * s;
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(fx - half - 4 * s, fy, 6 * s, 20 * s);
  ctx.fillRect(fx + half - 2 * s, fy, 6 * s, 20 * s);
  ctx.fillRect(fx - half - 4 * s, beamY - 5 * s, half * 2 + 8 * s, 11 * s);
  ctx.fillStyle = '#f8f4ea';
  ctx.font = `bold ${Math.round(13 * s)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DUSTLINE GP', fx - 34 * s, beamY);
  // Start lights on the banner: three red, green on GO.
  if (countdownLights) {
    countdownLights.forEach((lit, i) => {
      ctx.fillStyle = lit ? '#ff2e2e' : '#5a3a3a';
      if (countdownLights.go) ctx.fillStyle = '#2fbf5a';
      ctx.beginPath();
      ctx.arc(fx + 38 * s + i * 20 * s, beamY, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function drawCarShape(ctx, view, car, color, dark, number) {
  const s = view.scale;
  ctx.save();
  ctx.translate(view.ox + car.x * s, view.oy + car.y * s);
  ctx.rotate(car.angle);
  // Soft shadow, offset down-right.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(3 * s, 4 * s, 24 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boost glow trail.
  if (car.boostSeconds > 0) {
    ctx.shadowColor = PALETTE.boostGlow;
    ctx.shadowBlur = 16 * s;
  }
  // Wheels.
  ctx.fillStyle = '#1c1a18';
  ctx.fillRect(-16 * s, -13 * s, 9 * s, 5 * s);
  ctx.fillRect(8 * s, -13 * s, 9 * s, 5 * s);
  ctx.fillRect(-16 * s, 8 * s, 9 * s, 5 * s);
  ctx.fillRect(8 * s, 8 * s, 9 * s, 5 * s);
  // Body.
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-23 * s, -12 * s, 46 * s, 24 * s, 7 * s);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.5 * s;
  ctx.stroke();
  // Roof + windshield + white roof stripe for the player.
  ctx.fillStyle = 'rgba(20,24,30,0.85)';
  ctx.beginPath();
  ctx.roundRect(-4 * s, -9 * s, 12 * s, 18 * s, 3 * s);
  ctx.fill();
  if (car.kind === 'player') {
    ctx.fillStyle = '#f8f4ea';
    ctx.fillRect(-23 * s, -2.5 * s, 46 * s, 5 * s);
  }
  // Number on the nose.
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(13 * s)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), 17 * s, 0);
  ctx.restore();
}

export function drawWorld(ctx, view, state, time) {
  const s = view.scale;
  // Asphalt: white edge, dark ribbon, dashed centre line.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  traceCentreline(ctx, view);
  ctx.strokeStyle = PALETTE.edgeWhite;
  ctx.lineWidth = (TRACK_HALF_WIDTH * 2 + 8) * s;
  ctx.stroke();
  traceCentreline(ctx, view);
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 * s;
  ctx.stroke();
  traceCentreline(ctx, view);
  ctx.strokeStyle = PALETTE.centreLine;
  ctx.lineWidth = 3 * s;
  ctx.setLineDash([14 * s, 18 * s]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Canyon bridge: lighter deck + railings over the riverbed.
  ctx.fillStyle = PALETTE.asphaltLight;
  ctx.fillRect(
    view.ox + (BRIDGE.x0 - 20) * s, view.oy + (BRIDGE.y - TRACK_HALF_WIDTH - 6) * s,
    (BRIDGE.x1 - BRIDGE.x0 + 40) * s, (TRACK_HALF_WIDTH + 6) * 2 * s,
  );
  ctx.strokeStyle = '#8a7a5f';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(view.ox + (BRIDGE.x0 - 20) * s, view.oy + (BRIDGE.y - TRACK_HALF_WIDTH - 6) * s);
  ctx.lineTo(view.ox + (BRIDGE.x1 + 20) * s, view.oy + (BRIDGE.y - TRACK_HALF_WIDTH - 6) * s);
  ctx.moveTo(view.ox + (BRIDGE.x0 - 20) * s, view.oy + (BRIDGE.y + TRACK_HALF_WIDTH + 6) * s);
  ctx.lineTo(view.ox + (BRIDGE.x1 + 20) * s, view.oy + (BRIDGE.y + TRACK_HALF_WIDTH + 6) * s);
  ctx.stroke();

  drawKerbBlocks(ctx, view);
  for (const pad of BOOST_PADS) drawBoostPad(ctx, view, pad, time);
  GATES.forEach((gate, i) => drawCheckpointGate(ctx, view, gate, state.player.nextGate > i));
  drawFinishGantry(ctx, view, state.countdownLights);

  // Cars: rivals first, player on top.
  for (const rival of state.rivals) {
    drawCarShape(ctx, view, rival, rival.color, 'rgba(0,0,0,0.35)', rival.number);
  }
  drawCarShape(ctx, view, state.player, PALETTE.player, PALETTE.playerDark, 7);
}
