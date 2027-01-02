# API (Supabase RPCs & Edge Functions)

All calls go through `supabase-js` with the user's JWT. Errors are raised as a bare code in `error.message` (e.g. `ROOM_FULL`); the app maps codes via `app/src/localization/*.json → errors.*`.

## Login (`anon`)
| RPC | Args | Returns | Errors |
|---|---|---|---|

Testing phase only: no proof of owning the number. Replace with SMS OTP before launch.

## Player RPCs (`authenticated`)
| RPC | Args | Returns | Errors |
|---|---|---|---|
| `get_me` | – | profile + stats | `PROFILE_NOT_FOUND` |
| `update_my_profile` | `p_display_name?, p_avatar_key? (a1…a50), p_language?` | `get_me` | `INVALID_DISPLAY_NAME`, `INVALID_AVATAR`, `NAME_CHANGE_TOO_SOON` (name once per 24 h) |
| `admin_set_premium_preview` | `p_user, p_on` | `{premiumPreview}` | `FORBIDDEN` (admin only), `PROFILE_NOT_FOUND` — lets a player use every premium look (get_me.premiumPreview) without admin site rights |
| `set_my_frame` | `p_frame` (F01 … F32, theme-pack rings F40–F53, null = none) | `get_me` | `FORBIDDEN` (admin or premium-preview players only for now), `INVALID_FRAME` — the ring is stored with the avatar ("a5|F01"); every avatarKey a client receives may carry it, update_my_profile keeps it |
| `set_my_badge` | `p_badge` (G03 … G20 — no G01 / G02 —, theme-pack badges G40–G53, null = none) | `get_me` | `FORBIDDEN` (admin or premium-preview players only for now), `INVALID_BADGE` — the name badge is stored with the avatar ("a5|F01|G03": photo, optional ring, optional badge); set_my_frame and update_my_profile keep it |
| `set_my_card_back` | `p_code` (Show card back K01 … K22 or a theme pack PK01 … PK14, null = none) | `get_me` | `FORBIDDEN` (admin / premium preview only), `INVALID_CARD_BACK` — stored at the end of the avatar ("a5|F01|G03|BK05"), so every player sees my back on the Show table; set_my_frame / set_my_badge / update_my_profile keep it |
| `delete_my_account` | – | – | – |
| `phone_register` | `p_phone, p_name, p_pin (4 digits)` (anon) — new account, or sets the PIN of an old no-PIN account | `{email, password}` one-time sign-in credentials | `INVALID_PHONE`, `INVALID_DISPLAY_NAME`, `INVALID_PIN`, `PHONE_TAKEN`, `ACCOUNT_BANNED`  Since 2026-12-26 it only sets a PIN on an existing account; a new number raises NEW_SIGNUP_GOOGLE (sign up with Google). |
| `pin_login` | `p_phone, p_pin` (anon) | `{email, password}` or `{error: WRONG_PIN, attemptsLeft}` / `{error: PIN_LOCKED, lockedUntil}` / `{error: ACCOUNT_NOT_FOUND}` / `{error: PIN_NOT_SET}` (5 wrong → 15 min lock) | `INVALID_PHONE`, `INVALID_PIN`, `ACCOUNT_BANNED`  Since 2026-12-26 refuses every number (PIN_LOGIN_REMOVED). |
| `report_crash` | `p_message, p_stack?, p_fatal?, p_source (js/boundary/promise), p_screen?, p_app_version?, p_update_id?, p_platform?, p_os_version?` (anon + authenticated; 20/h per player) | – | – |
| `admin_list_crashes` | `p_limit, p_offset` (admin) | `{total, last24h, rows[]}` | `NOT_ADMIN` |
| `create_room` | `p_title, p_kind (normal/series), p_visibility (public/private), p_max_players, p_ticket_price, p_call_interval_seconds, p_series_length, p_prizes {prize: ₹}, p_claim_mode ('fastest' | 'fair' = Auto), p_auto_mark (= auto hint), p_check_claims (true = Normal rule, false = Fastest finger), p_chat_enabled (default true), p_check_seconds (5–60, default 10)` | `{roomId, code}` | `INVALID_PRIZES`, `INVALID_TICKET_PRICE`, `INVALID_MAX_PLAYERS`, `INVALID_SERIES_LENGTH`, `TOO_MANY_OPEN_ROOMS` |
| `join_room_by_code` | `p_code` | `{roomId, status: member/pending}` (public room = in at once; private = host must accept) | `ROOM_NOT_FOUND`, `ROOM_FULL`, `ROOM_ENDED` |
| `join_public_room` | `p_room` | same | same |
| `my_join_status` | `p_room` | `{status: member/pending/rejected/none, title, code, hostName}` | – |
| `respond_join_request` | `p_room, p_user, p_accept` (host) | – | `NOT_HOST`, `REQUEST_NOT_FOUND`, `ROOM_FULL` |
| `leave_room` / `end_room` / `play_again` | `p_room` | – | `NOT_HOST`, `ROOM_STILL_PLAYING` |
| `open_tickets` | `p_game` (host) — lobby step 1 → 2 | – | `NOT_HOST`, `NEED_TWO_PLAYERS`, `GAME_ALREADY_STARTED` |
| `set_my_tickets` | `p_game, p_count (1–4)`, once per game, only after `open_tickets` | my tickets | `INVALID_TICKET_COUNT`, `TICKETS_ALREADY_CHOSEN`, `TICKETS_NOT_OPEN`, `GAME_ALREADY_STARTED`, `NOT_IN_ROOM` |
| `set_game_prizes` | `p_game, p_amounts {prize: ₹}` (host) — the keys ARE this game's prize set (Full Housie required); becomes the room default | – | `PRIZES_MUST_EQUAL_POT`, `INVALID_PRIZES`, `NOT_HOST` |
| `start_game` | `p_game` (host; ready step, everyone ready) | – | `NOT_ALL_READY`, `NOT_HOST`, `GAME_ALREADY_STARTED` |
| `set_game_paused` | `p_game, p_paused` (host) | – | `NOT_HOST`, `GAME_NOT_RUNNING` |
| `set_call_speed` | `p_room, p_seconds (1–20)` (host) | – | `NOT_HOST`, `INVALID_SPEED` |
| `remove_member` | `p_room, p_user` (host) | – | `NOT_HOST`, `CANNOT_REMOVE_SELF` |
| `transfer_host` | `p_room, p_user` (host) | – (chat line kind `host`, broadcast `host {hostId, name}`) | `NOT_HOST`, `ROOM_ENDED`, `NOT_A_MEMBER` |
| `claim_prize` | `p_ticket, p_prize` | `{result: won/shared/too_late/already_claimed/already_yours/not_complete}` | `GAME_NOT_RUNNING`, `TOO_MANY_CLAIMS` |
| `update_room_settings` | `p_room, p_title, p_visibility, p_max_players, p_ticket_price, p_check_claims, p_check_seconds, p_auto_mark, p_chat_enabled, p_claim_mode?` (host, lobby only; broadcasts `room_settings`) | – | `NOT_HOST`, `GAME_ALREADY_STARTED`, `PRICE_LOCKED`, `INVALID_MAX_PLAYERS`, `INVALID_TICKET_PRICE` |
| `open_ready` | `p_game` (host, tickets step; after `set_game_prizes`) — step 3 | – | `NOT_HOST`, `TICKETS_NOT_OPEN`, `NEED_TWO_PLAYERS` |
| `set_ready` | `p_game` — the host can start once every ticket holder is ready | – | `NOT_READY_STEP`, `NO_TICKETS` |
| `check_done` | `p_game` — "checked" in the current check round | – | `NO_TICKETS` |
| `set_hint_mode` | `p_room, p_mode ('next'/'struck')` (host) | – | `NOT_HOST`, `INVALID_HINT_MODE` |
| `set_series_length` | `p_room, p_len (0 = no limit, else 2–50 and ≥ the game in the lobby)` (host, series rooms, lobby only; broadcasts `room_settings`) | – | `NOT_HOST`, `NOT_A_SERIES`, `GAME_ALREADY_STARTED`, `INVALID_SERIES_LENGTH` |
| `request_pause` | `p_game` (member; running, not paused; once per 30 s) — broadcasts `pause_request {gameId, userId, name}` for the host | – | `NOT_IN_ROOM`, `GAME_NOT_RUNNING`, `PAUSE_ASKED_RECENTLY` |
| `hide_room` | `p_room` — remove an ended / left room from My rooms (hidden_rooms) | – | `ROOM_STILL_OPEN` |
| `get_chat` | `p_room` — messages since I (last) joined, with `kind` user / join / leave (join/leave lines are written by a trigger on room_members) | messages | `NOT_IN_ROOM` |
| `set_stake_mode` | `p_room, p_mode (free / coins / amount)` (host, lobby, before tickets) | – | `NOT_HOST`, `INVALID_STAKE_MODE`, `GAME_ALREADY_STARTED`, `PRICE_LOCKED` |
| `set_max_tickets` | `p_room, p_max (1–10)` (host, lobby) | – | `NOT_HOST`, `INVALID_TICKET_COUNT`, `GAME_ALREADY_STARTED` |
| `set_my_tickets` | `p_game, p_count (1..rooms.max_tickets)` — each ticket shares as few numbers as possible with my other tickets (none for the first 5: `_pick_ticket` fits the layout into the unused numbers, then picks the least-used numbers of each column; no empty columns); coins rooms take ticket_price coins per ticket | tickets | `INVALID_TICKET_COUNT`, `NOT_ENOUGH_COINS`, … |
| `tell_host` | `p_room, p_text` (member; 1 per 15 s) — broadcast `player_issue` to the host | – | `NOT_IN_ROOM`, `INVALID_MESSAGE`, `CHAT_TOO_FAST` |
| `mark_chat_read` / `get_chat_reads` | `p_room, p_last_id` / `p_room` — read receipts (broadcast `chat_read`) | – / `[{userId, lastReadId}]` | `NOT_IN_ROOM` |
| `chat_typing` | `p_room` — broadcast `typing` (nothing stored) | – | – |
| `delete_chat_message` | `p_id` (own message or ticket picture) — broadcast `chat_deleted` | – | `NOT_YOUR_MESSAGE` |
| `share_tickets` | `p_game, p_marks ({ ticketId: [struck numbers] }), p_look ({set, theme, strike, shape}, optional)` — Housie camera: my tickets in that game to the room chat (kind `tickets`, data `{gameNo, tickets: [{serial, cells, marks}], look?}` — look = the sender's ticket look, so every phone draws the picture in it; numbers from the server's rows, marks kept only if on the ticket); deleted when the room ends (trigger) | message (also broadcast `chat`) | `CHAT_OFF`, `CHAT_TOO_FAST`, `NO_TICKETS`, `NOT_IN_ROOM`, `GAME_NOT_FOUND` |
| `get_my_coin_ledger` | `p_limit` | `[{delta, reason, roomTitle, at}]` | – |
| `admin_adjust_coins` | `p_user, p_delta, p_note` (admin; never below 0; audit-logged) | new balance | `NOT_ENOUGH_COINS`, `INVALID_AMOUNT` |
| `set_late_claim` | `p_room, p_calls (0–90; 0 = off)` (host, not while a game is running; broadcasts `room_settings`) — Normal rule "Late claim" | – | `NOT_HOST`, `INVALID_LATE_CLAIM`, `GAME_ALREADY_STARTED` |
| `send_chat` | `p_room, p_body (1–200 chars), p_reply? (a message id of this room)` | message `{id, userId, name, avatarKey, body, at, kind, replyTo?}` (also broadcast `chat`); replyTo = `{id, userId, name, body, kind, deleted}` | `CHAT_OFF`, `CHAT_TOO_FAST` (5 per 10 s), `INVALID_MESSAGE`, `NOT_IN_ROOM` |
| `get_chat` | `p_room` | last 50 messages, oldest first | `NOT_IN_ROOM` |
| `nudge_game` | `p_game` | – (advances only if a call is overdue) | – |
| `get_room_state` | `p_room` | room + current game + prizes + my tickets + members + previousGameId + serverTime | `NOT_IN_ROOM` |
| `get_game_results` | `p_game` | prizes with winners, numbers, amounts + per-player tickets/spent/won/net | `NOT_IN_ROOM` |
| `get_room_standings` | `p_room` | per player: games, tickets, spent, wins, won, net, list | `NOT_IN_ROOM` |
| `get_room_ledger` | `p_room` | finished games: `{gameNo, pot, rows[{userId, tickets, spent, won, net}]}` | `NOT_IN_ROOM` |
| `list_public_rooms` / `get_my_rooms` | – | summaries | – |
| `register_push_token` | `p_token, p_platform` | – | `INVALID_PUSH_TOKEN` |

## Party games (`authenticated`, points only)
Find the Spy (3–12 players), Show (3–10), Snakes & Ladders (2–6) and Ashta Chamma (2–4). Board games are one game (rounds = 1). Entry coins are paid by everyone at `start_party` (`PLAYER_LOW_COINS` if anyone is short; Ashta Chamma teams need 4: `TEAMS_NEED_4`), the winners split the pot, `end_party` mid-game refunds. Board games: 3 server-played turns = out; `start_party` raises `NEED_MORE_PLAYERS` below the minimum and `NOT_ENOUGH_ITEMS` for a custom Show category with fewer items than players. Roles / hands are in `party_secrets` (no client access); each player reads only their own.

| RPC | Args | Returns | Errors |
|---|---|---|---|
| `create_party` | `p_kind, p_rounds (3–20; board games 1), p_entry (0–10,000 coins), p_options (Snakes & Ladders: {board 0–14: easy 0–4, medium 5–9, hard 10–14; theme 0–8 board design (9–19 premium, 20–33 theme-pack boards, admin only); icons true/false pictures in squares}; any game: {stake: 'amount', amount ₹} = ₹ Amount, score only (entry forced to 0); Ashta Chamma: {start enter·board, safe corners·straight, teams, needCut, look 0–24 (1–10 premium, 11–24 theme packs, admin only)}; Business also look 0–30 (premium boards 1–16, theme packs 17–30, admin only); Draw & Guess also look 0–24 (premium papers 1–10, theme packs 11–24, admin only))` | `{id, code}` | `INVALID_PARTY_KIND`, `INVALID_ROUNDS`, `INVALID_ENTRY`, `NOT_ENOUGH_COINS`, `TOO_MANY_OPEN_PARTIES` (3) |
| `join_party` | `p_code` | `{id, status: member/pending, kind}` — public game = in at once; private = a request the host answers (lobby only) | `PARTY_NOT_FOUND`, `PARTY_STARTED`, `PARTY_FULL`, `NOT_ENOUGH_COINS` |
| `join_party_by_code` | `p_code` | party id — older apps; a private game raises `JOIN_APPROVAL_NEEDED` | as join_party + `JOIN_APPROVAL_NEEDED` |
| `party_join_status` | `p_game` | `{status: member/pending/rejected/cancelled/none, kind, title, host, started}` — the waiting player polls it | – |
| `respond_party_join` | `p_game, p_user, p_accept` | host lets the player in (lobby) or declines; get_party_state.requests lists pending ones (host only) | `NOT_HOST`, `REQUEST_NOT_FOUND`, `PARTY_STARTED`, `PARTY_FULL`, `NOT_ENOUGH_COINS` |
| `cancel_party_join` | `p_game` | the player withdraws their request | – |
| `get_party_state` | `p_game` | `{game{…, phase, turnNo, state, deadline}, players[{…, score, active, picked}], me{role, hand, pick}, serverNow}` | `NOT_A_MEMBER` |
| `get_party_chat_reads` | `p_game` | `[{userId, lastReadId}]` | `NOT_A_MEMBER` |
| `mark_party_chat_read` | `p_game, p_last_id` | – (broadcast chat_read) | – |
| `delete_party_chat_message` | `p_id` | – (broadcast chat_deleted) | `NOT_YOUR_MESSAGE` |
| `react_chat` / `react_party_chat` | `p_id, p_emoji` — one reaction per player (same emoji again = off, another = replace); get_chat / get_party_chat messages carry `reactions` | `[{e, users}]` (broadcast `chat_react` {id, reactions}) | `MESSAGE_NOT_FOUND`, `NOT_IN_ROOM`, `INVALID_INPUT` |
| `get_my_achievements` | – — free badges earned by playing (G60–G67) with progress; an earned one can be worn with `set_my_badge` | `[{code, kind, goal, have, earned}]` | `BADGE_NOT_EARNED` (set_my_badge) |
| `spy_typing` | `p_game` | – (speaker only; broadcast spy_typing) | – |
| `get_my_parties` | – | my party games: lobby / playing ones I'm in + my saved finished games (party_history: historyId, finishedAt, standings, winners; kept for the room clean-up days) | – |
| `hide_party_history` | `p_id` | – (removes a finished game from my Your games only) | – |
| `get_public_parties` | kind | public party games waiting in the lobby with room (host, players / max, entry, stake), newest first, max 30; create_party p_options.public = true lists a game (default private) | – |
| `start_party` / `play_party_again` / `end_party` | `p_game` | – (host) | `NOT_HOST`, `NEED_3_PLAYERS`, `PARTY_STARTED` |
| `leave_party` / `remove_party_player` | `p_game` (+ `p_user`) | – (mid-game: inactive; < 3 left ends the game) | `NOT_HOST` |
| `spy_clue` | `p_game, p_text (1–30 chars)` — my word, on my turn at the round table (shown to all at once; the next player goes; each turn's deadline = turn time + a hold of 6 s (first turn of a round) or 5 s, shown as "Getting ready" before the clock starts) | – | `NOT_NOW`, `NOT_IN_ROUND`, `NOT_YOUR_TURN`, `EMPTY_CLUE`, `CLUE_HAS_WORD`, `CLUE_TAKEN` (already said this round) |
| `spy_vote` | `p_game, p_target` — who I think the spy is (can change until all have voted) | – (all voted → reveal) | `NOT_NOW`, `NOT_IN_ROUND`, `INVALID_TARGET` |
| `show_pick` | `p_game, p_index` | – (only state.picker may pass; the card goes straight to the next player still passing, who becomes the picker (state.lastPass); 30 s a pass, time up = a random card; the first player moves one seat each round) | `NOT_NOW`, `INVALID_CARD`, `NOT_YOUR_TURN` |
| `show_call` | `p_game` | – (needs the whole set of one kind: 4 cards, or 5 in a 5-card game; that player takes the next place and leaves the circle, the rest play on; one left = round over) | `NOT_A_SHOW`, `NOT_NOW` |
| `draw_choose` | `p_game, p_index` | – (Draw & Guess: the drawer picks one of the word choices) | `NOT_NOW`, `INVALID_WORD` |
| `draw_guess` | `p_game, p_text` | `{ result: correct / close / wrong, points?, word? }` (right = by order + time left, the drawer earns per right guess; wrong guesses are broadcast as "guess", one letter off as "close" {userId}) | `NOT_NOW` Spaces are ignored ("clock tower" = "clocktower"). |
| `biz_resign` | `p_game` | – (give up at any time: on my turn = bankrupt, else out at once; first out = last place) | `GAME_NOT_RUNNING` |
| `draw_set_look` | `p_game, p_look` | – (Draw & Guess: my own paper, options.looks[me]; a look I may not use counts as 0) | NOT_NOW, NOT_A_MEMBER |
| `set_my_celebration` | `p_code` | – (my winner celebration key; one I may not use = none) | – |
| `get_celebrations` | `p_ids uuid[]` | {user id: celebration key} for these players | – |
| `set_my_app_theme` | `p_key text` | saves my app theme (ultra pack themes only with ultra access) so others draw my winner card in it | – |
| `get_player_looks` | `p_ids uuid[]` | {user id: {c: celebration, t: app theme, k: ticket look}} for these players | – |
| `set_my_ticket_look` | `p_look jsonb` | saves my ticket look {set, theme, strike, shape} (short keys only; ultra sets need ultra access) — a player watching me sees my tickets in it (20270309000001) | – |
| `biz_roll` / `biz_buy(p_buy)` / `biz_end` / `biz_bail` | `p_game` | – (Business turn: roll two dice → buy or skip → act → end turn; doubles roll again, 3 doubles = jail) | `NOT_YOUR_TURN`, `NOT_ENOUGH_CASH` |
| `biz_build` / `biz_mortgage` | `p_game, p_tile, p_up / p_on` | – (build / sell a house (½ back) on a whole country; mortgage ½ price, pay back 55 % — all amounts rounded by `_biz_nice` (5s under 100, else 10s); mortgaging needs options.mortgage on) | `NEED_WHOLE_COUNTRY`, `MAX_LEVEL`, `SELL_HOUSES_FIRST`, `NOT_YOURS` |
| `biz_set_token` | `p_game, p_token` | – (lobby or game: colour c0–c9, each once; players without one get a free one at random at the start) | `TOKEN_TAKEN`, `INVALID_TOKEN` |
| `get_my_game_history` | – | { housie: [room, games, players, spent, won, prizes], party: [kind, title, host, players (everyone who played), place, won, stake, earned], prizes: [Housie prizes] } — Profile → Games / Prizes | – |
| `draw_push` | `p_game, p_turn, p_ops` | seq (drawer only, phase draw: a batch of drawing steps, broadcast "strokes" {turn, seq, prev, ops}) | `NOT_NOW` |
| `draw_ops_since` | `p_game, p_turn, p_after` | [{ seq, ops }] of this turn after p_after (members) | `NOT_A_MEMBER` |
| `draw_sync` | `p_game, p_turn, p_after` | { turn, phase, status, drawer, ops: [{ seq, ops }] } — ops only when p_turn is the server's turn (members; watching phones call it every second, the drawer every 2 s with p_turn −1) | `NOT_A_MEMBER`, `NOT_NOW` |
| `biz_sell` | `p_game, p_tile` | – (Mortgage off only: sell a place without houses in its country back to the bank for ½ its price) | `NOT_NOW`, `NOT_YOURS`, `SELL_HOUSES_FIRST` |
| `biz_build` (even build) | `p_game, p_tile, p_up` | – (with options.evenBuild: up only when no other city of the country is lower, down only when none is higher; level 5 = top) | `NEED_WHOLE_COUNTRY`, `MAX_LEVEL`, `BUILD_EVENLY`, `SELL_EVENLY` |
| `biz_bid` | `p_game, p_amount` | – (phase auction, 15 s: more than the top bid, no more than my cash; +4 s per bid; state.auction.bids = last 6 bids {by, n}, newest first) | `NOT_NOW`, `BID_TOO_LOW`, `NOT_ENOUGH_CASH` |
| `biz_vote_kick` | `p_game, p_target` | – (3+ players still in; out when every other player has voted) | `NOT_NOW` |
| `biz_trade` / `biz_trade_reply` | `p_game, p_to, p_give[], p_give_cash, p_get[], p_get_cash` / `p_accept` | – / reply returns 'accepted', 'declined' or 'stale' (one open offer at a time; places without houses; an offer whose places changed owner / got houses / a mortgage, or whose cash is gone, is cancelled as 'stale' and nothing moves) | `TRADE_PENDING`, `INVALID_TRADE` |
| `set_party_options` | `p_game, p_category ('colors'·'symbols'·'custom'), p_items [{e, n}] (custom: 3–10, Premium only), p_title` | – (Show, host, lobby) | `INVALID_CATEGORY`, `PREMIUM_ONLY`, `NOT_HOST`, `NOT_NOW` |
| `ludo_roll` | `p_game` | – (Home Run, your turn; die 1–6; a 6 brings a token out and rolls again, three 6s lose the turn; one legal move = played at once) | `NOT_YOUR_TURN`, `NOT_NOW` |
| `ludo_move` | `p_game, p_token (0–3)` | – (capture / home = roll again) | `INVALID_MOVE`, `NOT_YOUR_TURN`, `NOT_NOW` |
| `rush_play` | `p_game, p_index (card in my hand), p_color (0–3, wild cards), p_last (say "Last card!" when going to 1)` | – (Colour Rush; same colour / number, skip, reverse, +2, wild, wild +4; forgetting Last card = +2) | `INVALID_CARD`, `CANT_PLAY_CARD`, `PICK_A_COLOUR`, `NOT_YOUR_TURN`, `NOT_NOW` |
- `rush_play(p_game, p_index, p_color, p_last, p_target uuid default null)`: card 66 = Swap — swaps hands with p_target (else the player with the fewest cards); last.target is set.
| `rush_draw` | `p_game` | – (draw 1, or the +2 / +4 pile) | `NOT_YOUR_TURN`, `NOT_NOW` |
| `rush_pass` | `p_game` | – (keep the card just drawn) | `NOT_YOUR_TURN`, `NOT_NOW` |
| `send_party_chat` / `get_party_chat` | `p_game` (+ `p_body` 1–200, `p_reply?` a message of this game) — messages carry `replyTo` | message / last 80 since I joined (broadcast `chat` on party:<id>) | `INVALID_MESSAGE`, `CHAT_TOO_FAST`, `NOT_A_MEMBER` |
| `party_nudge` | `p_game` | – (acts on a passed deadline; pg_cron `party-tick` does too) | – |

Private channel `party:<id>` (members only): `players`, `picked {userId, text?}`, `spy_typing {userId}`, `chat_read {userId, lastReadId}`, `chat_deleted {id}` (Find the Spy: the word said, '' = passed), `move {userId, …}`, `throw {userId, throw, seeds}`, `turn {userId}`, `round {roundNo}`, `turn {turn}`, `show {userId, first}`, `reveal`, `finished`, `lobby`, `closed`.

## Realtime
Private channel `room:<roomId>` (members only, receive-only). Events: `call {gameId, n, index, nextCallAt}`, `prize {gameId, prize, amount, callIndex, winners[{userId, name, avatarKey, ticketSerial, numbers}]}`, `prize_settled {gameId, prize, each, winners, amount, callIndex, winnerList[…, amount]}` (check rooms announce on this), `claim_check {gameId, prize, callIndex, winners, deadline, round, earlier}` (`earlier` = a late claim replaced the previous winners), `speed {seconds}`, `paused {gameId, paused}`, `phase {gameId, phase}`, `chat {id, userId, name, avatarKey, body, at}`, `ready {gameId, userIds}`, `check_ack {gameId, round, userIds}`, `final_check {gameId, deadline, round}`, `room_settings`, `lobby {gameId, ticketCount, playerCount, pot}`, `members {memberCount, joined?}`, `state {gameId, gameNo, status}`, `game {gameId, gameNo}` (next lobby opened), `room_ended {reason}`.

| `get_play_limits` | — | `{premium, housiePlayers, housieTickets, partyPlayers, all}` — max players / tickets for rooms and games I host. Rooms over the limit raise `LIMIT_PLAYERS` / `LIMIT_TICKETS` (trigger on rooms); party seats are capped by `_party_cap` | — |

## Admin RPCs (`role = admin`)
`admin_dashboard`, `admin_list_players`, `admin_get_player`, `admin_set_ban`, `admin_set_role`, `admin_list_rooms`, `admin_end_room`. `app_settings` is edited directly under admin-only RLS (audit-logged).

## Edge Functions
| Function | Auth | Purpose |
|---|---|---|
| `send-sms-hook` | Standard-Webhooks signature | Supabase Auth OTP → Fast2SMS |

## Store (2026-12-10, migration 20270125000001)
| RPC / table | Args | Returns | Errors |
|---|---|---|---|
| `store_items` (select, players) | — | code, kind, item_key, name, name_te, price_inr, sale_price_inr, badge, active, built, sort | — |
| `admin_get_store` | — | `{items, plans, ads}` | `FORBIDDEN` |
| `admin_set_store_item` | `p_code, p_name, p_name_te, p_price, p_sale_price, p_badge (new·hot·sale), p_active, p_sort` | — | `FORBIDDEN`, `INVALID_STORE_ITEM`, `NOT_FOUND` |
| `admin_set_store_plan` | `p_code, p_name, p_price, p_perks, p_active` | — | `FORBIDDEN`, `INVALID_STORE_ITEM`, `NOT_FOUND` |
| `admin_set_ad_settings` | `p_settings jsonb` (planned AdMob set-up) | — | `FORBIDDEN`, `INVALID_AD_SETTINGS` |
| `admin_get_limits` / `admin_set_limits` | `p jsonb` `{housiePlayers, housieTickets, partyPlayers: {free, premium}}` | the limits | `FORBIDDEN`, `INVALID_LIMITS` |
| `admin_list_payments` | `p_kind` all / money / aurex, `p_search`, `p_limit`, `p_offset` | `{rows: [{kind, at, userId, name, phone, item, ref, inr, aurex, status}], totals}` | `FORBIDDEN` |

store_items holds 159 built looks (141 + 18 profile rings) (owner's final list, 2026-12-10) + 14 theme packs (kind bundle PK01–PK14, item_key = pack id; 2026-12-11) + their 14 rings F40–F53 (active = false: only sold inside the pack) (themes, ticket sets, celebrations, Snakes / Ashta Chamma / Business boards, Draw & Guess papers, Show backs, Spy cards; item_key = the app's key or look index) and 38 planned ones (frames, badges, packs; built = false).


## Report & block (migration 20270204000001_report_block)

| RPC | Params | Returns | Errors |
|---|---|---|---|
| `report_content` | `p_kind` room_chat · party_chat · player, `p_message` (chat id), `p_target` (player), `p_reason` abuse · sexual · spam · cheating · other, `p_note` ≤ 300 | `{ok, duplicate}` | `TOO_MANY_REPORTS` (20 a day), `MESSAGE_NOT_FOUND`, `PLAYER_NOT_FOUND`, `CANNOT_REPORT_SELF`, `INVALID_REPORT`, `NOT_IN_ROOM` |
| `block_user` / `unblock_user` | `p_user` | — | `CANNOT_BLOCK_SELF`, `PLAYER_NOT_FOUND`, `TOO_MANY_BLOCKS` (500) |
| `my_blocks` | — | `[{userId, name, avatarKey, at}]` | — |
| `my_moderation` / `ack_warning` | — | `{warning, warnedAt, chatMutedUntil}` | — |
| `admin_list_reports` | `p_status` open · all, `p_limit` | `{openCount, reports[]}` (reporter, target with phone, ban / mute state, report counts, room / game) | `FORBIDDEN` |
| `admin_resolve_report` | `p_id`, `p_action` dismiss · delete · warn · mute24 · mute7 · mute_forever · unmute · ban, `p_message` | — | `FORBIDDEN`, `REPORT_NOT_FOUND`, `INVALID_ACTION` |

Chat inserts (chat_messages user / tickets, party_chat) raise `CHAT_MUTED` while profiles.chat_muted_until is in the future. 3 different reporters on one player within 24 h mute their chat for 24 h automatically. A ban (admin_set_ban or a report) ends every session of that account; `_require_player` and `pin_login` refuse it (`ACCOUNT_BANNED`), and the app signs out on that code. Closed reports are purged after 365 days (cron purge-old-reports).


## Aurex, notify, ads (migration 20270205000001_aurex_notify_ads, app 1.2.0)

| RPC / function | Params | Returns | Errors |
|---|---|---|---|
| `my_wallet` | — | `{aurex, owned[{code, kind, key}], packs[{productId, aurex, bonus, price}]}` | — |
| `buy_store_item` | `p_code, p_duration (1d/1w/1m/3m/6m/1y/perm, default perm), p_offer?` | `{owned, expiresAt, aurex}` | `ITEM_NOT_FOUND`, `INVALID_DURATION`, `OFFER_ENDED`, `NOT_ENOUGH_AUREX` |
| `admin_adjust_aurex` | `p_user, p_delta, p_note` | `{aurex}` | `FORBIDDEN`, `INVALID_AMOUNT`, `PROFILE_NOT_FOUND` |
| `prepare_notify` | `p_room, p_user` (host only) | `{targetId, kind tickets·ready, title, body, data}` in the player's language | `NOT_HOST`, `PLAYER_NOT_FOUND`, `NOTHING_TO_NOTIFY`, `NOTIFY_TOO_SOON` (1 a minute per player, 60 an hour per host) |
| `get_ad_config` | — | `{enabled, testMode, units{key:{unitId,on}}, interstitial, rewarded{perDay, coins[], today, next}}` | — |
| Edge `notify-player` (POST, JWT) | `{roomId, userId}` | `{sent, reason}` — runs prepare_notify as the host, sends FCM to the player's devices, drops dead tokens | as prepare_notify |
| Edge `verify-purchase` (POST, JWT) | `{productId, purchaseToken}` | `{credited, added, aurex}` or `{pending}` — Play Developer API check, account check (obfuscatedExternalAccountId = user id), `_credit_play_purchase` once per token, server consume | `PLAY_NOT_LINKED`, `PURCHASE_NOT_FOUND`, `PURCHASE_NOT_PAID`, `PURCHASE_OTHER_ACCOUNT`, `UNKNOWN_PRODUCT` |
| Edge `admob-ssv` (GET, public) | AdMob's signed callback | verifies the ECDSA signature against AdMob's keys, then `_reward_ad` (daily limit, once per transaction) | — |

Internal (service role only): `_credit_play_purchase`, `_refund_play_purchase`, `_reward_ad`. Secret `GOOGLE_SERVICE_ACCOUNT` (Firebase admin key) signs FCM and Play API calls. Aurex packs: aurex_100 (100), aurex_250 (250 + 25), aurex_550 (550 + 75), aurex_1200 (1200 + 200) — product IDs must exist in Play Console.


### Play refunds (play-refunds, cron)
`play-refund-check` (pg_cron, every 3 h at :15) calls `_run_play_refund_check()`, which POSTs to the Edge Function **play-refunds** with header `x-cron-key` (Vault secret `play_refund_cron_key` = function secret `PLAY_REFUND_CRON_KEY`). The function lists Google Play voided purchases of the last 30 days (`purchases/voidedpurchases`, in-app only) and calls `_refund_play_purchase(p_token)` (service role) for each still-credited one. Returns `{success, voided, refunded}`.

`_refund_play_purchase(p_token)` → `{done, taken, looks[], unpaid}`: idempotent; takes the pack's Aurex back up to the balance, then removes looks bought with Aurex (newest first) until the refund is covered; a removed look worth more than was still owed returns the difference as Aurex (ledger reason `refund`).


### Google sign-in (Supabase Auth, no RPC)
App: `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: 'housietambolaking://auth-callback', skipBrowserRedirect: true } })` (PKCE) → open the URL → the callback brings `?code` → `exchangeCodeForSession(code)`. Linking Google to a mobile + PIN account: `supabase.auth.linkIdentity` with the same options (manual linking ON). Callback errors: banned → `ACCOUNT_BANNED`, identity_already_exists → `GOOGLE_ALREADY_LINKED`, else `GOOGLE_SIGNIN_FAILED`. Server: new Google users get their Google name and `is_guest = false`; `profiles.is_banned` keeps `auth.users.banned_until` in step (trigger `profiles_sync_auth_ban`).

## Store by time, passes, offers (migration 20270214000001_store_durations_offers)
| RPC | Args | Returns | Errors |
|---|---|---|---|
| `my_wallet` | — | `{aurex, owned[{code, kind, key, expiresAt}], packs[…], durations[{code, days, factor}]}` (live ownership only) | — |
| `get_offers` | — | `[{id, code, kind, key, duration, price, normal, title, titleTe, endsAt, popup}]` | — |
| `reset_daily_bonus` | — | `{resets, aurex}` — start today's bonus ads again for Aurex | `BONUS_NOT_DONE`, `BONUS_RESET_LIMIT`, `NOT_ENOUGH_AUREX` |
| `get_ad_config` | — | adds `noAds`, `rewarded.resets / resetAurex / maxResets`, `interstitial.onCreateJoin` | — |
| `admin_set_item_prices` | `p_code, p_prices {dur: aurex}` | — | `FORBIDDEN` |
| `admin_set_item_durations` | `p_code, p_on {dur: bool}` ({} = follow the Store-wide switches) | — | `INVALID_INPUT`, `ITEM_NOT_FOUND` |
| `admin_set_durations` | `p_list [{code, active, factor}]` | — | `FORBIDDEN` |
| `admin_save_offer` | `p {id?, code, duration, price, title, titleTe, startsAt, endsAt, popup, active}` | offer id | `INVALID_OFFER` |
| `admin_delete_offer` | `p_id` | — | `FORBIDDEN` |
Internal: `_item_price`, `_owns`, `_look_ok`, `_board_ok` (create_party falls back to the free board), `_no_ads`, `_looks_expire` (cron looks-expire hourly).

## Friends (migration 20270208000001_friends)

| RPC | Who | Does |
|---|---|---|
| `friend_status(p_user)` | player | 'self' / 'none' / 'sent' / 'received' / 'friends' / 'blocked' |
| `friend_request(p_user)` | player | sends a request; if they already asked me, we become friends. Returns 'sent' or 'friends'. Errors PLAYER_NOT_FOUND, FRIEND_BLOCKED, FRIEND_LIMIT |
| `friend_respond(p_user, p_accept)` | player | accept / decline a request sent to me |
| `friend_remove(p_user)` | player | cancels my request or ends the friendship (and drops invites between us) |
| `get_friends()` | player | { friends[{id,name,avatarKey,since,playing}], incoming[], outgoing[], invites[{id,kind,fromId,fromName,fromAvatar,roomId,partyId,code,title,partyKind,series,at}] } |
| `get_friend_profile(p_user)` | friends only | name, avatarKey, joinedAt, since, playing, gamesPlayed, prizesWon, housieGames, partyGames, partyWins, mutual. NOT_FRIENDS otherwise |
| `invite_friend(p_user, p_kind, p_target)` | player in that open room / party lobby | kind 'room' or 'party'; one live invite per friend and target; INVITE_TOO_SOON within 60 s; ALREADY_IN_ROOM |
| `accept_friend_invite(p_invite)` | the invited friend | joins: the host's invite = straight in (private too); others' invite to a private room / game = join request. Returns {kind, id, code, partyKind?, status 'member' \| 'pending'}. INVITE_EXPIRED after 3 h |
| `dismiss_friend_invite(p_invite)` | the invited friend | removes it |
| `my_sent_invites(p_target)` | player | friend ids I invited to this room / game in the last 10 min |
| `prepare_friend_notify(p_user, p_kind)` | sender (via notify-player) | push text for 'request' / 'accept' / 'invite' in the receiver's language; checks the state, rate-limits per pair |

Blocking a player ends the friendship and every request / invite between the two (trigger on user_blocks).
The Edge Function `notify-player` takes `{ friendId, kind }` for these pushes (data.type = 'friends' opens the Friends screen).

### get_player_tickets(p_room uuid, p_user uuid) → [{id, serial, cells}]
A room member who has no tickets in the current game (watching) sees another player's tickets in that game. NOT_IN_ROOM if the caller is not a member, ONLY_WATCHERS if the caller has tickets this game; [] when there is no game.

### Ticket picks (Aurex) — 20270211000001
- ticket_offer(p_game) → {tickets: cells[10], refreshes, aurex, premium, max}. Free; made once per game. Same checks as set_my_tickets (member, lobby, phase tickets, not chosen yet).
- ticket_offer_refresh(p_game) → same; 1 Aurex (NOT_ENOUGH_AUREX).
- take_offered_tickets(p_game, p_picks int[]) → setof tickets. Positions 0–9, 1..max_tickets; 1 Aurex each unless Premium.

### Premium — 20270211000001
- my_premium() → {active, until, pack, plans}. premium_choose_pack(p_pack) (PREMIUM_REQUIRED). admin_set_premium(p_user, p_days) (0 = remove). get_me adds isPremium, premiumUntil, premiumPack. get_ad_config: enabled false + premium true for members.
- buy_premium(p_code X05 | X06) → my_premium + {aurex}: Premium for 30 / 365 days paid with Aurex (store_plans.price_inr = Aurex), added to what is left; ITEM_NOT_FOUND, NOT_ENOUGH_AUREX; ledger reason premium.
- admin_set_store_order(p_codes text[]) → sort 10, 20, 30 … in that order (drag and drop on the admin Store page). Live Store: triggers on store_items / store_durations / store_offers / store_plans / aurex_packs send one public broadcast "changed" on topic "store" per statement (_store_changed); the app reloads the Store, offers, plans and wallet.
- Offers with several times (20270218000001): store_offers.prices {duration: price}; admin_save_offer(p {code, prices, title, startsAt, endsAt, popup}) — OFFER_EXISTS when the look already has a running / coming offer; get_offers adds prices [{duration, price, was}]; buy_store_item(p_code, p_duration, p_offer) charges that time's offer price.
- Premium expiry (20270212000001): the hourly cron premium-expire runs _premium_expire() — once premium_until has passed it takes the chosen pack ring / badge off (looks in owned_items stay, they were bought with Aurex) and clears premium_until. _look_ok allows looks in owned_items.
- claim_test_ad_reward() (20270213000001) → {granted, coins | reason}: only while ad_settings enabled + testMode; same daily limit as AdMob SSV, 15 s apart; TEST_ADS_ONLY otherwise.

## Ultra packs

Ultra packs (2026-12-20, migration 20270224000001): create_party look caps raised — Home Run 0–32, Colour Rush 0–41, Business 0–38, Draw & Guess 0–32; slots v_from + 14 … v_from + 21 are the 8 ultra packs (store codes PK15–PK22, admin / premium preview only). Rings F54–F61 and badges G81–G88 (set_my_frame / set_my_badge), card backs PK15–PK22 (set_my_card_back).

### Ad settings live updates (20270228000002)
Trigger `ad_settings_changed` (after insert / update / delete on `ad_settings`) calls `_store_changed()`, so phones get the public `store` "changed" broadcast and reload `get_ad_config` at once.

### get_friend_profile → coinsWon (20270228000003)
Adds `coinsWon`: play coins the friend won (Housie coin prizes + coin party games).

### Business action time (20270228000004)
After the roll (`act` phase) the deadline is 15 s (was 120 s) in `_biz_move`, `biz_buy` and `_biz_auction_end`.

## Auto strike (2026-12-24 / 2026-12-25)
| RPC | Who | What |
|---|---|---|
| `my_auto_strike()` | player | `{ ok, paid, reason, until, price }` — `paid` false = free for everyone (`reason` `freeForAll`) |
| `admin_get_auto_strike_paid()` | admin | is Auto strike sold for Aurex (`app_settings.auto_strike_paid`) |
| `admin_set_auto_strike_paid(p_on)` | admin | switch it; sends the store `changed` broadcast so phones refresh |
| `admin_set_auto_strike_free(p_user, p_on)` | admin | mark one player free while it is paid |


### party_set_look(p_game uuid, p_kind text, p_value text) → void
Colour Rush (`p_kind` 'rush', value = my deck number) or Find the Spy ('spy', value = spyCard store code): my own look, shown to everyone in that game. Stored in `party_games.options.rushLooks[user]` / `options.spyCards[user]`; a look I may not use is stored as the free one. Errors: NOT_NOW.

### Letter avatars
`update_my_profile(p_avatar_key => 'a0')` picks the letter avatar: the photo part of `avatar_key` becomes 'L' + the first letter of the name (trigger `profiles_letter_avatar`, kept in step with name changes).

- Find the Spy result (`reveal` phase) lasts 5 s (2027-01-02).
- `spy_vote(p_game, p_target)` — one vote per round; a second vote raises `ALREADY_VOTED` (2026-12-29). Each clue turn's deadline is 3 s + clue time.
- `avatar_key` may carry `|T<app theme>` right after a letter avatar (kept by trigger from `profiles.app_theme`), so others draw that letter in the owner's theme.
- Show: plays on with 2 players; a player still passing who leaves mid-round → `_show_redeal` deals the round again (broadcast `redeal`) (2026-12-29).

- 2026-12-30: `create_party` (show) accepts `category` colors | symbols | custom (Premium; `items` 3–10 names, `catTitle`) and `maxPlayers` 3–10 (custom: = names). `set_party_options` with custom sets `maxPlayers` to the names count and raises `NOT_ENOUGH_ITEMS` when fewer names than active players.

- 2026-12-30: `_look_ok` — Ultra looks (F54–F68, G81–G95, PK15–PK29) are allowed for admin / ultra-access, the owner of that Ultra pack, the ALL pass, or a Premium member whose premium_pack it is; PK20 / PK21 only for admin / ultra-access. New internal `_ultra_pack_of(code)`.

## Challenges (20270325000001 / 20270325000002)
- `get_my_challenges()` → `{on, list:[{code,title,description,days,reward,requires,requiresTitle,status active|ready|claimed|locked,streak,todayDone,daysLeft,tasks:[{kind,target,done}],claimedAt}]}`. Records the completion when the streak reaches its days.
- `claim_challenge(p_code, p_pack)` → `{ok, reward}`; theme_pick needs a Premium pack code (PK15…). Errors: CHALLENGES_OFF, NOT_FOUND, ALREADY_CLAIMED, CHALLENGE_NOT_DONE, INVALID_PACK, INVALID_REWARD.
- Admin: `admin_get_challenges()`, `admin_set_challenge(p jsonb)`, `admin_delete_challenge(p_code)`, `admin_set_challenges_on(p_on)` (send the store "changed" broadcast).
