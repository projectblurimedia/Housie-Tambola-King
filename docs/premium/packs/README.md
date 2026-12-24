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
| PK07 Black Diamond | **Approved, saved** (2026-12-20) — `pk07/` (replaces Obsidian Glass / Amethyst) |
| PK08 Brushed Steel | **Approved, saved** (2026-12-20) — `pk08/` |
| PK09 Black Rose | **Approved, saved** (2026-12-20) — `pk09/` |
| PK06 Wooden Classic | Skipped for now (rejected again 2026-12-20) |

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

## PK07 Black Diamond (`pk07/`)

Jet-black velvet with scattered diamond sparkles (not the grey steel look of PK08), bright polished
platinum frames. The pack symbol is a round brilliant-cut diamond in a platinum setting (Housie numbers,
room icons, ring, winner card, Show back, Spy seal). Home Run: cut ruby / emerald / sapphire / topaz yards
and home paths, white diamond-crystal path squares, gemstone pawns, black dice with diamond pips.
Colour Rush: black velvet cards with a glowing gem-colour edge and a cut gem holding the number, a black
velvet table ringed with diamonds. Same 11 pictures as PK01.

Winner celebration: `pk07/celebration/index.html` — its own canvas scene (not an app scene yet): four
crystal glints, light gathering, a white flash at 2.4 s with cut-crystal shards bursting out under turning
light beams, glitter rain, and a star flare at 6.2 s. Sound `sound.wav` (`scripts/diamond1.cjs`: crystal
glints over a cool swell, a cascade of crystal chimes on the flash, a glass-harp theme over harp and soft
choir, one clear diamond ting). Add `?t=3` to the page URL to jump to a moment.

## PK08 Brushed Steel (`pk08/`)

Luxury-watch look: brushed stainless steel, carbon fibre, hex bolts and amber lume. Pack symbol: a cut
citrine in polished claws inside a mirror-polished steel and black ceramic medal. Profile ring: black
ceramic diver bezel (engraved minute marks and 10–50) in a polished rim, the citrine medal on top between
small steel feather wings, citrines at both sides and one hanging below (ring 12 of the 20 options).
Housie strikes: polished hex nut with a carbon fibre centre and a glowing amber number. Business keeps the
big steel watch face in the middle (approved board). Winner celebration `celebration/`: the second hand
sweeps a full turn round the medal lighting amber ticks (0.25–2.35 s), a flare and ring of light at twelve,
the dial pulses on every beat (128 bpm), amber embers and light sweeps, last hit 6.57 s, chime 6.9 s.
Sound `sound.wav` (`scripts/pk08/steel3.cjs`: clicks speeding up and a metal riser, a braam hit, a
driving beat with synth bass, plucks and a soaring lead in D, a last hit and a chime).

## PK09 Black Rose (`pk09/`)

Black velvet damask, crimson and polished gold, no green anywhere. Pack symbol: rose 41 of the 50-rose
sheet — two closed dark-red roses (one gold-edged, one velvet) on crossed gold stems with two gold
leaves. Housie strikes: a single gold-edged closed rose (same drawing) under each number. Profile ring:
gold rim, black damask band with a gold vine, rubies, the rose pair in a gold medal between gold leaf
wings, a small rose pair hanging below. Winner celebration `celebration/`: crimson petals swirl in to the
medal while a harp climbs, the rose blooms at 2.2 s (warm hit, gold ring of light), petals scatter and
drift down, waltz pulses every bar, light sweeps, last chord + star at 6.1 s. Sound `sound.wav`
(`scripts/pk09/rose9.cjs`: harp glissando, string waltz in A minor ending in A major, celesta theme).

## Scripts (`scripts/`)

Node scripts that draw the pictures as SVG and render them with headless Chrome:
`pk01i.cjs` (shared drawing helpers + ticket / Home Run / Business), `pk01all.cjs` (theme, ring,
badge, Show back), `pk01p.cjs` (Draw & Guess, Colour Rush, Spy card), `pk01w.cjs` (winner card).
PK03: `pk03v.cjs` (helpers, lion coin, ticket / Home Run / Business / Draw & Guess), `pk03all.cjs`
(theme, ring, badge, winner card, Colour Rush, Show back, Spy card), `royal4.cjs` (winner sound).
PK04: `pk04v.cjs` (helpers, ticket / Home Run / Business / Draw & Guess), `pk04all.cjs` (the rest),
`ice1.cjs` (winner sound; needs `royal4.cjs` beside it).
PK05: `pk05v.cjs` (helpers, boards), `pk05all.cjs` (the rest), `galaxy2.cjs` (winner sound; needs `royal4.cjs`).
PK07: `pk07d.cjs` (all 11 pictures in one file), `diamond1.cjs` (winner sound; needs `royal4.cjs`).
PK08: `pk08/` — `pk08v.cjs` (boards), `pk08all.cjs` (all 11 pictures; loads `pk08v.cjs`, `gal.cjs` and `rings20.cjs` from beside it — keep them in `scratchpad/` and `scratchpad/g8b/` layout), `gal.cjs` (symbol and strike options), `rings20.cjs` (20 ring designs + the pack symbol), `steel3.cjs` (winner sound; needs `royal4.cjs`).
PK09: `pk09/` — `pk09v.cjs` (boards), `pk09all.cjs` (all 11 pictures; loads `rosepair.cjs`, which loads `rose50/roses.cjs`), `rose9.cjs` (sound), `rose50/gen2.cjs` (the 50-rose sheet).
Lion gallery: `lions.cjs`, `lions2.cjs` (+ `lion3.cjs`), `lionsheet4.cjs` (the 30-coin pick sheet).
They write next to themselves; run them from a scratch folder.

## New 8 packs (draft, 2026-12-24 — not in the app yet)
Candidates to replace Black Rose: 18 Masquerade, 14 Sakura, 15 Rose Gold Luxe, 21 Pure Black, 8 Molten Lava, 9 Deep Glow, 6 Neon, 16 Thunder Storm (Diwali and Peacock dropped by the owner, 2026-12-24).
Drawings (SVG) and winner sounds (WAV) in `new9/` as `n{no}_{item}`; scripts in `scripts/new9/` (packs.cjs draws, sounds*.cjs make the sounds, page.cjs builds the gallery).
Gallery: https://claude.ai/artifact/5zVij5VVTBLDeBC3hQmEGc (round 12: Pure Black = pick 21A with symbol B38 onyx black rose and a new black-tie winner sound (sounds4.cjs); struck ticket numbers small and quiet so the symbol leads; Rose Gold Luxe champagne rose gold on plum; Thunder Storm sound = option C "Calm after the storm" (sounds5.cjs); struck numbers soft faded white). FINAL (2026-12-24): Rose Gold Luxe symbol R34 copper & ruby butterfly (scripts/new9/rosegold.js, R01–R50).. Pure Black symbols B01–B100: scripts/new9/noir.js. Symbols picked from the 200-symbol gallery (https://claude.ai/artifact/B7ysjmMYgR6FR5q7SrJDns, scripts/new9/sym50.cjs): Diwali D147, Molten Lava F04 (crimson ember theme), Peacock P41, Deep Glow O51. Owner still to pick which packs go into the app.
