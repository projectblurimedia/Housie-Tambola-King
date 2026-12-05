# Game rules (as implemented)

## Rooms
- **Create** or **Join** (6-letter code). **Public** rooms are listed for anyone; **Private** need the code.
- **Joining needs the host to accept.** The player waits on a "waiting for host" screen; the host sees requests in the Players tab. Accepted during a running game → watches it and plays from the next game.
- **Normal**: one game; the host can tap *Play Again* for another round with the same people.
- **Series**: games back to back; the next lobby opens automatically. Number of games is off by default (no limit — host taps **End series**); when switched on, 2–50 games.
- Host sets max players (2–100). Numbers only start when **at least 2 players** (host + 1) have tickets.
- If the host leaves, the room passes to the next member; the host can end the room any time.

## Lobby steps (every game)
1. **Players** — people join; the host taps **Next: take tickets** once at least 2 players are in.
2. **Tickets** — everyone picks their tickets; the host's **Next: set prizes & play** unlocks when every player has tickets.
3. **Prizes & ready** — the host sets this game's prizes and amounts; every player with tickets taps **I'm ready for this game**; once everyone is ready the host taps **Start the game** (the host can still edit the prizes until then). Anyone not ready is listed for the host, who can remove them.
A series' next game starts again at step 1.

## Tickets & pot (casual ₹ — no real money)
- Before **every** game each player chooses **1–4 tickets**, confirmed once — it can't be changed for that game (no re-rolling tickets).
- Pot = tickets taken × ticket price.
- Prizes are **not** chosen at room creation. Before every game the host opens the prize setup (step 3): every Fast 3/5/7, line and column has its own switch (Full Housie always on) and an amount; amounts must add up exactly to the pot. Auto split suggests amounts.

## Ticket
3 rows × 9 columns, 15 numbers: **5 per row and 5 per column group** (columns 1–3, 4–6, 7–9). Column 1 = 1–9, column 2 = 10–19 … column 9 = 80–90.

## Prizes (host turns each on/off; Full Housie always on)
| Prize | Pattern |
|---|---|
| Fast 3 / Fast 5 / Fast 7 | any 3 / 5 / 7 numbers struck |
| First / Second / Third Line | all numbers of that row |
| Left / Center / Right Column | all numbers in columns 1–3 / 4–6 / 7–9 |
| Full Housie | all 15 numbers |

## Room options
- **Claim rule** — two options:
  - **Normal** (default): when someone claims, the number header on every phone is replaced (with a sound) by "X claimed Fast 5 — check your tickets" and a countdown (the host's check time, − / + in 5 s steps up to 60 s; 0 = **until everyone is ready**, the default for new rooms). Players can strike numbers they missed meanwhile. A player whose ticket had the prize complete on an earlier number (claimed late) still shares it during the check; **I have it too!** strikes the winning numbers and claims and an **I have it too!** button. Anyone whose ticket completed the same prize on the same number joins the win (split equally). Then the winner is announced (7 s pause).
    - **Late claim** (Normal only; host sets 0–90 numbers with − / +, new rooms default to 2 (0 = off), `rooms.late_claim_calls`). With K > 0, during the check a player whose ticket completed the prize on an **earlier** number than the current winner's, and who claims within K numbers of completing it, **takes the prize** (the later finisher loses it; others who finished on that same earlier number still share). Finished earlier but more than K numbers before the claim → too late. Example, K = 1: A completes Fast 5 on the 20th number and doesn't claim; on the 21st B completes and claims; A claims during the check → A wins alone. Works for every prize. With 0 the old behaviour stays: a late earlier finisher shares.
  - During a check every player taps **I have it too!** (claims only what their own strikes complete — nothing is struck for them; if their ticket has it but numbers aren't struck yet they're asked to strike them first; other prizes completed on the same or an earlier number are claimed too) or **Checked**; the check ends early once everyone has, and the host sees who hasn't (can remove them or continue).
  - **Fastest finger**: the first claim wins it alone — no sharing.
  - **Auto**: the app strikes every called number itself (no hints, no tapping); the server awards each prize to everyone who completed it on the same number (shared).
- **Last check**: after number 90 the game doesn't end at once — everyone gets a final check to claim (≥15 s, or until all ready).
  (Fair play was removed on 2026-11-18; old fair rooms became Normal.)
- **Room settings**: everyone sees them in the lobby; the host can edit them (name, rule, check time, price, max players, public/private, auto hint, chat) until the game starts — the ticket price only until tickets are taken.
- **Auto hint** (off by default; not used with Auto) has two kinds: *Until the next number* (only the newest number glows) or *Until struck* (every called number glows until struck). Off = no rings at all. (in the player's hint colour); players still tap to strike. Nothing is marked automatically.
- **Room chat** (host's choice, on by default): floating chat button; each player can mute anyone for themselves. Voice chat is planned (needs a voice provider + a new app build).
- Default calling speed 3 s (set in game, 1–10 s). During a game the host has an on-screen **pause/play** button and can change the speed in settings; every phone gets a message when the speed changes or the game is paused/resumed. Voice, sounds and ticket style (ready-made looks, ticket / strike / hint colours) are set only in Profile.
- Numbers pause for 8 s after a prize is won (7 s after a checked claim) so everyone sees the winner announcement.
- The host can remove a player from the room.

## Calling, striking, winning
- Numbers 1–90 in a secure random order fixed on the server at start; every phone speaks each number.
- Players **tap called numbers to strike them**; tapping a number not called yet just wiggles (no message).
- The moment a player's strikes complete a prize, the app claims it; the server verifies against the numbers it called.
- **First claim wins.** Anyone else who completed the same prize on the **same called number** and claims before the next number is called **shares it equally**.
- Every phone shows the winner announcement: name, prize, the winning numbers, amount (or "each" when split). Prizes won on the same number (e.g. Third Line + Full Housie) appear together on one card.
- Each kind of prize has its own sound (fast / line / column / Full Housie); when several are won together one sound plays — Full Housie's if it is one of them.
- Game ends when Full Housie is settled or all 90 numbers are called; prizes nobody claimed are *unclaimed*.

## Phone settings
Vibration is off by default (Profile or the in-game gear turns it on). The in-game gear also has prize sounds and strike sound; the host also sets the calling speed there.

## Standings
Players are their phone number: leaving and rejoining a room continues their totals. The Standings tab also shows a game-by-game table (each player's +/− per game, "–" if they didn't play) with totals.

Saved per room: games played, tickets (₹ spent), wins, ₹ won, net, and every win (game no., prize, numbers).

## Party games (points only, no coins or money)
**Find Seeta** (3–15 players): each round roles are dealt at random from Ram, Seeta, Lakshmana 800, Bharatha 700, Shatrughna 600, Anjaneya 500, Sugreeva 450, Vibhishana 400, Jambavantha 350, Angada 300, Nala 250, Neela 200, Dasaratha 150, Janaka 100, Guha 50 (first n roles). Ram is revealed and guesses Seeta within 60 s (else a random guess). Right → Ram 1000, Seeta 0; wrong → Seeta 1000, Ram 0. Others always get their role's points.

**Show** (3–10 players): n colours × 4 cards, shuffled, 4 each (nobody starts with four of a kind). Each turn (20 s, else a random card) everyone picks one card; when all have picked, every picked card goes to the next seat at once (into the slot the receiver gave away). Four of one kind → SHOW (only with four of a kind): that player takes the next place and leaves the circle; the rest keep passing among themselves (the cards left are exactly four of each remaining kind) until one is left, who takes the last place. A player holding four of a kind when the timer ends is shown for them. Points: (n − place) × 100, so the last one gets 0. Every finished game is saved in each player's Your games (party_history) for the room clean-up days; a player can remove it from their own list.

Both: host picks 3–20 rounds; 9 s reveal between rounds; join by code / link without approval; host starts with 3+; fewer than 3 players left ends the game; host can play again.

**Draw & Guess** (2–12, host sets max players, 1–10 rounds, 30–180 s to draw, 0–5 hint letters, 1–5 word choices): every round each player draws once (seat order). The drawer picks a word (15 s, else one is picked) — the word lives in party_games.secret; the drawer and those who guessed it get it in party_secrets.role. The drawing goes through the server: the drawer sends batches of steps every 100 ms and at once when a line ends (draw_push, 5 s time limit then sent again; repeats are harmless: line pieces with their index, fills, undo, clear; 0–1000 coordinates), saved in draw_ops in order and broadcast as "strokes" on party:<game>; a phone that missed a batch (prev ≠ its last) or joins late fetches the rest, and every second (unless live batches arrive in order) asks draw_sync, which also returns the server's turn / phase so a phone that missed a turn change reloads the game; a batch for a newer turn reloads it at once; every call is tied to its turn and has a time limit, so a hung call never stops a phone; a new turn clears the old drawing on the server (_draw_turn). Guesses must be the exact word (case and spaces at the ends do not matter; "candle." is not right — one character off = "close"); right = 200 / 160 / 130 / 110 / 100 by order + up to 200 for the time left, the drawer 40 + up to 60 per right guess (also by time left); one letter off (4+ letters) = "close" (you see your guess, everyone sees that you are very close); wrong guesses show in everyone's feed. Hint letters appear at even times through the turn (never the last hidden one). Everyone guessed or time up → the word is shown 6 s → next turn. Most points after the last turn wins.

**Business** (2–6, host sets max players, map World (8 countries of 3 cities, 2 at the ends) / Pairs (11 of 2) / Big Four (6 of 4, the last two 3) / Sides (India, Japan, UK, USA — one a side; server _biz_board(map)), every player has one of 10 colours (a face token; random free one, change it from the header), Auction on/off (default on), starting cash 1000–3000, round limit 15 / 25 / 40 / none, Taxes go to Vacation on/off, Rent while in prison on/off, Mortgage on/off (default on; off = places are sold back to the bank for ½ instead), Randomize order on/off (options.shuffle, default on = random first roller and order; off = the order players joined), Even build on/off (options.evenBuild, default on for new games = a city goes up only when no other city of its country is lower and comes down only when none is higher — BUILD_EVENLY / SELL_EVENLY; off = any city of an owned country up to level 5 as you like), no round limit on new games (maxRounds 0 = play till one player is left; old games keep theirs), board look Neon squares / Gold lines (options.board grout / gold)): a 40-tile board, 10 a side, START top-left then clockwise (8 countries of 2–3 cities = 22 cities, an airport in the middle of each side, Power + Water Company, 3 treasures, 3 surprises, Earnings tax 10 % of cash, Premium tax 75, In Prison (10), Vacation (20), Go to prison (30); app/src/game/engine/biz.ts = server _biz_board). Roll two dice (30 s; a missed roll is rolled for you but counts — 3 missed rolls = out); passing START +200, landing exactly on START +300; land on an unowned place → buy or skip (30 s); with Auction on a skipped place goes to auction: everyone still in may bid (more than the top bid, up to their cash) for 15 s, each bid adds 4 s, the top bid buys it (everyone sees who leads and the last bids); someone else's → rent (city base, ×2 with the whole country, then 5 house levels up to a hotel; airports 50 × how many the owner has; companies dice × 5, × 10 with both; with "Rent while in prison" off an owner in prison gets nothing); taxes and fees (cards, bail) wait on Vacation when that option is on and whoever lands there takes the pot; treasures = money (8 cards incl. ₹20 from every player), surprises = trips (START, prison, back 3, next airport, a random city, next company) or money, or **property tax** (₹25 for every place you own + ₹50 for every house level — hurts the big owners); every amount (rents, taxes, mortgage, sale) is rounded by _biz_nice / bizNice: under 100 to the nearest 5, otherwise to the nearest 10; landing on Vacation also sits out your next 2 turns (state.vac[uid], logged vacskip); prison: pay ₹50 before rolling or roll for a double, 3 tries then pay and go. Going to prison, staying in prison after a roll and landing on Vacation end the turn by themselves after 3 s (state.autoEnd = the turn number; no roll again after a double, no End turn tap). On your turn (up to 120 s): build / sell houses, mortgage (½) / pay back (55 %), trade with anyone (one open offer; places without houses + cash). With 3+ players still in, the others can vote a player out (all of them). Out = bankrupt, idle, voted out or left: their places go back to the bank; they stay to watch and chat. Last one left wins, or the richest (cash + places + houses) when the rounds run out.

**Show categories**: the host picks Colours (default), Fruits, Animals, Flowers, Sweets, Vehicles, or their own category (3–10 items with an emoji each, saved on their phone); card n of the deal shows item n.

**Snakes & Ladders** (2–10): the host picks a level and one of its 5 fixed boards — 15 in all (_snl_boards / SNL_BOARDS, options.board 0–14): easy 4 snakes · 8 ladders, medium 6 · 6, hard 9 snakes · 4 ladders; snakes and ladders are spread over both halves of every board. Layout 1 of each level (the default) has a giant snake from 99 down to 1. Every board: upright ladders, one long snake (6+ rows) and one long ladder (5+ rows), two big snakes, no shared ends, no ladder above 96. Everyone starts off the board; a 1 brings a pawn onto square 1. A 1–6 die; over 100 = stay; a 6 rolls again (max 3 in a row) — but not for a player still waiting for a 1, and not when the 6 goes past 100 (the pawn did not move; 20261224000001); first to 100 wins. 20 s per turn, then the server rolls (3 such turns = out).

**Ashta Chamma** (2–4): 5×5 board, 4 pawns each, 4 tamarind seeds: n up = n, none up = 8. A pawn comes in on its start square only with 4 (Chamma) or 8 (Ashta); an 8 brings one or two waiting pawns in (player chooses). Two or three of my pawns on one plain square are a pair / triple: they move together, only on a throw their number divides, throw ÷ n squares; on a safe square the player may move one or the group. A group can only be cut by an equal group. A game can be a series of 2–10 games: most wins takes it. Pawns go round the outer ring anticlockwise; only after its player has cut an opponent may a pawn enter the inner ring (clockwise) and the centre — until then it keeps circling. Safe (✕): the four start squares and the centre. Landing on an opponent elsewhere sends it home. 4, 8 or a cut throws again. All 4 pawns in the centre wins. 20 s to throw / move, then the server does it (furthest pawn that can move). The app moves a pawn for you when only one move is possible (all legal pawns on the same square). A cut compares the whole group on the landing square: my pawns already there join the ones that arrive (a pair there + 1 arriving = 3), and only an equal group cuts.

**Party coins**: the host may set an entry (0–10,000 play coins). Everyone pays it when the game starts; the winner takes the pot (winners / a team split it equally; card games: top score, ties split). The host ending a game mid-play refunds everyone; a player who leaves forfeits their entry.

**3 chances (board games)**: every time the server has to play a turn for someone (20 s passed) they lose a chance; on the 3rd they are out. The last player (or team) left wins.

**Ashta Chamma options** (at create): pawns start outside (enter on 4 / 8) or all on their start square; inner safe squares = the 4 inner corners or the 4 inner squares straight in from each start (start squares and the centre are always safe); teams (exactly 4 players, opposite sides together, no cutting a partner, the team wins when both are home); cut needed before the inner ring (on by default).
