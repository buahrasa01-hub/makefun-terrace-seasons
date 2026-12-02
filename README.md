# Terrace of Seasons

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/buahrasa01-hub/makefun-terrace-seasons/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/buahrasa01-hub/makefun-terrace-seasons/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original, fully offline gardening game for make.fun. The player tends a terraced hillside above a river valley through one four-season year: planting eight invented crops, watering soil, harvesting produce, fulfilling market orders and beating the year-end coin goal. Everything visible is drawn with canvas 2D primitives in JavaScript; sounds are synthesized with WebAudio at runtime. There are no images, fonts, libraries or network requests.

## Play

Run `node serve.ts` and open `http://localhost:8080`, or open `game/index.html` directly in a browser. The internal canvas is 1280×720 and scales to the window.

- **Click a bed** to use the selected seed, watering can or harvest basket. Clicking a ripe crop harvests it even when another tool is selected.
- **1–8** select a seed type; the matching row in the inventory highlights.
- **W** equips the watering can, visibly held in the gardener's hand; **H** equips the harvest basket.
- **SPACE** or **NEXT DAY** advances the calendar. Growth, moisture, weather, pests and order deadlines update together.
- **Click a caterpillar** to remove it before it ruins a bed.
- **SELL / SELL ALL** (or **S**) converts harvested produce into coins. **FILL** completes a market order whose basket requirement is met.
- **M** toggles synthesized sound. **Enter/click** dismisses the title card and, after winter, restarts the year.

The player starts with 28 coins and four of each seed. Seeds can be bought in batches of four from the inventory panel. A year lasts 112 days: 28 days per season.

## Systems

- **Soil Moisture** — each of the 24 beds has its own droplet meter and soil color. Water raises moisture; sun and drought dry it; rain refills it. Crops only gain full growth above 18% moisture and visibly wilt when thirsty.
- **Companion Planting** — named adjacent pairs such as **POLLINATOR PACT** (Sunmelon + Violet Beans), **COOL ROOTS** (Moon Lettuce + Frost Pea), **GOLDEN FIELD** (Golden Rice + Honey Pumpkin) and **LANTERN HEAT** (Ember Pepper + Berry Lantern) sparkle with a heart, a `+1` yield badge and faster growth. Rival pairs such as **SHADE RIVALRY** slow growth instead.
- **Season Calendar** — four chips with day markers and a highlighted current day stay on screen. Season affects palette (spring blossoms, summer lush green, autumn amber, winter snow caps), crop growth rates and weather odds. Frost Pea thrives in winter.
- **Market Orders** — two or three cards request named produce with deadlines and bonus rewards; filling one pays coins and records it in the year goal.
- **Weather & Pests** — sun, cloud, rain, drought and snow change moisture and the scene's particles. Caterpillars appear on planted beds and can be clicked away.
- **Garden Score / Year Goal** — coins earned and orders filled feed a 600-coin valley goal. After winter a year-end report ranks the gardener and offers a restart.

## Crops

Sunmelon, Violet Beans, Ember Pepper, Moon Lettuce, Golden Rice, Berry Lantern, Frost Pea and Honey Pumpkin each have their own price, preferred season, growth time and hand-drawn fruit silhouette. Beds display seed, sprout, leafy, budding and ripe stages simultaneously.

## Screenshot staging

`?shot=start|play|summer|autumn|winter|end` deterministically stages real game state through the same actions and renderer as normal play; `&seed=N` varies the planting pattern. Each staged page sets `window.__shotReady = true` after six rendered frames. `shots.json` lists the intended shots. With no query, the game is a normal playable title-to-year run.

## Source layout

`game/index.html` loads only `game/src/main.js`. ES modules each have one job:

| Module | Responsibility |
| --- | --- |
| `config.js` | Canvas dimensions, palettes, layout rectangles, bed geometry, deterministic helpers |
| `crops.js` | Crop definitions, economics, growth stages and all crop artwork |
| `calendar.js` | Season/day conversion, advancement and growth multipliers |
| `soil.js` | Bed moisture, planting, watering, wilting and daily growth |
| `companions.js` | Named good/bad adjacency rules and yield bonuses |
| `orders.js` | Market order creation, deadlines, fulfillment |
| `weather.js` | Weather types, forecasts, moisture effects and pests |
| `state.js` | Central state and all player actions |
| `audio.js` | Runtime WebAudio sound synthesis |
| `input.js` | Pointer and keyboard translation |
| `art.js` | Scenery, gardener, watering can, weather and particle drawing |
| `render.js` | Per-frame garden scene composition |
| `hud.js` | Calendar, inventory, orders, tool strip and overlays |
| `shots.js` | Deterministic screenshot staging |
| `main.js` | Input wiring and animation loop |

`main.ts` copies `game/` and `screenshots/` into `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes a deterministic `dossier.json` using `vendor/makefun-game.ts`. `serve.ts` is a dependency-free local static server. MIT licensed; see `LICENSE`.
