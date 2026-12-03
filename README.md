# Dustline Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/oxizbinance-aox/aox-race-dustline/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/oxizbinance-aox/aox-race-dustline/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A desert-canyon rally for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000): 3 laps around a cliffside circuit against 3 AI rivals, on sun-bleached sand under a teal sky. The whole track is visible in a single glance — no scrolling camera, no minimap hunting. One rule, learned in ten seconds: **stay on the asphalt, hit every checkpoint, cross the line first. Cut a corner and the lap does not count.**

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` from any static server). No network, no install, no assets to download.

| Key | Action |
|---|---|
| W / Up | Accelerate |
| S / Down | Brake / reverse |
| A / D or Left / Right | Steer |
| Space | Handbrake (tight turn, dust, skid marks) |
| R | Instant restart |
| P | Pause |
| M | Mute |
| Mouse / Enter | Start from the title screen, race again from results |

You start last on the grid (4th). Three laps, four cars, one winner.

## Why the finish line means something

Four numbered checkpoint gates stand around the circuit — after the hairpin, on the canyon bridge, in the esses, and on the run to the line. Crossing the checkered gantry counts a lap **only if all four gates were passed in order**. Skip one by cutting the infield and the HUD flashes `LAP VOID — MISSED GATE n` in red, and the lap is gone. The gates, the gate dots under the lap counter, the void flash and the photo-finish judge all make the rule visible instead of buried in a manual.

## The track — "The Hook"

A 28-waypoint closed loop, 2,581 px a lap: a long start/finish straight along the bottom, a tight hairpin at bottom-right, a kinked climb up the right side, a top straight over a canyon bridge (the dry riverbed runs underneath it), a sweeping 180° bowl at top-left, and fast S-curves down the left side. Asphalt with a dashed centre line and white edges, red/white kerbs on the corner entries, tyre-mark decals, rocks, cacti and drifting tumbleweed on the sand. The circuit is labelled on the sand — CANYON BRIDGE, BOWL, ESSES, HAIRPIN — each gate carries its name on the asphalt (`GATE 1` … `GATE 4`), each boost pad is labelled `BOOST`, and every car wears a name tag above it (`YOU`, `VEX`, `MARA`, `JUNO`). The minimap in the corner shows the same shape twice.

## The rivals

- **Vex #2 (teal)** — fast starter, fades late.
- **Mara #3 (violet)** — late braker, aggressive in the esses.
- **Juno #4 (cream)** — steady, rarely off the racing line.

Each rival follows the centreline racing line with its own lateral offset and a target speed per waypoint, precomputed from the corner curvature — slow for the hairpin and the bowl, fast for the straights. A three-state mind (RACE / CHASE / DEFEND) reads a 5 Hz perception blackboard: chase a car sitting just ahead, block the inside line when the player breathes down its neck on a straight, and never flicker between states. A stuck guard respawns a beached rival at the next waypoint. Rivals hit the same boost pads you do. There is no rubber-band catch-up: a clean lap wins by seconds, a sloppy lap loses by seconds.

## Boost pads, sand, and the handbrake

Two glowing teal pads sit on the straights — one on the bottom straight, one on the canyon bridge. Crossing one gives +25% top speed for 2.5 s with a glow trail and a rising sweep. Leave the asphalt and the sand caps you at ~110 km/h with dust and rumble. The handbrake trades grip for rotation and leaves skid marks. Walls bounce you back with sparks and a speed loss. Get properly beached and the game respawns you at the last gate — never a soft-lock.

## HUD and sound

Top-left: `LAP n/3` big, with four gate dots underneath (green as passed, amber while pending). Top-right: speed in km/h big, with a speed bar, `POS n/4`, the race timer and a boost status line (`BOOST +25% • 1.5s` while a pad is active, otherwise where the pads are). Top-centre: current lap time, best lap and `NEXT GATE n` (or `ALL GATES CLEAR` at the finish). Bottom-left: a live standings strip (`1 VEX · 2 YOU · 3 MARA · 4 JUNO`). Bottom-right: the minimap, labelled `TRACK MAP`, with gate dots on the outline. Centre flashes call out `LAP 2`, `FINAL LAP`, `BOOST!`, `FINISH!` and the void warning. The best lap persists in `localStorage` and shows on the title screen. Sound is synthesised WebAudio only — an engine hum that follows your speed, a gate chime, a lap arpeggio, a void buzz, a finish fanfare and a boost sweep. No audio files.

## Screenshots

All four are real renders of the game's own code, staged deterministically with `?shot=` (seeded scenery, held scene) and captured in headless Chrome at 1280×480:

| Shot | What it shows |
|---|---|
| `screenshots/1-cover.jpg` | Title screen: name, the one rule, the systems strip, the grid with each rival's personality, the four corners of The Hook, controls, best lap — the full track and all four cars on the grid behind the panel, each with a name tag |
| `screenshots/2-race.jpg` | Mid-race, lap 2: the player mid-pack in the esses, a rival just ahead, the boost pad glowing ahead, `LAP 2/3`, two green gate dots, `168 km/h`, `POS 2/4`, `NEXT GATE 3`, `BOOST +25% • 1.5s`, the live standings strip, the labelled `TRACK MAP` |
| `screenshots/3-finish.jpg` | The finish: lap 3, all four gates green, the player crossing the checkered gantry in 1st, `FINISH!`, confetti, `210 km/h`, clock stopped at 1:31.68, `ALL GATES CLEAR`, standings `1 YOU` |
| `screenshots/4-overtake.jpg` | The hairpin overtake: the player diving inside Mara, handbrake dust, skid marks, kerbs, `P2!`, `NEXT GATE 1`, name tags on all four cars |

## Files

| File | Job |
|---|---|
| `main.ts` | Hand-in program (Node 22, stdlib only): copies `game/` + `screenshots/` to the output dir and writes `dossier.json` with the vendored make.fun library |
| `vendor/makefun-game.ts` | The kit's dossier library, copied unchanged |
| `game/index.html` | The page: canvas + module entry, no CDN, no external fonts |
| `game/style.css` | Full-viewport canvas, no scroll |
| `game/src/main.js` | Boot, fixed-step loop, screens, events, the autopilot bot |
| `game/src/config.js` | Palette + every tuning number in one place |
| `game/src/utils.js` | Math helpers + seedable RNG |
| `game/src/input.js` | Keyboard + mouse, click edges for menus |
| `game/src/audio.js` | Synthesised WebAudio, no files |
| `game/src/track.js` | Centreline waypoints, checkpoint gates, kerbs, bridge, pads, curvature → AI target speeds |
| `game/src/car.js` | Player physics + lap/gate bookkeeping + the photo-finish judge |
| `game/src/rivals.js` | AI rivals: FSM, blackboard, steering, stuck guard |
| `game/src/collision.js` | Wall bounces, car-car bumps, boost-pad pickup |
| `game/src/particles.js` | Dust, skid marks, sparks, confetti, popups |
| `game/src/background.js` | Sand, canyon walls, riverbed, rocks, cacti, tumbleweed |
| `game/src/render.js` | The world: asphalt, bridge, gates, gantry, pads, cars |
| `game/src/hud.js` | Lap, speed, position, timer, gate dots, minimap |
| `game/src/screens.js` | Title, countdown, results, pause |
| `game/src/shots.js` | Deterministic `?shot=` staging for the screenshots |
| `game/src/storage.js` | Best lap in `localStorage` |

## Verified live

Headless Chrome (Chrome 146), zero console errors in every run:

- A scripted bot (waypoint follower, `?bot=1`) completed a full 3-lap race: laps **34.55 / 28.55 / 28.55**, total **1:31.65**, **P1**, title → countdown → race → results.
- A second bot run finished **P3 in 2:24.77** after a traffic incident made lap 3 take 81.62 s — races vary with traffic, as they should.
- The void rule was verified in isolation (Node, same game code): cutting across the infield past gate 1 produced `void@27.23s missedGate1`; the next clean lap counted normally; the race still finished with 3 counted laps.
- R restart and P pause were verified with real key events in headless Chrome: R from the results screen starts a fresh race (lap 1, race clock counting again), P pauses mid-race.
- v1.1 density update (3 Dec, this session): bot playtest re-run — laps **34.53 / 28.57 / 28.55**, total **1:31.65**, **P1**, zero console errors. Void rule re-verified in isolation (void@27.23s missedGate1, next clean lap counted). R restart (results → countdown → race, lap 1) and P pause re-verified with real key events; the fixed restart-test's 1.5 s read overshoots the 0.36 s countdown at speed=8, so a polling re-check confirmed the sequence.
- `main.ts` was run twice from `/tmp` (a different working directory); both runs wrote a byte-identical `dossier.json`.

## 50 claims

1. The game is a complete 3-lap race on a closed desert-canyon circuit.
2. The track is a 28-waypoint closed loop ("The Hook") with a 2,581 px lap.
3. The whole circuit is visible in every gameplay screenshot — there is no scrolling camera.
4. The start/finish is a checkered band with a "DUSTLINE GP" gantry and start lights.
5. Four numbered checkpoint gates guard each lap (after the hairpin, on the bridge, in the esses, before the line).
6. A lap counts only when all 4 gates are passed in order (the photo-finish judge).
7. Cutting a gate voids the lap; the HUD flashes "LAP VOID — MISSED GATE n".
8. The void rule was verified headlessly: a cut produced void@27.23s, missedGate 1.
9. The HUD shows LAP n/3 top-left with 4 gate dots underneath.
10. Passed gates turn their dots green; pending gates stay amber.
11. Speed reads in km/h top-right, with a speed bar underneath.
12. Position (POS n/4) and the race timer sit under the speed readout.
13. Current lap time and best lap sit top-centre.
14. A live minimap (bottom-right) shows the track outline and 4 car dots.
15. Two boost pads (teal, on the bottom straight and the canyon bridge) grant +25% speed for 2.5 s.
16. Both boost pads are visible in the screenshots.
17. Three AI rivals race: Vex #2 (teal), Mara #3 (violet), Juno #4 (cream).
18. Rivals follow the centreline racing line with per-rival lateral offsets.
19. Rival target speeds come from a curvature table precomputed from the track.
20. The rival mind is an FSM with RACE / CHASE / DEFEND states and hysteresis (min 0.4 s per state).
21. Rival perception runs at 5 Hz on a blackboard (target, gapAhead, gapBehind).
22. CHASE triggers within 120 px ahead, gives up past 160 px, and adds +4% speed.
23. DEFEND blocks the inside line when the player is within 100 px behind on a straight.
24. A stuck guard respawns a rival that makes under 10 px of progress in 2 s.
25. Rivals pick up the same boost pads as the player.
26. There is no rubber-band catch-up for the player.
27. Player physics run on fixed 1/60 s steps.
28. Controls are W/Up accelerate, S/Down brake/reverse, A/D steer, Space handbrake, R restart, P pause, M mute, mouse for menus.
29. Off-track sand caps speed at ~110 km/h and throws dust.
30. The handbrake tightens the turn and lays skid marks and dust.
31. Wall hits bounce the car, shed speed and throw sparks.
32. Driving over 3 s fully off-track with no progress respawns the car at the last gate.
33. The best lap persists in localStorage and shows on the title screen.
34. Sound is synthesised WebAudio only: engine hum follows speed, plus gate chime, lap arpeggio, void buzz, finish fanfare and boost sweep; there are no audio files.
35. The title screen shows the one rule, the systems strip, the controls and the best lap over the live track.
36. The countdown is 3-2-1-GO with lights on the gantry.
37. The results screen lists standings with times and best lap; R races again.
38. The game is static files only: game/index.html + ES modules, no network, no CDN, no external fonts.
39. All art is code-drawn Canvas 2D; all sound is synthesised; there are no assets.
40. The play canvas is 1280×720; the screenshots are staged at 1280×480 with the whole track in frame.
41. The screenshots are real renders of the game's own code via ?shot= staging (cover / race / finish / overtake).
42. main.ts (Node 22, stdlib only) copies game/ + screenshots/ and writes dossier.json with the vendored make.fun library.
43. vendor/makefun-game.ts is the kit copy, unchanged.
44. The repo is public, MIT licensed, with the GitHub topic `makefun`.
45. A scripted bot completed a full 3-lap race headlessly: laps 34.55 / 28.55 / 28.55, total 1:31.65, P1, zero console errors.
46. A second bot run finished P3 in 2:24.77 after a traffic incident (lap 3: 81.62 s).
47. R restart and P pause were verified live in headless Chrome with real key events.
48. The game runs offline in desktop Chrome from static files.
49. The entry is original: no commercial game names, tracks, art or music.
50. The dossier is byte-identical across two runs from a different working directory.

## License

MIT — see `LICENSE`.
