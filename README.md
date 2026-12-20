# TIDAL WING — Rescue over the Coral Atolls

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/azkamahvin88/tidal-wing-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/azkamahvin88/tidal-wing-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

Fly **TW-01**, a red-and-white rescue seaplane, over a bright coral archipelago:
turquoise sea, sand-rimmed atolls, a stilt village, a striped lighthouse, sailboats,
and Mount Tidal smoking on the horizon. Thread glowing gold rings, parachute supply
crates into Kala Village, land on the rescue lagoon to pick up a swimmer, ride storm
gusts and a volcano thermal, fly formation with a yellow wingman, and grease the
final dawn landing at Home Strip.

![Tidal Wing cover: rescue seaplane chasing a gold ring over the atolls](screenshots/1-cover.jpg)

## Play

No build step, no network, no dependencies. Serve the `game/` folder with any static
server, or use the bundled one (Node 22):

```sh
node serve.ts
# open http://localhost:8080
```

Screenshot poses of the real game: `?shot=cover`, `?shot=cockpit`, `?shot=ring`,
`?shot=landing`.

## Controls

| Key | Action |
| --- | --- |
| `W` / `S` (or Shift / Ctrl, mouse wheel) | Throttle up / down |
| `↑` `↓` | Push / pull the nose |
| `←` `→` or `A` / `D` | Bank left / right |
| `F` | Flaps (slower stall, more drag) |
| `G` | Floats up / down |
| `SPACE` | Drop a parachute supply crate |
| `C` | Chase / cockpit camera |
| `M` | Mouse steering on / off |
| `P` | Pause |
| `R` | Restart sortie |
| `1`–`9`, `Enter` | Pick and launch a sortie from the menu |

## The nine sorties

**Chapter 1 · First Wings** — Ring Run, Supply Drop, Lagoon Rescue.
**Chapter 2 · Hard Weather** — Storm Run (real gusts), Lantern Run at dusk,
Volcano Thermal climb to 2,400 ft.
**Chapter 3 · The Long Rescue** — Escort formation flying, Precision Landing on
Home Strip, and the Final Dawn Run that combines rings, a drop and a landing.

Every sortie scores rings, crates, rescues and landing quality, awards 1–3 stars,
and pays refit points you can spend in the hangar on **engine, wing, floats and
tank** upgrades. Progress persists in `localStorage`.

## Flight model

Throttle against drag, banked turns, lift and a proper stall break with warning,
flap drag, wind drift and storm gusts, fuel burn (dry tanks glide), hull damage
from hard arrivals, float spray at low altitude, thermal lift over the volcano,
and landing grades judged on speed, sink rate, bank and runway alignment.
Procedural WebAudio provides the engine hum, wind, ring chimes, splashes and
warnings — no audio files.

## Instruments

Big ALT / SPD / HDG readouts, vertical-speed tape, compass strip with a target
diamond, atoll minimap with rings and runway, attitude ball, and lit throttle /
fuel / hull gauges. The cockpit camera adds a six-gauge panel, a moving yoke and a
throttle quadrant.

![Cockpit approach to Home Strip](screenshots/2-cockpit-approach.jpg)
![Banking through a ring over Kala Village with a supply crate falling](screenshots/3-ring-rescue.jpg)
![Dawn landing at Home Strip](screenshots/4-landing-dusk.jpg)

## Source layout

One job per file under `game/src/`:

- `sky-and-sea.js` — palettes, sun, cumulus, sparkling sea, birds, rain, lanterns
- `terrain-atolls.js` — projection, islands, volcano, lighthouse, village, runway, rings
- `seaplane-model.js` — the shaded vector seaplane, prop blur, floats, spray, cockpit frame
- `flight-physics.js` — throttle, lift, stall, wind, fuel, damage, cargo, landing grades
- `missions-sorties.js` — nine sorties, chapters, refits, scoring
- `hud-instruments.js` — flight data, gauges, banners, menus, debriefs
- `minimap-compass.js` — compass strip and atoll minimap
- `audio-engine.js` — procedural WebAudio engine, wind and effects
- `input-controls.js` — keyboard and mouse
- `game-loop.js` — boot, state, scene composition, frame loop, screenshot poses

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with the
vendored make.fun library in `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
