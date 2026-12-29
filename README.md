# Grandma Grand Prix

[Race on GitHub Pages](https://tbenitz.github.io/Grandma-Prix/) · [3D showcase](https://tbenitz.github.io/Grandma-Prix/#showcase) · [Watch an exhibition](https://tbenitz.github.io/Grandma-Prix/#demo) · [Garage](https://tbenitz.github.io/Grandma-Prix/#garage)

![Turbo Betty and the Sunday Special in the game](docs/title.webp)

Choose **Race → Start race** for an eight-rider run through Supermarket Sweep. Press the accelerator when the countdown reaches **1** to get a flying start. Collect a purple parcel, save it for a passing opportunity, and take the mint arrows for a speed boost. Hold drift through a bend and release after the gold, blue or purple sparks.

## Controls

| Action | Player one | Player two |
| --- | --- | --- |
| Accelerate, brake or reverse | W, S | ↑, ↓ |
| Steer | A, D | ←, → |
| Drift | Space | / |
| Stored boost | Left Shift | Right Shift |
| Use gadget, switch slot | E, Q | Period, comma |
| Recover, honk | R, F | P, L |
| Hold rear view, cycle camera | C, V | K, M |
| Pause | Esc | Backtick |

Arrow keys also work in solo play. In a two-player race a single gamepad controls player two. With two pads, each gets its own racer. Use the left stick, triggers, LB for drift, RB for boost, X to use a gadget, Y to switch and Start to pause. Open Settings to rebind keyboard controls. Pause for a half-speed replay or to orbit the scooter in photo mode.

## Race weekend

- **Arcade** makes all 16 competitors and 15 scooters available. **Career** starts with six competitors and four scooters. Points come from racing, gadgets, discoveries, drifting and milestones. Garage changes save on this device.
- **Race** offers circuits, sprints, point-to-point, elimination, teams, solo time trials, gadget-free racing, maximum chaos and four battle rules. The battle rules share a compact shopping oval.
- **Grand Prix** includes five preset cups and a custom schedule of 2–15 rounds. Points by place are 15, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1 and 0. The grid, results and remaining rounds save between races. Shared highest scores earn a joint title.
- **Records** separates assisted runs, standard runs and chaos. Sunday Drive or either assist goes into Assisted. Wild difficulty, extra parcel frequency or Maximum Chaos goes into Chaos. The exhibition never earns rewards.
- **How to play** includes the full gadget guide. Hold rear view while firing an aimed gadget to shoot behind you. Use a shield or drop a decoy against homing gadgets.

![Racing through the produce department](docs/sweep.webp)

## In-engine showcase

These development frames were captured from the 3D renderer before the first game commit. Open **Showcase** for the moving cameras and character performances. Choose **Watch full race** to follow an AI-driven supermarket race from countdown to podium.

![Seven scooter builds at the supermarket and the mall, plus the starting grid](docs/lineup.webp)

## Technical notes

- The shared 60 Hz simulation advances along closed, bank-free spline paths. Drivers steer laterally, brake, jump, collide and deploy gadgets. The 45 named shortcut lanes widen parts of the circuit and reward precise steering. They stay attached to the main path. Point-to-point uses a separate finish arch partway around a circuit.
- The art uses original stylized models and generated texture atlases. The rigs use procedural animation, shared joint logic and character-specific variations. [BOB](https://github.com/Bndrwe/bob) generates the timing bridge, enamel scooter badge and shopping cart from the scripts in `models/`. To rebuild those GLBs with BOB on your PATH, run `npm run models`. The checked-in GLBs are Meshopt compressed.
- Three.js uses WebGPU where available and WebGL 2 as a fallback. One worker creates a high-dynamic-range lighting panorama. Instanced scenery, culling, lower-detail rivals, pooled particles and dynamic render scale reduce cost. Single-screen WebGL 2 adds a highlight bloom pass on High and above, with optional radial motion blur. Start with Balanced, then try Low on slower machines or for split screen. Rendering has been checked in Chromium software GPU backends. Frame rate on physical Chromebook hardware remains unmeasured.
- IndexedDB stores records, settings, the garage and cup progress locally. Music stays on the device. Spoken commentary is optional and depends on installed English synthesis voices. The game supports local play and has no online matchmaking service.

## Development and publishing

Use Node 22 or newer. Run `npm ci`, `npm test` and `npm run build`. Serve the resulting static directory with `python3 -m http.server 8080 --directory _site`. The source of truth is this repository. The Pages workflow installs the pinned dependencies, runs regression tests and publishes the generated site on a push to main. The repository's Pages source must be GitHub Actions.

Three.js and its addons are MIT licensed. The site includes their license and the Open Font License files for Barlow, Barlow Condensed and Lilita One. The font files are supplied by Fontsource.
