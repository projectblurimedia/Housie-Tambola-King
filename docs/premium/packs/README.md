# Theme pack designs (redesign, 2026-12)

Owner-approved design pictures for the new theme packs. These are **design targets only**: they are
not in the app yet. Build them into the app only when the owner says so.

| Pack | State |
|---|---|
| PK01 Hearts Valentine | **Approved, saved** (2026-12-20) — `pk01/` |
| PK02 Kisses Valentine | Ticket, Home Run, Business, Draw & Guess approved; rest in progress |
| PK03 Royal Gold, PK04 Frozen Ice, PK05 Galaxy, PK08 Brushed Steel | Boards approved |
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

## Scripts (`scripts/`)

Node scripts that draw the pictures as SVG and render them with headless Chrome:
`pk01i.cjs` (shared drawing helpers + ticket / Home Run / Business), `pk01all.cjs` (theme, ring,
badge, Show back), `pk01p.cjs` (Draw & Guess, Colour Rush, Spy card), `pk01w.cjs` (winner card).
They write next to themselves; run them from a scratch folder.
