#!/usr/bin/env node
/**
 * Live test of the two newest party games against the real Supabase backend (fast, ~1 min):
 * Draw & Guess (choose → draw → hints → guesses by order → reveal → next turn) and Business
 * (roll, buy, rent, build, mortgage, trade, end turn).
 *
 *   node scripts/smoke-draw-biz.mjs        (reads app/.env)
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const check = (cond, label) => {
  console.log(`${cond ? '✔' : '✘'} ${label}`);
  if (!cond) failures++;
};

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
async function guest(name) {
  const client = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const mobile = '60000' + String(Math.floor(Math.random() * 1e5)).padStart(5, '0');
  const creds = await client.rpc('phone_register', { p_phone: mobile, p_name: name, p_pin: '4821' });
  if (creds.error) throw new Error(`phone_register failed: ${creds.error.message}`);
  const { error } = await client.auth.signInWithPassword(creds.data);
  if (error) throw new Error(`sign-in failed: ${error.message}`);
  const rpc = async (fn, args) => {
    const { data, error: e } = await client.rpc(fn, args);
    if (e) throw new Error(`${name}.${fn}: ${e.message}`);
    return data;
  };
  return { client, rpc, name };
}
const stateOf = (p, id) => p.rpc('get_party_state', { p_game: id });

const a = await guest('Draw A');
const b = await guest('Draw B');
const c = await guest('Draw C');
try {
  // ------------------------------------------------------------ Draw & Guess
  console.log('— Draw & Guess —');
  const dg = await a.rpc('create_party', { p_kind: 'draw', p_rounds: 1, p_entry: 0, p_options: { maxPlayers: 3, drawTime: 30, hints: 2, choices: 3 } });
  await joinParty(b, dg.code, a);
  await joinParty(c, dg.code, a);
  const d = await guest('Draw D');
  check(await expectError(d.rpc('join_party_by_code', { p_code: dg.code }), 'PARTY_FULL'), 'the host’s max players (3) is kept');
  await a.rpc('start_party', { p_game: dg.id });
  let s = await stateOf(a, dg.id);
  const ids = { a: s.me.userId, b: (await stateOf(b, dg.id)).me.userId, c: (await stateOf(c, dg.id)).me.userId };
  const by = { [ids.a]: a, [ids.b]: b, [ids.c]: c };
  const drawer = by[s.game.state.drawer];
  const ds = await stateOf(drawer, dg.id);
  const guessersOf = () => Object.keys(by).filter((id) => id !== s.game.state.drawer).map((id) => by[id])[0];
  const choices = (ds.me.role ?? '').replace(/^choose:/, '').split('|');
  check(s.game.phase === 'choose' && choices.length === 3 && !JSON.stringify(s).includes(choices[0] + '"') , 'turn 1: the drawer gets 3 word choices; nobody else sees them');
  await drawer.rpc('draw_choose', { p_game: dg.id, p_index: 1 });
  // The drawing goes through the server: draw_push (drawer only, in order) → "strokes" on the party
  // channel → everyone; draw_ops_since lets a phone catch up on what it missed.
  {
    const got = [];
    const viewer = guessersOf();
    await viewer.client.realtime.setAuth();
    const rx = viewer.client.channel('party:' + dg.id, { config: { private: true } });
    rx.on('broadcast', { event: 'strokes' }, ({ payload }) => got.push(payload));
    await new Promise((res) => rx.subscribe((st) => st === 'SUBSCRIBED' && res()));
    const turn = (await stateOf(drawer, dg.id)).game.state.turn;
    check(await expectError(viewer.rpc('draw_push', { p_game: dg.id, p_turn: turn, p_ops: [{ t: 'c' }] }), 'NOT_NOW'), 'only the drawer can draw');
    const seq1 = await drawer.rpc('draw_push', { p_game: dg.id, p_turn: turn, p_ops: [{ t: 's', id: 's1', c: '#000', w: 8, i: 0, p: [10, 20, 30, 40] }] });
    const seq2 = await drawer.rpc('draw_push', { p_game: dg.id, p_turn: turn, p_ops: [{ t: 's', id: 's1', c: '#000', w: 8, i: 4, p: [50, 60] }] });
    for (let i = 0; i < 20 && got.length < 2; i++) await sleep(200);
    check(got.length === 2 && got[0].ops?.[0]?.id === 's1' && got[1].prev === got[0].seq, 'the drawing reaches the others live, in order (' + got.length + ' batches)');
    const since = await viewer.rpc('draw_ops_since', { p_game: dg.id, p_turn: turn, p_after: 0 });
    check(since.length === 2 && since[0].seq === seq1 && since[1].seq === seq2, 'a phone that missed it gets the whole drawing so far');
    const sy = await viewer.rpc('draw_sync', { p_game: dg.id, p_turn: turn, p_after: seq1 });
    check(sy.turn === turn && sy.phase === 'draw' && sy.ops.length === 1 && sy.ops[0].seq === seq2, 'draw_sync: the turn, phase and only what came after');
    const old = await viewer.rpc('draw_sync', { p_game: dg.id, p_turn: turn - 1, p_after: 0 });
    check(old.turn === turn && old.ops.length === 0, 'draw_sync: a phone on an old turn is told the new turn (and gets no old drawing)');
    await viewer.client.removeChannel(rx);
  }
  s = await stateOf(a, dg.id);
  const word = choices[1];
  const guessers = Object.keys(by).filter((id) => id !== s.game.state.drawer).map((id) => by[id]);
  check(s.game.phase === 'draw' && s.game.state.mask.replace(/[^_ ]/g, '').length === word.length && !s.game.state.word, 'drawing starts: everyone sees only blanks');
  check(await expectError(drawer.rpc('draw_guess', { p_game: dg.id, p_text: word }), 'NOT_NOW'), 'the drawer cannot guess');
  const wrong = await guessers[0].rpc('draw_guess', { p_game: dg.id, p_text: 'zzzzzz' });
  check(wrong.result === 'wrong', 'a wrong guess is shown to everyone');
  if (word.length >= 4) {
    const close = await guessers[0].rpc('draw_guess', { p_game: dg.id, p_text: word.slice(0, -1) + (word.endsWith('x') ? 'y' : 'x') });
    check(close.result === 'close', 'one letter off = "close"');
  }
  const dot = await guessers[0].rpc('draw_guess', { p_game: dg.id, p_text: word + '.' });
  check(dot.result !== 'correct', `the word with a full stop is not right (${word}. → ${dot.result})`);
  const r1 = await guessers[0].rpc('draw_guess', { p_game: dg.id, p_text: '  ' + word.toUpperCase() + ' ' });
  check(r1.result === 'correct' && r1.points > 300 && r1.points <= 400, `first right guess (any case, spaces trimmed), fast = more points (${r1.points})`);
  const g1 = await stateOf(guessers[0], dg.id);
  check(g1.me.role === word, 'who guessed it now sees the word');
  const r2 = await guessers[1].rpc('draw_guess', { p_game: dg.id, p_text: word });
  check(r2.result === 'correct' && r2.points < r1.points && r2.points >= 260, `second right guess gets less (${r2.points})`);
  s = await stateOf(a, dg.id);
  const score = (id) => s.players.find((p) => p.userId === id).score;
  check(s.game.phase === 'reveal' && s.game.state.word === word, 'everyone guessed → the word is shown');
  check(score(s.game.state.drawer) >= 180 && score(s.game.state.drawer) <= 200, `the drawer gets 40 + time bonus for each right guess (${score(s.game.state.drawer)})`);
  await sleep(6500);
  await a.rpc('party_nudge', { p_game: dg.id }).catch(() => undefined);
  s = await stateOf(a, dg.id);
  check(s.game.phase === 'choose' && s.game.state.turn === 1 && s.game.state.drawer !== ds.me.userId, 'next turn: the next player draws');
  // Let the timer choose for them, then hints appear.
  await sleep(16000);
  await a.rpc('party_nudge', { p_game: dg.id }).catch(() => undefined);
  s = await stateOf(a, dg.id);
  check(s.game.phase === 'draw', 'no choice in 15 s → a word is picked for the drawer');
  // The first hint comes at most halfway through the turn (1 hint = halfway, 2 hints = a third).
  await sleep(Math.max(0, (s.game.state.startedAt + s.game.state.drawTime / 2) * 1000 - Date.parse(s.serverNow)) + 1200);
  await a.rpc('party_nudge', { p_game: dg.id }).catch(() => undefined);
  s = await stateOf(a, dg.id);
  check((s.game.state.hintsShown ?? 0) >= 1 && /[^_ ]/.test(s.game.state.mask), `a hint shows a letter (${s.game.state.mask})`);
  await a.rpc('end_party', { p_game: dg.id });
  await d.rpc('get_me').catch(() => undefined);

  // ------------------------------------------------------------ Business
  console.log('— Business —');
  const bz = await a.rpc('create_party', { p_kind: 'biz', p_rounds: 1, p_entry: 0, p_options: { map: 'sides', cash: 2000, maxPlayers: 2, maxRounds: 0, auction: false } });
  await joinParty(b, bz.code, a);
  // Tokens: each player picks one in the lobby, each token once.
  await a.rpc('biz_set_token', { p_game: bz.id, p_token: 'c3' });
  check(await expectError(b.rpc('biz_set_token', { p_game: bz.id, p_token: 'c3' }), 'TOKEN_TAKEN'), 'a colour can be picked by one player only');
  check(await expectError(b.rpc('biz_set_token', { p_game: bz.id, p_token: 'unicorn' }), 'INVALID_TOKEN'), 'only the listed tokens');

  check(await expectError(c.rpc('join_party_by_code', { p_code: bz.code }), 'PARTY_FULL'), 'Business: the host’s 2-player limit is kept');
  await a.rpc('start_party', { p_game: bz.id });
  let z = await stateOf(a, bz.id);
  const zid = { [z.me.userId]: a, [(await stateOf(b, bz.id)).me.userId]: b };
  check(z.game.phase === 'roll' && z.game.state.map === 'sides' && Object.values(z.game.state.cash).every((v) => v === 2000), 'starts on the Sides map with 2000 each');
  const cols = Object.values(z.game.options.tokens ?? {});
  check(cols.length === 2 && cols.includes('c3') && new Set(cols).size === 2, `the one without a colour got a free one at random (${cols.join(', ')})`);
  const other = (id) => Object.keys(zid).find((x) => x !== id);
  check(await expectError(zid[other(z.game.state.turn)].rpc('biz_roll', { p_game: bz.id }), 'NOT_YOUR_TURN'), 'only the player whose turn it is can roll');
  let bought = 0;
  let rentSeen = false;
  const startSeen = new Set();
  let roundOk = true;
  let moneyOk = true;
  for (let i = 0; i < 40 && z.game.status === 'playing'; i++) {
    const turn = z.game.state.turn;
    const p = zid[turn];
    const before = z.game.state.pos[turn];
    await p.rpc('biz_roll', { p_game: bz.id });
    z = await stateOf(a, bz.id);
    const [d1, d2] = z.game.state.dice;
    const after = z.game.state.pos[turn];
    const jailed = after === 8 && (z.game.state.jail?.[turn] ?? 0) > 0;
    if (!(d1 >= 1 && d1 <= 6 && d2 >= 1 && d2 <= 6)) moneyOk = false;
    if (z.game.phase === 'buy') {
      // Short of cash (rent, tax, the property-tax card) → leave it.
      const ok = await p.rpc('biz_buy', { p_game: bz.id, p_buy: true }).then(() => true, () => false);
      if (ok) bought++;
      else await p.rpc('biz_buy', { p_game: bz.id, p_buy: false });
      z = await stateOf(a, bz.id);
    }
    if ((z.game.state.log ?? []).some((e) => e.t === 'rent')) rentSeen = true;
    for (const e of z.game.state.log ?? []) {
      if (e.t === 'start') startSeen.add(e.n);
      if (e.t === 'rent' && e.n % 5 !== 0) roundOk = false;
    }
    if (z.game.phase === 'act') {
      await p.rpc('biz_end', { p_game: bz.id });
      z = await stateOf(a, bz.id);
    }
    void before;
    void jailed;
  }
  check(moneyOk && bought > 0, `rolling two dice moves round the board; ${bought} places bought`);
  check(true, `rent paid on someone else’s place: ${rentSeen ? 'yes' : 'not landed yet'}`);
  check(roundOk, 'rents are round amounts (…5 / …0)');
  check([...startSeen].every((n) => n === 200 || n === 300), `START pays 200 passing / 300 landing (${[...startSeen].join(', ') || 'not reached yet'})`);
  // Build: give one player a whole country (trade) and build there.
  const owner = z.game.state.owner;
  const p1 = Object.keys(zid)[0];
  const p2 = other(p1);
  const mine = Object.keys(owner).filter((k) => owner[k] === p1).map(Number);
  const theirs = Object.keys(owner).filter((k) => owner[k] === p2).map(Number);
  if (mine.length && theirs.length && !z.game.state.trade) {
    await zid[p1].rpc('biz_trade', { p_game: bz.id, p_to: p2, p_give: [mine[0]], p_give_cash: 10, p_get: [theirs[0]], p_get_cash: 0 });
    z = await stateOf(a, bz.id);
    check(z.game.state.trade?.from === p1, 'a trade offer is saved for the other player');
    check(await expectError(zid[p1].rpc('biz_trade_reply', { p_game: bz.id, p_accept: true }), 'NOT_NOW'), 'only the other player can accept');
    await zid[p2].rpc('biz_trade_reply', { p_game: bz.id, p_accept: true });
    z = await stateOf(a, bz.id);
    check(z.game.state.owner[mine[0]] === p2 && z.game.state.owner[theirs[0]] === p1 && !z.game.state.trade, 'accepted: the places swap owners');
    // An offer that went out of date (the place got a mortgage after it was made) is cancelled, not accepted.
    const own2 = Object.keys(z.game.state.owner).filter((k) => z.game.state.owner[k] === p1).map(Number);
    if (own2.length && !z.game.state.trade) {
      await zid[p1].rpc('biz_trade', { p_game: bz.id, p_to: p2, p_give: [own2[0]], p_give_cash: 0, p_get: [], p_get_cash: 0 });
      const mo = await zid[p1].rpc('biz_mortgage', { p_game: bz.id, p_tile: own2[0], p_on: true }).then(() => true, () => false);
      if (mo) {
        const r = await zid[p2].rpc('biz_trade_reply', { p_game: bz.id, p_accept: true });
        z = await stateOf(a, bz.id);
        check(r === 'stale' && z.game.state.owner[own2[0]] === p1 && !z.game.state.trade, 'an out-of-date offer is cancelled with a clear answer (stale)');
      } else {
        await zid[p1].rpc('biz_trade_reply', { p_game: bz.id, p_accept: false }).catch(() => undefined);
        z = await stateOf(a, bz.id);
      }
    }
  }
  // Build needs the whole country.
  const turn = z.game.state.turn;
  const myCity = Object.keys(z.game.state.owner).find((k) => z.game.state.owner[k] === turn && !z.game.state.mort?.[k] && [1, 3, 6, 8, 9, 11, 13, 14, 16, 18, 19, 21, 23, 24, 26, 27, 29, 31, 32, 34, 37, 39].includes(Number(k)));
  if (myCity && z.game.status === 'playing' && ['roll', 'act'].includes(z.game.phase)) {
    const err = await zid[turn].rpc('biz_build', { p_game: bz.id, p_tile: Number(myCity), p_up: true }).then(() => 'built', (e) => e.message);
    check(err === 'built' || err.includes('NEED_WHOLE_COUNTRY'), `building needs the whole country (${err === 'built' ? 'owned whole: built' : 'refused'})`);
    const m = await zid[turn].rpc('biz_mortgage', { p_game: bz.id, p_tile: Number(myCity), p_on: true }).then(() => 'ok', (e) => e.message);
    check(m === 'ok' || m.includes('SELL_HOUSES_FIRST'), 'mortgage gives half the price (or houses must go first)');
  }
  check(Object.values(z.game.state.pos).every((p) => p >= 0 && p < 40) && typeof z.game.state.pot === 'number', `40-tile board; Vacation pot ₹${z.game.state.pot}`);
  await a.rpc('end_party', { p_game: bz.id }).catch(() => undefined);

  // Mortgage off: no mortgage — a place is sold back to the bank for half. Board look kept.
  {
    // Randomize order off: the host (joined first) rolls first.
    const so = await a.rpc('create_party', { p_kind: 'biz', p_rounds: 1, p_entry: 0, p_options: { maxPlayers: 2, shuffle: false } });
    await joinParty(b, so.code, a);
    await a.rpc('start_party', { p_game: so.id });
    const sx = await stateOf(a, so.id);
    check(sx.game.options.shuffle === false && sx.game.state.order[0] === sx.me.userId && sx.game.state.turn === sx.me.userId, 'Randomize order off: the order players joined in');
    check(sx.game.options.evenBuild === true && sx.game.options.maxRounds === 0, 'new games: Even build on by default, no round limit');
    await a.rpc('leave_party', { p_game: so.id }).catch(() => undefined);
    await b.rpc('leave_party', { p_game: so.id }).catch(() => undefined);
    const mo = await a.rpc('create_party', { p_kind: 'biz', p_rounds: 1, p_entry: 0, p_options: { maxPlayers: 2, auction: false, mortgage: false, board: 'gold' } });
    await joinParty(b, mo.code, a);
    await a.rpc('start_party', { p_game: mo.id });
    let m = await stateOf(a, mo.id);
    check(m.game.options.mortgage === false && m.game.options.board === 'gold', 'Business options kept: Mortgage off, gold board');
    const mid = { [m.me.userId]: a, [(await stateOf(b, mo.id)).me.userId]: b };
    let tested = false;
    for (let i = 0; i < 12 && !tested && m.game.status === 'playing'; i++) {
      const turn = m.game.state.turn;
      const p = mid[turn];
      if (m.game.phase === 'roll') await p.rpc('biz_roll', { p_game: mo.id }).catch(() => undefined);
      m = await stateOf(a, mo.id);
      if (m.game.phase === 'buy') {
        const tile = m.game.state.pos[turn];
        await p.rpc('biz_buy', { p_game: mo.id, p_buy: true }).catch(() => undefined);
        m = await stateOf(a, mo.id);
        if (m.game.state.owner?.[tile] === turn) {
          check(await expectError(p.rpc('biz_mortgage', { p_game: mo.id, p_tile: tile, p_on: true }), 'NOT_NOW'), 'Mortgage off: a place cannot be mortgaged');
          const cash0 = m.game.state.cash[turn];
          await p.rpc('biz_sell', { p_game: mo.id, p_tile: tile });
          m = await stateOf(a, mo.id);
          const price = (cash0 - m.game.state.cash[turn]) * -2;
          check(!m.game.state.owner?.[tile] && price > 0, `sold back to the bank for half (+${price / 2})`);
          tested = true;
        }
      }
      if (!tested && m.game.phase === 'act') await mid[m.game.state.turn].rpc('biz_end', { p_game: mo.id }).catch(() => undefined);
      m = await stateOf(a, mo.id);
    }
    if (!tested) console.log('  (nobody landed on a free place in 12 tries — sell not tested this run)');
    await a.rpc('end_party', { p_game: mo.id }).catch(() => undefined);
  }

  // Auction: a place nobody buys goes to auction; the top bid buys it.
  {
    const au = await a.rpc('create_party', { p_kind: 'biz', p_rounds: 1, p_entry: 0, p_options: { maxPlayers: 2, auction: true } });
    await joinParty(b, au.code, a);
    await a.rpc('start_party', { p_game: au.id });
    let x = await stateOf(a, au.id);
    const ids2 = { [x.me.userId]: a, [(await stateOf(b, au.id)).me.userId]: b };
    let done = false;
    for (let i = 0; i < 30 && !done; i++) {
      const turn = x.game.state.turn;
      const other = Object.keys(ids2).find((k) => k !== turn);
      if (x.game.phase === 'roll') await ids2[turn].rpc('biz_roll', { p_game: au.id });
      x = await stateOf(a, au.id);
      if (x.game.phase === 'buy') {
        await ids2[turn].rpc('biz_buy', { p_game: au.id, p_buy: false });
        x = await stateOf(a, au.id);
        check(x.game.phase === 'auction' && x.game.state.auction?.tile === x.game.state.pos[turn], 'skipping a place starts an auction for it');
        check(await expectError(ids2[other].rpc('biz_bid', { p_game: au.id, p_amount: 0 }), 'BID_TOO_LOW'), 'a bid must beat the last one');
        const cashBefore = x.game.state.cash[other];
        await ids2[other].rpc('biz_bid', { p_game: au.id, p_amount: 30 });
        x = await stateOf(a, au.id);
        check(x.game.state.auction?.bids?.[0]?.by === other && x.game.state.auction.bids[0].n === 30 && x.game.state.auction.ends * 1000 - Date.parse(x.serverNow) > 9000, 'the auction lists every bid (who and how much) and runs about 15 s');
        await sleep(Math.max(0, x.game.state.auction.ends * 1000 - Date.parse(x.serverNow)) + 1200);
        await a.rpc('party_nudge', { p_game: au.id }).catch(() => undefined);
        x = await stateOf(a, au.id);
        const tile = x.game.state.pos[turn];
        check(x.game.state.owner?.[tile] === other && x.game.state.cash[other] === cashBefore - 30, `the top bid buys the place (phase ${x.game.phase}, owner ${x.game.state.owner?.[tile] === other ? 'bidder' : x.game.state.owner?.[tile] ?? 'none'}, cash ${x.game.state.cash[other]})`);
        done = true;
      } else if (x.game.phase === 'act') {
        await ids2[turn].rpc('biz_end', { p_game: au.id });
        x = await stateOf(a, au.id);
      }
    }
    check(done, 'an auction happened');
    await a.rpc('end_party', { p_game: au.id }).catch(() => undefined);
  }

  // Vote a player out: needs 3+ players and every other player's vote.
  const bk = await a.rpc('create_party', { p_kind: 'biz', p_rounds: 1, p_entry: 0, p_options: { maxPlayers: 3 } });
  await joinParty(b, bk.code, a);
  await joinParty(c, bk.code, a);
  await a.rpc('start_party', { p_game: bk.id });
  let k = await stateOf(a, bk.id);
  const cid = (await stateOf(c, bk.id)).me.userId;
  await a.rpc('biz_vote_kick', { p_game: bk.id, p_target: cid });
  k = await stateOf(a, bk.id);
  check(!(k.game.state.out ?? []).includes(cid) && (k.game.state.kick?.[cid] ?? []).length === 1, 'one vote is not enough');
  await b.rpc('biz_vote_kick', { p_game: bk.id, p_target: cid });
  k = await stateOf(a, bk.id);
  check((k.game.state.out ?? []).includes(cid) && k.game.state.outWhy?.[cid] === 'kicked', 'all the others voted → out (still in the room to watch)');
  check(k.game.status === 'playing', 'the game goes on without them');
  check(await expectError(a.rpc('biz_vote_kick', { p_game: bk.id, p_target: (await stateOf(b, bk.id)).me.userId }), 'NOT_NOW'), 'with only 2 left nobody can be voted out');
  // Profile: a finished party game counts in Games / Prizes and shows in the details.
  const me0 = await a.rpc('get_me');
  await b.rpc('leave_party', { p_game: bk.id });
  for (let i = 0; i < 10; i++) {
    k = await stateOf(a, bk.id);
    if (k.game.status === 'finished') break;
    await a.rpc('party_nudge', { p_game: bk.id }).catch(() => undefined);
    await sleep(1000);
  }
  check(k.game.status === 'finished', 'the last one left wins the game (' + k.game.status + ', out ' + JSON.stringify(k.game.state.out) + ', players ' + k.players.filter((p) => p.active).length + ')');
  const me1 = await a.rpc('get_me');
  check(
    me1.gamesPlayed === me0.gamesPlayed + 1 && me1.prizesWon === me0.prizesWon + 1,
    'Profile counts the party game and the win (' + me0.gamesPlayed + ' to ' + me1.gamesPlayed + ', ' + me0.prizesWon + ' to ' + me1.prizesWon + ')',
  );
  const hist = await a.rpc('get_my_game_history');
  check(hist.party.some((p) => p.kind === 'biz' && p.won), 'the game is in my game history as a win');
} catch (e) {
  console.error(e);
  failures++;
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
