// The Hook — Dustline's circuit. A closed centreline loop of 28 waypoints
// in world coordinates (x 40..1240, y 180..540): a long start/finish
// straight along the bottom, a tight hairpin at bottom-right, a kinked
// climb up the right side, a top straight over a canyon bridge, a sweeping
// 180-degree bowl at top-left, and a fast S-curve (esses) down the left.
// One glance at it and you know the track — that is the brief's first rule.

import { PHYSICS } from './config.js';
import { clamp, dist2 } from './utils.js';

export const TRACK_HALF_WIDTH = 34;
export const WALL_MARGIN = 26; // asphalt edge to the canyon wall

// Driving order: bottom straight (+x) -> hairpin -> right side (-y) ->
// top straight (-x) -> bowl -> esses (+y) -> bottom straight again.
export const WAYPOINTS = [
  [300, 500], [450, 500], [600, 500], [750, 500], [900, 500], [1040, 500],
  [1130, 492], [1185, 460], [1200, 410], [1180, 365], [1130, 345],
  [1150, 300], [1105, 262], [1135, 228],
  [1050, 214], [900, 210], [750, 210], [600, 210], [450, 210], [300, 210],
  [225, 222], [165, 262], [142, 322], [162, 382],
  [215, 408], [272, 438], [222, 468], [288, 492],
];

const SEGMENTS = [];
const CUMULATIVE = [0];
for (let i = 0; i < WAYPOINTS.length; i++) {
  const a = WAYPOINTS[i];
  const b = WAYPOINTS[(i + 1) % WAYPOINTS.length];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  SEGMENTS.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], len });
  CUMULATIVE.push(CUMULATIVE[i] + len);
}
export const LAP_LENGTH = CUMULATIVE[WAYPOINTS.length];

// Waypoint indices of the four checkpoint gates, in driving order.
// Gate 1 sits past the hairpin exit (waypoint 12), not right on it:
// a car is still settling back onto the line at the exit, and a gate
// there would punish clean driving instead of corner-cutting.
const GATE_WAYPOINTS = [12, 15, 25, 1];
const GATE_NAMES = ['GATE 1', 'GATE 2', 'GATE 3', 'GATE 4'];
const GATE_COLORS = ['#f5a623', '#f5a623', '#f5a623', '#f5a623'];

export function createCheckpointGates() {
  return GATE_WAYPOINTS.map((wp, i) => {
    const s = CUMULATIVE[wp];
    const p = trackPointAtDistance(s);
    // Gate angle: the bisector of the incoming and outgoing segments.
    // On a straight they agree; in the esses they differ by 120 degrees,
    // and the outgoing direction alone would tilt the gate plane almost
    // parallel to the approach, so a car could arrive already past it.
    const prev = WAYPOINTS[(wp - 1 + WAYPOINTS.length) % WAYPOINTS.length];
    const cur = WAYPOINTS[wp];
    const aIn = Math.atan2(cur[1] - prev[1], cur[0] - prev[0]);
    const aOut = p.angle;
    const angle = Math.atan2(Math.sin(aIn) + Math.sin(aOut), Math.cos(aIn) + Math.cos(aOut));
    // Label side: the "GATE n" paint sits past the band, except for gate 4,
    // where the staged finish shot parks a rival just past it — there the
    // label sits before the band instead. Gate 4's label goes on the sand
    // below the track, because the staged cover parks the player on the
    // asphalt where the label would go.
    const labelAhead = i === 3 ? -1 : 1;
    const labelBelow = i === 3;
    return { index: i, name: GATE_NAMES[i], waypoint: wp, s, x: p.x, y: p.y, angle, color: GATE_COLORS[i], labelAhead, labelBelow };
  });
}

export const GATES = createCheckpointGates();

// The start/finish line sits on waypoint 2, mid bottom-straight.
export const FINISH = (() => {
  const s = CUMULATIVE[2];
  const p = trackPointAtDistance(s);
  return { s, x: p.x, y: p.y, angle: p.angle };
})();

// Two glowing boost pads, both on straights: one on the bottom straight,
// one on the canyon bridge up top. labelSide picks the side of the pad the
// "BOOST" label sits on: below the bottom straight for PAD A, infield for
// PAD B, so the label never collides with the HUD or the bridge label.
export const BOOST_PADS = [
  { x: 820, y: 500, angle: 0, name: 'PAD A', labelSide: 1 },
  { x: 980, y: 210, angle: Math.PI, name: 'PAD B', labelSide: -1 },
];

// The dry riverbed runs north-south under the top straight; the bridge
// crosses it between these x bounds.
export const BRIDGE = { x0: 700, x1: 1000, y: 210, riverX0: 800, riverX1: 930 };

// Kerb spots: red/white blocks on corner entries and exits.
export const KERB_SPOTS = [
  { waypoint: 6, side: 1 }, { waypoint: 10, side: -1 },
  { waypoint: 20, side: 1 }, { waypoint: 23, side: -1 },
  { waypoint: 24, side: 1 }, { waypoint: 26, side: -1 },
];

// Target speed per waypoint, precomputed from corner curvature: slow for
// the hairpin and the bowl, fast for the straights. The AI reads this
// table; nothing is hand-tuned per corner.
export function computeCurvatureTargetSpeeds() {
  const raw = WAYPOINTS.map((_, i) => {
    const prev = WAYPOINTS[(i - 1 + WAYPOINTS.length) % WAYPOINTS.length];
    const cur = WAYPOINTS[i];
    const next = WAYPOINTS[(i + 1) % WAYPOINTS.length];
    const a1 = Math.atan2(cur[1] - prev[1], cur[0] - prev[0]);
    const a2 = Math.atan2(next[1] - cur[1], next[0] - cur[0]);
    let turn = Math.abs(a2 - a1);
    if (turn > Math.PI) turn = Math.PI * 2 - turn;
    return PHYSICS.topSpeed * (1 - clamp(turn * 0.9, 0, 0.62));
  });
  // Smooth once so a single sharp waypoint does not brake the AI twice.
  return raw.map((_, i) => {
    const a = raw[(i - 1 + raw.length) % raw.length];
    const b = raw[i];
    const c = raw[(i + 1) % raw.length];
    return (a + b * 2 + c) / 4;
  });
}

export const TARGET_SPEEDS = computeCurvatureTargetSpeeds();

export function trackPointAtDistance(s) {
  let d = ((s % LAP_LENGTH) + LAP_LENGTH) % LAP_LENGTH;
  let i = 0;
  while (i < SEGMENTS.length - 1 && CUMULATIVE[i + 1] <= d) i++;
  const seg = SEGMENTS[i];
  const t = seg.len === 0 ? 0 : (d - CUMULATIVE[i]) / seg.len;
  const x = seg.ax + (seg.bx - seg.ax) * t;
  const y = seg.ay + (seg.by - seg.ay) * t;
  return { x, y, angle: Math.atan2(seg.by - seg.ay, seg.bx - seg.ax), segment: i };
}

// Closest point on the centreline: distance along the lap (s), lateral
// distance from the line (dist), and the projected point itself.
export function nearestTrackPoint(x, y) {
  let best = null;
  for (let i = 0; i < SEGMENTS.length; i++) {
    const seg = SEGMENTS[i];
    const dx = seg.bx - seg.ax;
    const dy = seg.by - seg.ay;
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : ((x - seg.ax) * dx + (y - seg.ay) * dy) / len2;
    t = clamp(t, 0, 1);
    const px = seg.ax + dx * t;
    const py = seg.ay + dy * t;
    const d2 = dist2(x, y, px, py);
    if (!best || d2 < best.dist2) {
      best = { dist2: d2, s: CUMULATIVE[i] + seg.len * t, px, py, segment: i };
    }
  }
  best.dist = Math.sqrt(best.dist2);
  best.angle = Math.atan2(
    SEGMENTS[best.segment].by - SEGMENTS[best.segment].ay,
    SEGMENTS[best.segment].bx - SEGMENTS[best.segment].ax,
  );
  return best;
}

export function isOnAsphalt(x, y) {
  return nearestTrackPoint(x, y).dist <= TRACK_HALF_WIDTH;
}

export function isInsideWalls(x, y) {
  return nearestTrackPoint(x, y).dist <= TRACK_HALF_WIDTH + WALL_MARGIN;
}

// Grid slots behind the start/finish line, staggered left/right. The
// player starts last (slot 3) so the opening corners are a fight.
export function gridSlotPosition(slot) {
  const back = 55 + slot * 48;
  const s = FINISH.s - back;
  const p = trackPointAtDistance(s);
  const lateral = slot % 2 === 0 ? -17 : 17;
  const nx = Math.cos(p.angle + Math.PI / 2) * lateral;
  const ny = Math.sin(p.angle + Math.PI / 2) * lateral;
  return { x: p.x + nx, y: p.y + ny, angle: p.angle };
}
