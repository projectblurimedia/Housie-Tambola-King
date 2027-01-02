#!/usr/bin/env node
/**
 * End-to-end smoke test against the real Supabase backend:
 * two players → series room (2 games) → tickets → prize amounts = pot → start →
 * numbers called by the server clock over private realtime → both players "strike" and
 * claim like the app does → payouts → next game opens automatically → standings.
 *
 *   node scripts/smoke-test.mjs            (reads app/.env)
 *
 * Creates two throwaway accounts (random mobile numbers) and deletes them at the end.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(path.join(root, 'app', 'package.json'));
const { createClient } = require('@supabase/supabase-js');

const env = Object.fromEntries(
  readFileSync(path.join(root, 'app', '.env'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const URL = env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
if (!URL || !KEY) throw new Error('Set EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY in app/.env');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const openRooms = [];
const check = (cond, label) => {
  console.log(`${cond ? '✔' : '✘'} ${label}`);
  if (!cond) failures++;
};

// ── Minimal mirror of the ticket rules (app/src/game/engine/ticket.ts) ──
const FAST = { fast_3: 3, fast_5: 5, fast_7: 7 };
function prizeNumbers(cells, prize) {
  const keep = {
    line_1: (r) => r === 0, line_2: (r) => r === 1, line_3: (r) => r === 2,
    col_left: (_, c) => c <= 2, col_center: (_, c) => c >= 3 && c <= 5, col_right: (_, c) => c >= 6,
  }[prize] ?? (() => true);
  return cells.map((n, i) => [n, Math.floor(i / 9), i % 9]).filter(([n, r, c]) => n > 0 && keep(r, c)).map(([n]) => n);
}
function complete(cells, called, prize) {
  const set = new Set(called);
  const nums = prizeNumbers(cells, prize);
  return FAST[prize] ? nums.filter((n) => set.has(n)).length >= FAST[prize] : nums.every((n) => set.has(n));
}

const PIN = '4821';

async function guest(name) {
  const client = createClient(URL, KEY, { auth: { persistSession: false } });
  // Same path as the app: name + mobile + PIN → phone_register → sign in.
  const mobile = '60000' + String(Math.floor(Math.random() * 1e5)).padStart(5, '0');
  const creds = await client.rpc('phone_register', { p_phone: mobile, p_name: name, p_pin: PIN });
  if (creds.error) throw new Error(`phone_register failed: ${creds.error.message}`);
  const { error } = await client.auth.signInWithPassword(creds.data);
  if (error) throw new Error(`sign-in failed: ${error.message}`);
  const rpc = async (fn, args) => {
    const { data, error: e } = await client.rpc(fn, args);
    if (e) throw new Error(`${name}.${fn}: ${e.message}`);
    return data;
  };
  return { client, rpc, name, mobile };
}

/** PIN login rules, from a signed-out client (like a fresh phone). */
async function checkPinLogin(player) {
  const anon = createClient(URL, KEY, { auth: { persistSession: false } });
  const login = async (pin) => (await anon.rpc('pin_login', { p_phone: player.mobile, p_pin: pin })).data;
  const ok = await login(PIN);
  check(!!ok?.email && !!ok?.password, 'login with mobile + correct PIN');
  const wrong = await login('0000');
  check(wrong?.error === 'WRONG_PIN' && wrong.attemptsLeft === 4, `wrong PIN refused (${wrong?.attemptsLeft} tries left)`);
  check((await login(PIN))?.email !== undefined, 'correct PIN resets the wrong-try count');
  for (let i = 0; i < 4; i++) await login('1111');
  const locked = await login('1111');
  check(locked?.error === 'PIN_LOCKED', '5 wrong PINs lock the account');
  check((await login(PIN))?.error === 'PIN_LOCKED', 'even the right PIN waits while locked');
  const again = await anon.rpc('phone_register', { p_phone: player.mobile, p_name: 'Someone Else', p_pin: '9999' });
  check(again.error?.message === 'PHONE_TAKEN', 'a registered number cannot be registered again');
  const none = await anon.rpc('pin_login', { p_phone: '6000000001', p_pin: PIN });
  check(none.data?.error === 'ACCOUNT_NOT_FOUND', 'unknown number → ACCOUNT_NOT_FOUND');
  const old = await anon.rpc('phone_login', { p_phone: player.mobile, p_name: 'x' });
  check(!!old.error, 'old number-only login is gone');
}


// Joining a party game: a public one lets me in, a private one waits for its host (who accepts here).
const joinParty = async (p, code, h) => {
  const r = await p.rpc('join_party', { p_code: code });
  if (r.status === 'pending') {
    const me = await p.rpc('get_me');
    await h.rpc('respond_party_join', { p_game: r.id, p_user: me.id, p_accept: true });
  }
  return r.id;
};
const expectError = async (p, code) => {
  try {
    await p;
    return false;
  } catch (e) {
    return e.message.includes(code);
  }
};

const host = await guest('Smoke Host');
const friend = await guest('Manikanta Yerraguntla');
try {
  // Uses a third throwaway account so the lock doesn't affect the game below.
  const pinTester = await guest('Pin Tester');
  try {
    await checkPinLogin(pinTester);
    const renamed = await pinTester.rpc('update_my_profile', { p_display_name: 'Pin Tester Two' });
    check(renamed.displayName === 'Pin Tester Two' && !!renamed.nameChangeAt, 'name changed once, next change time given');
    check(await expectError(pinTester.rpc('update_my_profile', { p_display_name: 'Pin Tester Three' }), 'NAME_CHANGE_TOO_SOON'), 'name can change only once a day');
    const avatarOnly = await pinTester.rpc('update_my_profile', { p_display_name: 'Pin Tester Two', p_avatar_key: 'a7' });
    check(avatarOnly.avatarKey === 'a7', 'same name + new photo still saves');
  } finally {
    await pinTester.rpc('delete_my_account').catch(() => undefined);
  }

  const me = await friend.rpc('get_me');
  const storeRows = await friend.client.from('store_items').select('code, price_inr, built').order('sort');
  check(!storeRows.error && storeRows.data.length >= 100 && storeRows.data.every((r) => r.price_inr >= 0), `store prices readable by players (${storeRows.data?.length ?? storeRows.error?.message})`);
  check(await expectError(friend.rpc('admin_set_store_item', { p_code: 'A01', p_name: 'x', p_name_te: '', p_price: 1, p_sale_price: null, p_badge: null, p_active: true, p_sort: 1 }), 'FORBIDDEN'), 'only admins change store prices');
  check(me.displayName === 'Manikanta Yerraguntla', `name from signup kept (${me.displayName})`);

  const prizes = { fast_5: 10, line_1: 10, line_2: 10, line_3: 10, col_left: 10, col_center: 10, col_right: 10, full_house: 30 };
  const room = await host.rpc('create_room', {
    p_title: 'Smoke Series', p_kind: 'series', p_visibility: 'public', p_max_players: 5,
    p_ticket_price: 10, p_call_interval_seconds: 3, p_series_length: 2, p_prizes: prizes,
  });
  openRooms.push(room.roomId);
  check(/^[A-Z2-9]{6}$/.test(room.code), `series room created (${room.code})`);
  // Play coins for the whole game: tickets cost coins and prizes pay coins.
  await host.rpc('set_stake_mode', { p_room: room.roomId, p_mode: 'coins' });

  const pub = await friend.rpc('list_public_rooms');
  check(pub.some((r) => r.id === room.roomId), 'room listed as public');
  const jr = await friend.rpc('join_room_by_code', { p_code: room.code.toLowerCase() });
  check(jr.status === 'member', 'public room: the friend is in at once (no host approval)');
  const friendId = (await friend.rpc('get_me')).id;
  check((await friend.rpc('my_join_status', { p_room: room.roomId })).status === 'member', 'the friend is a member');

  let state = await host.rpc('get_room_state', { p_room: room.roomId });
  const game1 = state.game.id;
  check(state.game.status === 'lobby' && state.game.gameNo === 1, 'game 1 lobby open');
  check(state.game.phase === 'joining' && state.room.checkClaims === true, 'lobby starts at "joining"; check-before-announcing on by default');

  // Late claim (Normal rule): off by default; host-only; 0–90 numbers.
  check(state.room.lateClaimCalls === 0, 'late claim off by default');
  check(await expectError(friend.rpc('set_late_claim', { p_room: room.roomId, p_calls: 2 }), 'NOT_HOST'), 'only host sets late claim');
  check(await expectError(host.rpc('set_late_claim', { p_room: room.roomId, p_calls: 91 }), 'INVALID_LATE_CLAIM'), 'late claim max 90');
  await host.rpc('set_late_claim', { p_room: room.roomId, p_calls: 2 });
  check((await friend.rpc('get_room_state', { p_room: room.roomId })).room.lateClaimCalls === 2, 'late claim set to 2 (seen by players)');

  check(await expectError(host.rpc('set_my_tickets', { p_game: game1, p_count: 2, p_app: 2 }), 'TICKETS_NOT_OPEN'), 'no tickets before the host opens them');
  check(await expectError(friend.rpc('open_tickets', { p_game: game1 }), 'NOT_HOST'), 'only host opens tickets');
  await host.rpc('open_tickets', { p_game: game1 });
  check((await friend.rpc('get_room_state', { p_room: room.roomId })).game.phase === 'tickets', 'host moved everyone to the ticket step');

  await host.rpc('set_my_tickets', { p_game: game1, p_count: 2, p_app: 2 });
  check(await expectError(host.rpc('start_game', { p_game: game1 }), 'NOT_ALL_READY'), 'cannot start before everyone is ready');
  check(await expectError(host.rpc('set_my_tickets', { p_game: game1, p_count: 3, p_app: 2 }), 'TICKETS_ALREADY_CHOSEN'), 'tickets fixed once chosen');
  check(await expectError(friend.rpc('set_my_tickets', { p_game: game1, p_count: 5, p_app: 2 }), 'INVALID_TICKET_COUNT'), 'max 4 tickets');
  await friend.rpc('set_my_tickets', { p_game: game1, p_count: 3, p_app: 2 });

  state = await host.rpc('get_room_state', { p_room: room.roomId });
  check(Number(state.game.pot) === 50, `pot = 5 tickets × ₹10 = ${state.game.pot}`);
  const autoTotal = state.prizes.reduce((s, p) => s + Number(p.amount), 0);
  check(Math.abs(autoTotal - 50) < 0.001, `auto-split totals the pot (${autoTotal})`);

  check(
    await expectError(host.rpc('set_game_prizes', { p_game: game1, p_amounts: Object.fromEntries(Object.keys(prizes).map((k) => [k, 1])) }), 'PRIZES_MUST_EQUAL_POT'),
    'custom amounts must equal the pot',
  );
  await host.rpc('set_game_prizes', {
    p_game: game1,
    p_amounts: { fast_5: 5, line_1: 5, line_2: 5, line_3: 5, col_left: 5, col_center: 5, col_right: 5, full_house: 15 },
  });
  check(await expectError(friend.rpc('start_game', { p_game: game1 }), 'NOT_HOST'), 'only host can start');

  const { data: secrets } = await friend.client.from('game_secrets').select('*');
  check((secrets ?? []).length === 0, 'draw order is secret');

  const calls = [];
  await friend.client.realtime.setAuth();
  const channel = friend.client.channel(`room:${room.roomId}`, { config: { private: true } });
  channel.on('broadcast', { event: 'call' }, ({ payload }) => calls.push(payload.n));
  const claimChecks = [];
  channel.on('broadcast', { event: 'claim_check' }, ({ payload }) => claimChecks.push(payload.prize));
  channel.on('broadcast', { event: 'prize_settled' }, ({ payload }) =>
    console.log(`  🏆 ${payload.prize} @${payload.callIndex}: ${payload.winnerList.map((w) => `${w.name} ₹${w.amount}`).join(' & ')}`),
  );
  channel.on('broadcast', { event: 'prize' }, ({ payload }) => console.log(`  🏆 ${payload.prize}: ${payload.winners.map((w) => `${w.name} [${w.numbers.join(',')}]`).join(' & ')}`));
  const chats = [];
  channel.on('broadcast', { event: 'chat' }, ({ payload }) => chats.push(payload.body));
  await new Promise((resolve) => channel.subscribe((s) => s === 'SUBSCRIBED' && resolve()));

  check(state.room.chatEnabled === true, 'room chat on by default');
  await host.rpc('send_chat', { p_room: room.roomId, p_body: 'All the best!' });
  await sleep(1500);
  check(chats.includes('All the best!'), 'chat message reached the other player live');
  check((await friend.rpc('get_chat', { p_room: room.roomId })).some((m) => m.body === 'All the best!'), 'chat history saved');
  check((await host.rpc('get_chat', { p_room: room.roomId })).some((m) => m.kind === 'join' && m.userId === friendId), 'chat shows "friend joined" line');
  // Swipe to reply: the reply carries the quoted message.
  const hello = (await friend.rpc('get_chat', { p_room: room.roomId })).find((m) => m.body === 'All the best!');
  const replied = await friend.rpc('send_chat', { p_room: room.roomId, p_body: 'Thanks!', p_reply: hello.id });
  check(replied.replyTo?.id === hello.id && replied.replyTo?.body === 'All the best!', 'a reply carries the quoted message');
  check((await host.rpc('get_chat', { p_room: room.roomId })).some((m) => m.body === 'Thanks!' && m.replyTo?.id === hello.id), 'the reply quote is in the chat history');

  // A late joiner sees chat only from when they joined; leaving writes a "left" line.
  const late = await guest('Late Joiner');
  try {
    await late.rpc('join_room_by_code', { p_code: room.code });
    const lateChat = await late.rpc('get_chat', { p_room: room.roomId });
    check(!lateChat.some((m) => m.body === 'All the best!'), 'late joiner does not see the older chat');
    check(lateChat.some((m) => m.kind === 'join'), 'late joiner sees their own "joined" line');
    await late.rpc('send_chat', { p_room: room.roomId, p_body: 'Hi all, joined mid-game' });
    check((await host.rpc('get_chat', { p_room: room.roomId })).some((m) => m.body === 'Hi all, joined mid-game'), 'a player let in mid-game can chat');
    await late.rpc('leave_room', { p_room: room.roomId });
    check((await host.rpc('get_chat', { p_room: room.roomId })).some((m) => m.kind === 'leave'), 'chat shows "left" line');
  } finally {
    await late.rpc('delete_my_account').catch(() => undefined);
  }

  // Series games can be changed from the lobby (then back to 2 for this test).
  await host.rpc('set_series_length', { p_room: room.roomId, p_len: 3 });
  check((await friend.rpc('get_room_state', { p_room: room.roomId })).room.totalGames === 3, 'host changed the series to 3 games');
  await host.rpc('set_series_length', { p_room: room.roomId, p_len: 2 });
  check(await expectError(friend.rpc('set_series_length', { p_room: room.roomId, p_len: 4 }), 'NOT_HOST'), 'only host changes the series length');

  // Step 3: host sets prizes → everyone ready → the game starts by itself.
  await host.rpc('open_ready', { p_game: game1 });
  check((await friend.rpc('get_room_state', { p_room: room.roomId })).game.phase === 'ready', 'ready step open after the host sets prizes');
  await friend.rpc('set_ready', { p_game: game1 });
  check((await host.rpc('get_room_state', { p_room: room.roomId })).game.status === 'lobby', 'everyone ready — waiting for the host to start');
  await host.rpc('start_game', { p_game: game1 });
  check((await host.rpc('get_room_state', { p_room: room.roomId })).game.status === 'running', 'host started the game');
  // A player can ask the host to pause (once per 30 s).
  await friend.rpc('request_pause', { p_game: game1 });
  check(await expectError(friend.rpc('request_pause', { p_game: game1 }), 'PAUSE_ASKED_RECENTLY'), 'pause request sent; a second one right away is refused');
  console.log('… game 1 started; players strike & claim as numbers arrive');

  const players = [host, friend];
  const tickets = {};
  for (const p of players) tickets[p.name] = (await p.rpc('get_room_state', { p_room: room.roomId })).myTickets;
  // Camera: a picture of my tickets (server numbers + my strikes) in the chat; removed when the room ends.
  {
    const mine = (await host.rpc('get_room_state', { p_room: room.roomId })).myTickets;
    const tk = mine[0];
    const onIt = tk.cells.filter((n) => n > 0);
    const shot = await host.rpc('share_tickets', { p_game: game1, p_marks: { [tk.id]: [onIt[0], onIt[1], 999] } });
    check(shot.kind === 'tickets' && shot.data.tickets.length === mine.length && shot.data.tickets[0].cells.length === 27, 'camera: my tickets go to the chat');
    check(shot.data.tickets.find((x) => x.serial === tk.serial).marks.length === 2, 'only struck numbers that are on the ticket are kept');
    check((await friend.rpc('get_chat', { p_room: room.roomId })).some((m) => m.id === shot.id && m.data?.tickets?.length), 'everyone sees the tickets picture');
  }
  const claimed = new Set();
  const started = Date.now();
  for (;;) {
    await sleep(1500);
    state = await friend.rpc('get_room_state', { p_room: room.roomId });
    const g = state.game;
    if (g.id !== game1 || g.status !== 'running' || Date.now() - started > 8 * 60_000) break;
    process.stdout.write(`\r  called ${g.calledNumbers.length}/90   `);
    for (const p of players) {
      for (const t of tickets[p.name]) {
        for (const pr of state.prizes) {
          const key = `${t.id}:${pr.prize}`;
          if (claimed.has(key) || pr.status === 'settled' || !complete(t.cells, g.calledNumbers, pr.prize)) continue;
          claimed.add(key);
          await p.rpc('claim_prize', { p_ticket: t.id, p_prize: pr.prize }).catch(() => undefined);
        }
      }
    }
    if (g.nextCallAt && Date.parse(g.nextCallAt) < Date.parse(state.serverTime) - 2500) await friend.rpc('nudge_game', { p_game: g.id });
  }
  console.log('');

  const results = await friend.rpc('get_game_results', { p_game: game1 });
  check(results.status === 'finished', 'game 1 finished');
  check(calls.length > 0, `realtime calls received (${calls.length})`);
  check(claimChecks.length > 0, `claims went through "check your tickets" first (${claimChecks.length})`);
  const fh = results.prizes.find((p) => p.prize === 'full_house');
  check(fh.status === 'settled' && fh.winners.length > 0, `Full Housie won by ${fh.winners.map((w) => w.name).join(' & ')}`);
  const paid = results.prizes.flatMap((p) => p.winners).reduce((s, w) => s + Number(w.amount), 0);
  check(paid <= 50 && paid > 0, `payouts ₹${paid} ≤ pot ₹50`);
  check(results.prizes.every((p) => p.winners.every((w) => w.numbers.length > 0)), 'winning numbers recorded for the announcement');

  state = await host.rpc('get_room_state', { p_room: room.roomId });
  check(state.game.gameNo === 2 && state.game.status === 'lobby' && state.game.phase === 'joining', 'series: game 2 lobby opened automatically (back to step 1)');
  check(state.previousGameId === game1, 'game 1 results linked from game 2 lobby');

  const standings = await friend.rpc('get_room_standings', { p_room: room.roomId });
  // real players may join this public test room too: look only at the two test players
  const hostUid = (await host.rpc('get_me')).id;
  const ours = standings.filter((s) => s.userId === friendId || s.userId === hostUid);
  check(ours.length === 2 && ours.every((s) => s.games === 1 && s.isMember), 'standings list both players');
  const ledger = await host.rpc('get_room_ledger', { p_room: room.roomId });
  check(ledger.length === 1 && ledger[0].rows.length === 2, 'game-by-game ledger has game 1 for both players');
  const won = standings.reduce((s, r) => s + Number(r.won), 0);
  check(Math.abs(won - paid) < 0.01, `standings total won = payouts (₹${won})`);
  // Coins: every player's balance = 1000 − tickets + prizes (game 1 only so far).
  for (const [p, label] of [[host, 'host'], [friend, 'friend']]) {
    const me2 = await p.rpc('get_me');
    const row = standings.find((r) => r.userId === me2.id);
    const expected = 1000 - Number(row.spent) + Number(row.won);
    check(Math.abs(Number(me2.coins) - expected) < 0.01, `${label} coins = 1000 − ${row.spent} + ${row.won} = ${expected} (has ${me2.coins})`);
  }
  for (const s of standings) console.log(`  ${s.name}: won ₹${s.won}, tickets ₹${s.spent}, net ₹${s.net}, ${s.wins} wins`);

  // Make host: the host hands the room over (and back), only the host can.
  check(await expectError(friend.rpc('transfer_host', { p_room: room.roomId, p_user: (await friend.rpc('get_me')).id }), 'NOT_HOST'), 'only the host can make someone host');
  const toFriendId = (await friend.rpc('get_me')).id;
  const toHostId = (await host.rpc('get_me')).id;
  await host.rpc('transfer_host', { p_room: room.roomId, p_user: toFriendId });
  state = await friend.rpc('get_room_state', { p_room: room.roomId });
  check(state.room.hostId === toFriendId, 'host made the friend host');
  check((await friend.rpc('get_chat', { p_room: room.roomId })).some((m) => m.kind === 'host'), 'chat line says who is host now');
  check(await expectError(host.rpc('transfer_host', { p_room: room.roomId, p_user: toHostId }), 'NOT_HOST'), 'old host is no longer host');
  await friend.rpc('transfer_host', { p_room: room.roomId, p_user: toHostId });
  state = await host.rpc('get_room_state', { p_room: room.roomId });
  check(state.room.hostId === toHostId, 'host handed back');

  await host.rpc('end_room', { p_room: room.roomId });
  state = await host.rpc('get_room_state', { p_room: room.roomId });
  check(state.room.status === 'ended', 'host can end the series');
  check(!(await host.rpc('get_chat', { p_room: room.roomId })).some((m) => m.kind === 'tickets'), 'ticket pictures are removed when the room ends');

  // A player who leaves keeps the room's history; ended rooms show their delete date.
  await friend.rpc('leave_room', { p_room: room.roomId });
  let mine = await friend.rpc('get_my_rooms', {});
  const left = mine.find((r) => r.id === room.roomId);
  check(left && left.isMember === false, 'left room still listed in My rooms (as left)');
  check(left && !!left.deleteAt, `ended room shows its delete date (${left?.deleteAt?.slice(0, 10)})`);
  check((await friend.rpc('get_room_standings', { p_room: room.roomId })).length >= 2, 'left player can still read the standings');
  await friend.rpc('hide_room', { p_room: room.roomId });
  mine = await friend.rpc('get_my_rooms', {});
  check(!mine.some((r) => r.id === room.roomId), 'Remove from My rooms works');

  await channel.unsubscribe();

  // ── Coins room (play coins only): pay for tickets, refunds, limit, few repeats ──
  const coinsOf = async (p) => Number((await p.rpc('get_me')).coins);
  const croom = await host.rpc('create_room', {
    p_title: 'Smoke Coins', p_kind: 'normal', p_visibility: 'private', p_max_players: 5,
    p_ticket_price: 25, p_call_interval_seconds: 3, p_series_length: 1, p_prizes: prizes,
  });
  await host.rpc('set_stake_mode', { p_room: croom.roomId, p_mode: 'coins' });
  check(await expectError(host.rpc('set_max_tickets', { p_room: croom.roomId, p_max: 6 }), 'LIMIT_TICKETS'), 'a free host cannot go past 4 tickets');
  await host.rpc('set_max_tickets', { p_room: croom.roomId, p_max: 4 });
  const cj = await friend.rpc('join_room_by_code', { p_code: croom.code });
  check(cj.status === 'pending', 'private room: joining waits for the host');
  await host.rpc('respond_join_request', { p_room: croom.roomId, p_user: friendId, p_accept: true });
  let cstate = await friend.rpc('get_room_state', { p_room: croom.roomId });
  check(cstate.room.stakeMode === 'coins' && cstate.room.maxTickets === 4, 'coins room with a 4-ticket limit');
  const cgame = cstate.game.id;
  await host.rpc('open_tickets', { p_game: cgame });
  const before = await coinsOf(friend);
  check(await expectError(friend.rpc('set_my_tickets', { p_game: cgame, p_count: 5, p_app: 2 }), 'INVALID_TICKET_COUNT'), 'more than the room limit is refused');
  const bought = await friend.rpc('set_my_tickets', { p_game: cgame, p_count: 4, p_app: 2 });
  check((await coinsOf(friend)) === before - 100, `4 tickets × 25 coins taken (${before} → ${await coinsOf(friend)})`);
  // Few repeats: a player's first 5 tickets share (almost) no numbers; with 6 a few are unavoidable
  // (a ticket needs 5 numbers from 1–29, which has only 29).
  let first5 = 0;
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = new Set(bought[i].cells.filter((n) => n > 0));
    first5 += bought[j].cells.filter((n) => n > 0 && a.has(n)).length;
  }
  check(first5 <= 2, `a player's 4 tickets share ${first5} numbers`);
  let shared = 0, pairs = 0;
  for (let i = 0; i < bought.length; i++) for (let j = i + 1; j < bought.length; j++) {
    const a = new Set(bought[i].cells.filter((n) => n > 0));
    shared += bought[j].cells.filter((n) => n > 0 && a.has(n)).length; pairs++;
  }
  check(shared / pairs < 0.6, `tickets share few numbers (avg ${(shared / pairs).toFixed(2)} per pair)`);
  await friend.rpc('leave_room', { p_room: croom.roomId });
  check((await coinsOf(friend)) === before, 'leaving the lobby refunds the coins');
  await host.rpc('set_my_tickets', { p_game: cgame, p_count: 2, p_app: 2 });
  const hostAfterBuy = await coinsOf(host);
  await host.rpc('end_room', { p_room: croom.roomId });
  check((await coinsOf(host)) === hostAfterBuy + 50, 'dismissed room refunds its coins');
  check((await host.rpc('get_my_coin_ledger', {})).some((l) => l.reason === 'refund'), 'coin history records the refund');

  // ── ₹ Amount rooms: anyone can make one (scores only; settled outside the app) ──
  {
    const ar = await host.rpc('create_room', {
      p_title: 'Smoke Amount', p_kind: 'normal', p_visibility: 'private', p_max_players: 5,
      p_ticket_price: 10, p_call_interval_seconds: 3, p_series_length: 1, p_prizes: prizes,
    });
    check((await host.rpc('get_room_state', { p_room: ar.roomId })).room.stakeMode === 'free', 'new rooms start Free');
    await host.rpc('set_stake_mode', { p_room: ar.roomId, p_mode: 'amount' });
    check((await host.rpc('get_room_state', { p_room: ar.roomId })).room.stakeMode === 'amount', 'any player can make a ₹ Amount room');
    await host.rpc('end_room', { p_room: ar.roomId });
  }

  // ── Party games: Find the Spy and Show (3 players, points only) ──
  console.log('\n— Party games —');
  const third = await guest('Party Third');
  try {
    const crew = [host, friend, third];
    const stateOf = (p, id) => p.rpc('get_party_state', { p_game: id });

    // Find the Spy
    const spyGame = await host.rpc('create_party', { p_kind: 'spy', p_rounds: 2, p_options: { clueTime: 40, voteTime: 30 } });
    await joinParty(friend, spyGame.code, host);
    check(await expectError(host.rpc('start_party', { p_game: spyGame.id }), 'NEED_MORE_PLAYERS'), 'Find the Spy needs 3 players');
    await joinParty(third, spyGame.code, host);
    await host.rpc('start_party', { p_game: spyGame.id });
    let states = await Promise.all(crew.map((p) => stateOf(p, spyGame.id)));
    const roles = states.map((s) => s.me.role);
    const words = roles.filter((r) => r && r.startsWith('w:'));
    check(roles.filter((r) => r === 'spy').length === 1 && words.length === 2 && new Set(words).size === 1, `one blank card, the others one word (${words[0]})`);
    check(states.every((s) => !JSON.stringify(s.game.state).includes('w:') && !s.game.state.spyId), 'nobody sees the word or the spy in the shared state');
    const spyIdx = roles.indexOf('spy');
    const spyId = states[spyIdx].me.userId;
    const word = words[0].slice(2).split('|')[0];
    const byId = (id) => crew[states.findIndex((st) => st.me.userId === id)];
    const order = states[0].game.state.order;
    check(order.length === 3 && states[0].game.state.turn === order[0], 'round table: an order of all 3, the first one speaks first');
    check(await expectError(byId(order[1]).rpc('spy_clue', { p_game: spyGame.id, p_text: 'early' }), 'NOT_YOUR_TURN'), 'nobody can speak out of turn');
    const civId = order.find((id) => id !== spyId);
    let said = 0;
    const speak = async (txt) => { await byId(order[said]).rpc('spy_clue', { p_game: spyGame.id, p_text: txt }); said += 1; };
    await speak('hmm');
    check(await expectError(byId(order[1]).rpc('spy_clue', { p_game: spyGame.id, p_text: ' HMM ' }), 'CLUE_TAKEN'), 'a word already said this round is refused');
    if (order[1] === spyId) await speak('maybe');
    check(await expectError(byId(order[said]).rpc('spy_clue', { p_game: spyGame.id, p_text: 'big ' + word.toLowerCase() }), 'CLUE_HAS_WORD'), 'saying the secret word itself is refused');
    while (said < 3) await speak('clue ' + said);
    states = await Promise.all(crew.map((p) => stateOf(p, spyGame.id)));
    check(states[0].game.phase === 'vote' && (states[0].game.state.clues ?? []).map((c) => c.userId).join() === order.join(), 'all spoke in order → the words in that order, then the vote');
    check(await expectError(crew[0].rpc('spy_vote', { p_game: spyGame.id, p_target: states[0].me.userId }), 'INVALID_TARGET'), 'nobody can vote for themselves');
    for (let i = 0; i < 3; i++) {
      await crew[i].rpc('spy_vote', { p_game: spyGame.id, p_target: i === spyIdx ? states[(spyIdx + 1) % 3].me.userId : spyId });
    }
    states = await Promise.all(crew.map((p) => stateOf(p, spyGame.id)));
    const score = (s, i) => s.players.find((p) => p.userId === states[i].me.userId).score;
    const rs = states[0].game.state;
    check(states[0].game.phase === 'reveal' && rs.result === 'caught' && rs.caught === true && rs.spyId === spyId && rs.right === 2 && rs.wrong === 1, 'both others on the spy → caught 2–1 (the spy counts against), revealed to all');
    check(score(states[0], (spyIdx + 1) % 3) === 100 && score(states[0], spyIdx) === -50 && rs.votes[spyId], 'right voters 100, a caught spy loses 50, who voted whom shown');
    // Next round: the first speaker moves one seat on, and the spy is someone else.
    await sleep(15500);
    const r2 = await stateOf(host, spyGame.id);
    check(r2.game.roundNo === 2 && r2.game.state.order[0] === order[1], 'round 2: the next player speaks first');
    const r2roles = await Promise.all(crew.map((p) => stateOf(p, spyGame.id)));
    check(r2roles.find((st) => st.me.role === 'spy')?.me.userId !== spyId, 'round 2: a different spy (dealt at random)');
    // Round 2, 3 players: one right vote and one wrong is not a draw — the majority (with the spy) decides.
    const spy2 = r2roles.find((st) => st.me.role === 'spy').me.userId;
    for (const id of r2.game.state.order) await byId(id).rpc('spy_clue', { p_game: spyGame.id, p_text: 'two ' + id.slice(0, 4) });
    const civs = r2.game.state.order.filter((id) => id !== spy2);
    await byId(civs[0]).rpc('spy_vote', { p_game: spyGame.id, p_target: spy2 });
    await byId(civs[1]).rpc('spy_vote', { p_game: spyGame.id, p_target: civs[0] });
    await byId(spy2).rpc('spy_vote', { p_game: spyGame.id, p_target: civs[0] });
    const r2s = (await stateOf(host, spyGame.id)).game.state;
    check(r2s.result === 'escaped' && r2s.right === 1 && r2s.wrong === 2, `3 players, 1 right + 1 wrong → the spy escapes (no draw) (${r2s.result} ${r2s.right}/${r2s.wrong})`);
    check(r2s.points[spy2] === 170 && r2s.points[civs[0]] === 50 && r2s.points[civs[1]] === -25, `escaped: spy 150 + 20 per player fooled, right voter 50, wrong voter −25 (${JSON.stringify(r2s.points)})`);

    // Show
    const show = await host.rpc('create_party', { p_kind: 'show', p_rounds: 3 });
    await joinParty(friend, show.code, host);
    await joinParty(third, show.code, host);
    await host.rpc('start_party', { p_game: show.id });
    states = await Promise.all(crew.map((p) => stateOf(p, show.id)));
    const cards = states.flatMap((s) => s.me.hand);
    const counts = [0, 1, 2].map((c) => cards.filter((x) => x === c).length);
    check(states.every((s) => s.me.hand.length === 4) && counts.every((n) => n === 4), 'Show deals 4 cards each, 4 of each colour');
    check(await expectError(host.rpc('show_call', { p_game: show.id }), 'NOT_A_SHOW'), 'SHOW needs four of a colour');
    const before3 = states.map((s) => s.me.hand.slice());
    // One player picks at a time, in turn order (2026-12-23).
    const showIds = states.map((x) => x.me.userId);
    const leastUseful = (h) => {
      const tally = (c) => h.filter((x) => x === c).length;
      const least = Math.min(...h.map(tally));
      const options = h.map((_, k) => k).filter((k) => tally(h[k]) === least);
      return options[Math.floor(Math.random() * options.length)];
    };
    // One card at a time (2026-12-30): the picker passes one card straight to the next player, who picks next.
    const showPass = async (idxs, choose) => {
      const st = await stateOf(crew[idxs[0]], show.id);
      if (st.game.phase !== 'pass') return;
      const picker = st.game.state.picker;
      const i = idxs.find((j) => showIds[j] === picker);
      if (i === undefined) return;
      const mine = await stateOf(crew[i], show.id);
      await crew[i].rpc('show_pick', { p_game: show.id, p_index: choose(mine.me.hand) });
    };
    {
      const st = await stateOf(host, show.id);
      const first = [...st.players].sort((a, b) => a.seat - b.seat)[0].userId;
      const notFirst = [0, 1, 2].find((i) => showIds[i] !== first);
      check(await expectError(crew[notFirst].rpc('show_pick', { p_game: show.id, p_index: 0 }), 'NOT_YOUR_TURN'), 'Show: only the player whose turn it is can pick');
    }
    await showPass([0, 1, 2], () => 0);
    states = await Promise.all(crew.map((p) => stateOf(p, show.id)));
    // Seat order host(0) → friend(1) → third(2): the first picker's first card goes to the next seat, who picks next.
    const seatOf = (i) => states[i].players.find((p) => p.userId === states[i].me.userId).seat;
    const bySeat = [0, 1, 2].map((seat) => [0, 1, 2].find((i) => seatOf(i) === seat));
    const giver = bySeat[0], taker = bySeat[1];
    const passedOk = states[giver].me.hand.length === 3 && states[taker].me.hand.length === 5 && states[taker].me.hand[4] === before3[giver][0];
    check(states[0].game.turnNo === 2 && passedOk && states[0].game.state.picker === showIds[taker], 'a pass moves one card straight to the next player, who picks next');
    // Play turns until someone holds four of a kind (picking a card that breaks no pair).
    let shower = -1;
    for (let turn = 0; turn < 600 && shower < 0; turn++) {
      states = await Promise.all(crew.map((p) => stateOf(p, show.id)));
      shower = states.findIndex((s) => s.me.hand.length === 4 && s.me.hand.every((c) => c === s.me.hand[0]));
      if (shower >= 0) break;
      // Pass one of the least useful cards, chosen at random (a fixed choice can loop for ever).
      await showPass([0, 1, 2], leastUseful);
    }
    check(shower >= 0, 'someone collects four of a kind');
    if (shower >= 0) {
      // Show plays on (2026-12-01): the first SHOW takes 1st place, the other two keep passing.
      await crew[shower].rpc('show_call', { p_game: show.id });
      const others = [0, 1, 2].filter((i) => i !== shower);
      const mid = await stateOf(host, show.id);
      check(mid.game.phase === 'pass' && mid.game.state.shows?.length === 1, 'after a SHOW the others play on');
      check(Number(mid.game.state.pauseUntil) > Date.now() / 1000 - 30 && new Date(mid.game.deadline).getTime() / 1000 - Number(mid.game.state.pauseUntil) > 25, 'the game waits for the winner\'s celebration, then a full turn starts');
      const four = (h) => h.length === 4 && h.every((c) => c === h[0]);
      const notFour = others.find((i) => !four(states[i].me.hand));
      if (notFour !== undefined) {
        check(await expectError(crew[notFour].rpc('show_call', { p_game: show.id }), 'NOT_A_SHOW'), 'SHOW without four of a kind is refused');
      }
      check(await expectError(crew[shower].rpc('show_pick', { p_game: show.id, p_index: 0 }), 'NOT_NOW'), 'a player who has shown passes no more cards');
      let second = -1;
      for (let turn = 0; turn < 600 && second < 0; turn++) {
        const st = await Promise.all(others.map((i) => stateOf(crew[i], show.id)));
        if (st[0].game.phase !== 'pass') break;
        const k = st.findIndex((x) => four(x.me.hand));
        if (k >= 0) {
          second = others[k];
          break;
        }
        await showPass(others, leastUseful);
      }
      check(second >= 0, 'the two left pass between them until one has four of a kind');
      if (second >= 0) {
        await crew[second].rpc('show_call', { p_game: show.id });
        const last = others.find((i) => i !== second);
        const fin = await stateOf(host, show.id);
        const pts = (i) => fin.players.find((p) => p.userId === states[i].me.userId).score;
        check(fin.game.phase === 'reveal' && pts(shower) === 200 && pts(second) === 100 && pts(last) === 0,
          'places by SHOW order: 200 / 100 / 0 (the last one left gets nothing)');
      }
    }
    // Show plays on with 2 (2026-12-29): one leaving keeps the game going, the last but one leaving ends it.
    await third.rpc('leave_party', { p_game: show.id });
    check((await stateOf(host, show.id)).game.status === 'playing', 'Show plays on with 2 players after one leaves');
    await friend.rpc('leave_party', { p_game: show.id });
    const fin = await stateOf(host, show.id);
    check(fin.game.status === 'finished', 'one player left ends the game');
    check((fin.game.state.final ?? []).length === 3, 'the finished game keeps all 3 players in its final standings');
    await host.rpc('play_party_again', { p_game: show.id });
    check((await stateOf(host, show.id)).game.status === 'lobby', 'host can play again');
    await host.rpc('end_party', { p_game: show.id });
    await host.rpc('end_party', { p_game: spyGame.id });
    check(await expectError(third.rpc('join_party_by_code', { p_code: spyGame.code }), 'PARTY_NOT_FOUND'), 'an ended game cannot be joined');

    // Show categories: Colours / Symbols free, own cards for Premium only; 4 or 5 cards.
    const cat = await host.rpc('create_party', { p_kind: 'show', p_rounds: 3 });
    check((await stateOf(host, cat.id)).game.options.category === 'colors', 'Show starts with the Colours category');
    await host.rpc('set_party_options', { p_game: cat.id, p_category: 'symbols', p_items: null, p_title: null });
    check((await stateOf(host, cat.id)).game.options.category === 'symbols', 'Show: Symbols category saved for everyone');
    check(await expectError(host.rpc('set_party_options', { p_game: cat.id, p_category: 'custom', p_items: [{ e: '🍕', n: 'Pizza' }, { e: '🍔', n: 'Burger' }, { e: '🌮', n: 'Taco' }], p_title: 'Food' }), 'PREMIUM_ONLY'),
      'own Show cards need Premium');
    check(await expectError(host.rpc('set_party_options', { p_game: cat.id, p_category: 'fruits', p_items: null, p_title: null }), 'INVALID_CATEGORY'), 'old categories are gone');
    check(await expectError(friend.rpc('set_party_options', { p_game: cat.id, p_category: 'colors', p_items: null, p_title: null }), 'NOT_HOST'), 'only the host picks the category');
    await host.rpc('end_party', { p_game: cat.id });
    {
      const s5 = await host.rpc('create_party', { p_kind: 'show', p_rounds: 3, p_options: { cards: 5 } });
      await joinParty(friend, s5.code, host);
      await joinParty(third, s5.code, host);
      await host.rpc('start_party', { p_game: s5.id });
      const st5 = await stateOf(host, s5.id);
      check(st5.game.options.cards === 5 && (st5.me.hand ?? []).length === 5, 'Show with 5 cards deals 5 cards each');
      // a player still passing leaves mid-round: the round is dealt again to the two left (full sets again)
      await third.rpc('leave_party', { p_game: s5.id });
      const rd = await Promise.all([stateOf(host, s5.id), stateOf(friend, s5.id)]);
      const kinds = {};
      for (const x of rd) for (const c of x.me.hand ?? []) kinds[c] = (kinds[c] ?? 0) + 1;
      check(rd[0].game.status === 'playing' && rd[0].game.phase === 'pass' && Object.values(kinds).length === 2 && Object.values(kinds).every((n) => n === 5),
        'a player leaving mid-round: the cards are dealt again as full sets to the rest');
      await host.rpc('end_party', { p_game: s5.id });
    }

    // Royal Pachisi: 2 players, roll + move until someone brings all 4 tokens home.
    const coinsBefore = { host: await coinsOf(host), friend: await coinsOf(friend) };
    const lg = await host.rpc('create_party', { p_kind: 'ludo', p_rounds: 1, p_entry: 50, p_options: { maxPlayers: 4, stars: true } });
    await joinParty(friend, lg.code, host);
    await host.rpc('start_party', { p_game: lg.id });
    let ls = await stateOf(host, lg.id);
    check(ls.game.status === 'playing' && ls.game.state.turn === ls.me.userId, 'Royal Pachisi starts with 2 players, host first');
    check(Object.values(ls.game.state.sides).sort().join(',') === '0,2', '2 players sit on opposite sides');
    check(await expectError(friend.rpc('ludo_roll', { p_game: lg.id }), 'NOT_YOUR_TURN'), 'only the player whose turn it is can roll');
    const duo = { [ls.me.userId]: host, [(await stateOf(friend, lg.id)).me.userId]: friend };
    let rollsOk = true, outOk = true, captures = 0;
    for (let i = 0; i < 1500 && ls.game.status === 'playing'; i++) {
      const turn = ls.game.state.turn;
      const who = duo[turn];
      if (ls.game.phase === 'roll') {
        const before = ls.game.state.tokens[turn].slice();
        await who.rpc('ludo_roll', { p_game: lg.id });
        ls = await stateOf(host, lg.id);
        const r = ls.game.state.rolled;
        if (!r || r.roll < 1 || r.roll > 6) rollsOk = false;
        if (r && r.roll !== 6 && before.every((x) => x === -1) && ls.game.state.tokens[turn].some((x) => x !== -1)) outOk = false;
      } else {
        const toks = ls.game.state.tokens[turn];
        const roll = ls.game.state.roll;
        const ks = toks.map((x, j) => ((x === -1 && roll === 6) || (x >= 0 && x + roll <= 56) ? j : -1)).filter((j) => j >= 0);
        let moved = false;
        for (const k of ks) {
          try { await who.rpc('ludo_move', { p_game: lg.id, p_token: k }); moved = true; break; }
          catch (err) { if (!String(err.message).includes('INVALID_MOVE')) throw err; }
        }
        if (!moved) await sleep(21000);
        ls = await stateOf(host, lg.id);
        captures += ls.game.state.last?.captured?.length ?? 0;
      }
    }
    check(rollsOk, 'every roll is 1–6');
    check(outOk, 'a token leaves the yard only on a 6');
    check(ls.game.status === 'finished' && Object.values(ls.game.state.tokens[ls.game.state.winnerId] ?? []).every((x) => x === 56),
      `all 4 tokens home wins (${captures} capture(s))`);
    const hostWon = ls.game.state.winnerId === ls.me.userId;
    const hostNow = await coinsOf(host), friendNow = await coinsOf(friend);
    check(hostNow === coinsBefore.host + (hostWon ? 50 : -50) && friendNow === coinsBefore.friend + (hostWon ? -50 : 50),
      `entry 50 coins each, winner takes the 100 pot (host ${coinsBefore.host}→${hostNow}, friend ${coinsBefore.friend}→${friendNow})`);
    await friend.rpc('send_party_chat', { p_game: lg.id, p_body: 'Good luck!' });
    check((await host.rpc('get_party_chat', { p_game: lg.id })).some((m) => m.body === 'Good luck!'), 'party games have chat');
    const gl = (await host.rpc('get_party_chat', { p_game: lg.id })).find((m) => m.body === 'Good luck!');
    const pr = await host.rpc('send_party_chat', { p_game: lg.id, p_body: 'You too!', p_reply: gl.id });
    check(pr.replyTo?.id === gl.id, 'party chat replies carry the quoted message');
    await friend.rpc('mark_party_chat_read', { p_game: lg.id, p_last_id: pr.id });
    check((await host.rpc('get_party_chat_reads', { p_game: lg.id })).some((r) => r.lastReadId >= pr.id), 'party chat: seen ticks');
    check(await expectError(friend.rpc('delete_party_chat_message', { p_id: pr.id }), 'NOT_YOUR_MESSAGE'), 'party chat: only the sender can delete');
    await host.rpc('end_party', { p_game: lg.id });
    {
      const amt = await host.rpc('create_party', { p_kind: 'spy', p_rounds: 3, p_entry: 25, p_options: { stake: 'amount', amount: 50 } });
      const amtState = await host.rpc('get_party_state', { p_game: amt.id });
      check(amtState.game.options?.stake === 'amount' && Number(amtState.game.options?.amount) === 50 && amtState.game.entryCoins === 0, 'party Play for ₹ Amount: ₹50 saved, no coins charged');
      await host.rpc('leave_party', { p_game: amt.id });
    }
    {
      const pub = await host.rpc('create_party', { p_kind: 'show', p_rounds: 3, p_options: { public: true } });
      const priv = await host.rpc('create_party', { p_kind: 'show', p_rounds: 3, p_options: { public: false } });
      const listed = await friend.rpc('get_public_parties', { p_kind: 'show' });
      check(listed.some((x) => x.id === pub.id) && !listed.some((x) => x.id === priv.id), 'a public party game is listed for others, a private one is not');
      check((await friend.rpc('join_party', { p_code: pub.code })).status === 'member', 'a public party game lets a player in at once');
      check((await friend.rpc('join_party', { p_code: priv.code })).status === 'pending', 'a private party game waits for the host');
      await host.rpc('respond_party_join', { p_game: priv.id, p_user: (await friend.rpc('get_me')).id, p_accept: true });
      check((await friend.rpc('party_join_status', { p_game: priv.id })).status === 'member', 'host accepted → the player is in');
      for (const g of [pub, priv]) { await friend.rpc('leave_party', { p_game: g.id }); await host.rpc('leave_party', { p_game: g.id }); }
    }

    // Colour Rush: 3 players, play a matching card or draw, until one hand is empty.
    const rg = await host.rpc('create_party', { p_kind: 'rush', p_rounds: 1, p_entry: 0, p_options: { maxPlayers: 6, hand: 7, stack: true } });
    await joinParty(friend, rg.code, host);
    await joinParty(third, rg.code, host);
    await host.rpc('start_party', { p_game: rg.id });
    let rsx = await stateOf(host, rg.id);
    check(rsx.game.status === 'playing' && (rsx.me.hand ?? []).length === 7, 'Colour Rush deals 7 cards each');
    const ids = {};
    for (const p of [host, friend, third]) ids[(await stateOf(p, rg.id)).me.userId] = p;
    const notMe = Object.keys(ids).find((u) => u !== rsx.game.state.turn);
    check(await expectError(ids[notMe].rpc('rush_draw', { p_game: rg.id }), 'NOT_YOUR_TURN'), 'only the player whose turn it is can draw');
    const col = (c) => (c >= 64 ? -1 : Math.floor(c / 16)), val = (c) => (c >= 64 ? c : c % 16);
    let playsOk = true, plays = 0;
    for (let i = 0; i < 600 && rsx.game.status === 'playing'; i++) {
      const p = ids[rsx.game.state.turn];
      const mine = await stateOf(p, rg.id);
      const g = mine.game.state, hand = mine.me.hand ?? [];
      const ok = (c) => g.pending > 0 ? (g.pendingKind === '2' ? val(c) === 12 : c === 65) : c >= 64 || col(c) === g.color || val(c) === val(g.top);
      if (mine.game.phase === 'drawn') {
        const c = hand[g.drawnIdx];
        if (c !== undefined && ok(c)) await p.rpc('rush_play', { p_game: rg.id, p_index: g.drawnIdx, p_color: c >= 64 ? 0 : null, p_last: hand.length === 2 });
        else await p.rpc('rush_pass', { p_game: rg.id });
      } else {
        const k = hand.findIndex(ok);
        if (k >= 0) {
          const before = g.top;
          await p.rpc('rush_play', { p_game: rg.id, p_index: k, p_color: hand[k] >= 64 ? 1 : null, p_last: hand.length === 2 });
          const after = (await stateOf(host, rg.id)).game.state;
          if (after.top !== hand[k] && after.top === before) playsOk = false;
          plays++;
        } else await p.rpc('rush_draw', { p_game: rg.id });
      }
      rsx = await stateOf(host, rg.id);
    }
    check(playsOk && plays > 0, `matching cards are accepted (${plays} plays)`);
    check(rsx.game.status === 'finished', 'Colour Rush ends when a hand is empty');
    await host.rpc('end_party', { p_game: rg.id }).catch(() => undefined);
    {
      const r2 = await host.rpc('create_party', { p_kind: 'rush', p_rounds: 1, p_options: {} });
      await joinParty(friend, r2.code, host);
      await host.rpc('start_party', { p_game: r2.id });
      const h = (await stateOf(host, r2.id));
      const t2 = h.game.state;
      const bad = (h.me.hand ?? []).findIndex((c) => c < 64 && Math.floor(c / 16) !== t2.color && c % 16 !== t2.top % 16);
      if (t2.turn === h.me.userId && bad >= 0) check(await expectError(host.rpc('rush_play', { p_game: r2.id, p_index: bad, p_color: null, p_last: false }), 'CANT_PLAY_CARD'), 'a card that does not match is refused');
      await host.rpc('end_party', { p_game: r2.id });
    }
  } finally {
    await third.rpc('delete_my_account').catch(() => undefined);
  }
} finally {
  // A run that stops half-way must not leave its public test room listed as live.
  for (const id of openRooms) await host.rpc('end_room', { p_room: id }).catch(() => undefined);
  await host.rpc('delete_my_account').catch(() => undefined);
  await friend.rpc('delete_my_account').catch(() => undefined);
}

console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
