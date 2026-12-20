# Theme pack designs (redesign, 2026-12)

Owner-approved design pictures for the new theme packs. These are **design targets only**: they are
not in the app yet. Build them into the app only when the owner says so.

| Pack | State |
|---|---|
| PK01 Hearts Valentine | **Approved, saved** (2026-12-20) — `pk01/` |
| PK02 Kisses Valentine | **Approved, saved** (2026-12-20) — `pk02/` |
| PK03 Royal Gold | **Approved, saved** (2026-12-20) — `pk03/` |
| PK04 Frozen Ice | **Approved, saved** (2026-12-20) — `pk04/` |
| PK05 Galaxy | **Approved, saved** (2026-12-20) — `pk05/` |
| PK08 Brushed Steel | Boards approved |
| PK09 Black Rose | Waiting for the owner's OK |
| PK06 Wooden Classic, PK07 | Skipped for now |

## PK01 Hearts Valentine (`pk01/`)

1. App theme (Home screen) · 2. Profile ring · 3. Name badge "Sweetheart" · 4. Winner card (Full Housie,
the ticket drawn like the pack ticket) · 5. Housie ticket · 6. Home Run board, tokens, dice ·
7. Colour Rush table + cards · 8. Business board · 9. Draw & Guess paper · 10. Show card back ·
11. Find the Spy card.

Winner celebration: `pk01/celebration/index.html` plays the app's real `PK-hearts` scene
(`app/src/components/celebrations/sim.ts`) over the winner card. Its sound is
`app/assets/sounds/cel_N-VL1.wav` (copy it beside the page as `sound.wav`). The page carries the
scene code inline, built with
`app/node_modules/.bin/esbuild app/src/components/celebrations/sim.ts --bundle --format=iife --global-name=Cel --minify`.

## PK03 Royal Gold (`pk03/`)

Black lacquer and polished gold. The pack symbol is the owner's lion coin (pick 28 from the lion
gallery: swirl mane + calm face, gold relief lit with SVG lighting filters) on a bright gold coin —
used on the Home screen, ring, badge, winner card, Show back, Spy seal, Colour Rush backs, Business
and Home Run. No crowns anywhere (owner). Home screen Create Room, LIVE pill and Daily bonus are
polished gold (not crimson). Same 11 pictures as PK01.

Winner celebration: `pk03/celebration/index.html` (scene `PK-royal`: coin fountains, star burst,
gold glitter) with its own orchestral fanfare `sound.wav` (`scripts/royal4.cjs`: timpani roll +
cymbal swell into a boom and crash, royal trumpet fanfare over choir, horns and strings, golden bells,
grand brass chord).

## PK04 Frozen Ice (`pk04/`)

Arctic night with a soft aurora and falling snow, polished silver frames, clear ice cubes, icicles and
snow caps. Housie numbers stand on a snowman; the pack medallion is a glowing snowflake in a silver
hexagon (ring crest, winner card, Show back, Spy seal). Same 11 pictures as PK01.

Winner celebration: `pk04/celebration/index.html` (scene `PK-ice`: snow, ice-shard burst, sparkling
rings) with its own winter sound `sound.wav` (`scripts/ice1.cjs`: icy wind and celesta chimes, crystal
shatter, sleigh-bell waltz under a celesta melody with strings and choir, harp glissando, shimmering end).

## PK05 Galaxy (`pk05/`)

Deep space with pink and violet nebulae and stars, holographic pink-violet frames. The pack symbol is
a glowing eclipse (Housie numbers, room icons, ring, winner card, Show back, Spy radar); starfield dice.
Same 11 pictures as PK01.

Winner celebration: `pk05/celebration/index.html` (scene `PK-galaxy`: star spiral, star burst, shooting
stars) with its own sound `sound.wav` (`scripts/galaxy2.cjs`: glass-harp twinkles over a warm swell,
shooting-star chimes, a soft bloom on the burst, a music-box lullaby with harp, pads and choir).

## Scripts (`scripts/`)

Node scripts that draw the pictures as SVG and render them with headless Chrome:
`pk01i.cjs` (shared drawing helpers + ticket / Home Run / Business), `pk01all.cjs` (theme, ring,
badge, Show back), `pk01p.cjs` (Draw & Guess, Colour Rush, Spy card), `pk01w.cjs` (winner card).
PK03: `pk03v.cjs` (helpers, lion coin, ticket / Home Run / Business / Draw & Guess), `pk03all.cjs`
(theme, ring, badge, winner card, Colour Rush, Show back, Spy card), `royal4.cjs` (winner sound).
PK04: `pk04v.cjs` (helpers, ticket / Home Run / Business / Draw & Guess), `pk04all.cjs` (the rest),
`ice1.cjs` (winner sound; needs `royal4.cjs` beside it).
PK05: `pk05v.cjs` (helpers, boards), `pk05all.cjs` (the rest), `galaxy2.cjs` (winner sound; needs `royal4.cjs`).
Lion gallery: `lions.cjs`, `lions2.cjs` (+ `lion3.cjs`), `lionsheet4.cjs` (the 30-coin pick sheet).
They write next to themselves; run them from a scratch folder.
