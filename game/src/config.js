// Dustline Grand Prix — every tuning number and colour in one place.
// Change a number here and the whole game follows: physics, AI target
// speeds, HUD readouts and the staged screenshots all read from this file.

export const GAME = {
  title: 'DUSTLINE GRAND PRIX',
  laps: 3,
  gates: 4,
  rivals: 3,
  // Logical play canvas. Screenshots render the same world at 1280x480
  // through the shot view transform (see render.js / shots.js).
  width: 1280,
  height: 720,
  shotWidth: 1280,
  shotHeight: 480,
};

export const PALETTE = {
  sand: '#e8c98f',
  sandDark: '#d9b878',
  sandLight: '#f2dcae',
  rockLight: '#e07840',
  rockMid: '#c85a28',
  rockDark: '#9c3f16',
  rockDeep: '#7a2f10',
  asphalt: '#3a3632',
  asphaltLight: '#4a453f',
  kerbRed: '#d23b2e',
  kerbWhite: '#f5efe2',
  edgeWhite: '#f8f4ea',
  centreLine: '#e8d27a',
  riverbed: '#c9c2ae',
  riverCrack: '#a89f83',
  boostTeal: '#19c2b8',
  boostGlow: '#5ff2e6',
  // Cars: the player is the brightest thing on screen.
  player: '#ff7a1a',
  playerDark: '#d95d05',
  rivalTeal: '#0f9d94',
  rivalViolet: '#7b4fd0',
  rivalCream: '#f2e3c2',
  gateAmber: '#f5a623',
  gateGreen: '#2fbf5a',
  hudPill: '#f7ead0',
  hudInk: '#2b2118',
  hudRed: '#c81e1e',
};

export const PHYSICS = {
  // Speeds are px/s on the world; the HUD shows km/h at KMH_PER_PX.
  kmhPerPx: 2.1,
  topSpeed: 112, // 235 km/h on the straights
  boostTopSpeed: 140, // +25% on a boost pad
  sandCap: 52, // ~110 km/h off the asphalt
  accel: 24, // 0-200 km/h in about 4 seconds
  brake: 42,
  reverseMax: 28,
  drag: 0.35, // per-second proportional drag on the throttle
  offTrackDrag: 1.4,
  handbrakeDrag: 2.2,
  turnBase: 2.7, // rad/s at low speed
  turnHighSpeedFalloff: 0.38, // steering grip lost at top speed
  handbrakeTurn: 1.7,
  wallBounce: 0.55, // speed kept after a wall hit
  boostSeconds: 2.5,
  respawnSeconds: 3.0, // fully off-track with no progress before respawn
};

export const AI = {
  sensorHz: 5,
  reactionDelay: 0.25, // rivals wait a beat after GO
  chaseRange: 120, // px ahead to start chasing a rival's rear quarter
  chaseGiveUp: 160,
  chaseBoost: 1.04,
  defendRange: 100, // px behind on a straight to block the inside
  minStateSeconds: 0.4, // hysteresis: no FSM flicker
  stuckSeconds: 2.0,
  stuckProgress: 10, // px toward the waypoint in the window
  respawnSpeed: 0.6,
  // Personality pace multipliers, applied to the curvature target speed.
  pace: { vex: 1.0, mara: 0.99, juno: 0.97 },
};

export const RIVALS = [
  { id: 'vex', name: 'Vex', number: 2, color: PALETTE.rivalTeal, offset: -14, trait: 'Fast starter, fades late.' },
  { id: 'mara', name: 'Mara', number: 3, color: PALETTE.rivalViolet, offset: 12, trait: 'Late braker, aggressive in the esses.' },
  { id: 'juno', name: 'Juno', number: 4, color: PALETTE.rivalCream, offset: 0, trait: 'Steady, rarely off the racing line.' },
];

export const PLAYER = {
  number: 7,
  color: PALETTE.player,
  dark: PALETTE.playerDark,
  // Grid slots: player starts last, so the first corners are a fight.
  gridSlot: 3,
};
