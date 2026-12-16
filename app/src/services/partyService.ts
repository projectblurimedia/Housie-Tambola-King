import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';
import type { DrawOp } from '@/state/drawBus';

/** Runs a call that is cancelled after `ms` (it then throws TIMEOUT). */
async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    return await run(ctl.signal);
  } finally {
    clearTimeout(timer);
  }
}

export type PartyKind = 'spy' | 'show' | 'snakes' | 'chamma' | 'draw' | 'biz';

/** Players per game: [min, max]. Board games are one game (no rounds). */
export const PARTY_LIMITS: Record<PartyKind, [number, number]> = { spy: [3, 12], show: [3, 10], snakes: [2, 10], chamma: [2, 4], draw: [2, 12], biz: [2, 6] };
/** Turn-based games: one game or a series of games (wins), no rounds of points. */
export const isBoardGame = (k: PartyKind) => k === 'snakes' || k === 'chamma';
export type PartyStatus = 'lobby' | 'playing' | 'finished' | 'closed';
/** lobby · spy: clue, vote, reveal · show: pass, show, reveal · done */
export type PartyPhase = 'lobby' | 'clue' | 'vote' | 'pass' | 'show' | 'reveal' | 'turn' | 'throw' | 'move' | 'choose' | 'draw' | 'roll' | 'buy' | 'act' | 'auction' | 'done';



export interface PartyPlayer {
  userId: string;
  name: string;
  avatarKey: string;
  seat: number;
  score: number;
  active: boolean;
  paid: number;
  /** Show: this player has chosen the card to pass this turn. */
  picked: boolean | null;
}

export interface ShowResult {
  userId: string;
  place: number | null;
  points: number;
}

/** Public round state — never another player's role or hand. */
export interface PartyRoundState {
  /** Find the Spy: every word written (shown at the vote), then the reveal: the spy, the word
   *  ("English|Telugu"), caught or not, votes per player, who voted whom, points this round. */
  clues?: { userId: string; text: string }[];
  spyId?: string | null;
  caught?: boolean;
  /** Find the Spy reveal: caught (more right votes) / escaped (more wrong) / draw; right / wrong vote counts. */
  result?: 'caught' | 'escaped' | 'draw';
  right?: number;
  wrong?: number;
  /** Every finished game: the players and scores when it ended (kept even if someone leaves after). */
  final?: { userId: string; name: string; avatarKey: string; seat: number; score: number; active: boolean }[];
  tally?: Record<string, number>;
  votes?: Record<string, string>;
  firstId?: string;
  color?: number;
  shows?: string[];
  /** Show: the kind each player showed with (userId → card) */
  showColors?: Record<string, number>;
  results?: ShowResult[];
  // Board games
  order?: string[];
  turn?: string;
  winnerId?: string;
  /** Snakes & Ladders: square per player (0 = not on the board yet). */
  pos?: Record<string, number>;
  roll?: number;
  sixes?: number;
  /** Last move (both board games); at = server time in seconds. */
  last?: {
    userId: string;
    at: number;
    roll?: number;
    from: number;
    mid?: number;
    to: number;
    pawn?: number;
    throw?: number;
    captured?: { userId: string; pawn: number }[];
    /** Ashta Chamma: a second pawn (8 bringing two in), and every pawn that moved as a group. */
    pawn2?: number | null;
    pawns?: number[];
    count?: number;
  };
  /** Ashta Chamma */
  pawns?: Record<string, number[]>;
  cut?: Record<string, boolean>;
  sides?: Record<string, number>;
  throw?: number | null;
  seeds?: boolean[];
  thrownAt?: number;
  /** Board-game series: games won so far, and who won the last game. */
  wins?: Record<string, number>;
  roundWinners?: string[] | null;
  thrownBy?: string;
  /** Board games: turns the server had to play for each player (3 = out). */
  misses?: Record<string, number>;
  winners?: string[];
  payout?: { pot: number; each: number };
  /** Ashta Chamma options (copied in at the start). */
  start?: 'enter' | 'board';
  safe?: 'corners' | 'straight';
  teams?: boolean;
  needCut?: boolean;
  /** Draw & Guess: who draws, the turn (0 …) of turns, who guessed (in order) and their points,
   *  the word as blanks + hint letters, when the turn ends (server seconds), the word at the reveal. */
  drawer?: string;
  turns?: number;
  guessed?: string[];
  points?: Record<string, number>;
  ends?: number;
  mask?: string;
  drawTime?: number;
  startedAt?: number;
  hintsShown?: number;
  word?: string;
  /** Business */
  cash?: Record<string, number>;
  owner?: Record<string, string>;
  level?: Record<string, number>;
  mort?: Record<string, boolean>;
  jail?: Record<string, number>;
  out?: string[];
  dice?: number[];
  doubles?: number;
  round?: number;
  maxRounds?: number;
  log?: BizLogEntry[];
  trade?: BizTrade | null;
  card?: { u: string; c: number; at: number };
  /** Business: the map the game is on, and a running auction (top bid, by whom, ends in server seconds) */
  map?: string;
  auction?: { tile: number; bid: number; by: string | null; ends: number; bids?: { by: string; n: number }[] } | null;
  /** The turn number whose turn ends by itself (prison / Vacation). */
  autoEnd?: number;
}

/** Business: one line of the game log. */
export interface BizLogEntry {
  t: 'start' | 'rent' | 'tax' | 'card' | 'buy' | 'build' | 'jail' | 'broke' | 'trade' | 'vacation' | 'out' | 'auction' | 'sell';
  /** card deck (t treasure / s surprise), why someone is out */
  d?: 't' | 's';
  why?: 'broke' | 'idle' | 'kicked' | 'left';
  u: string;
  to?: string;
  n?: number;
  tile?: number;
  c?: number;
}
/** Business: an open trade offer. */
export interface BizTrade {
  from: string;
  to: string;
  give: number[];
  giveCash: number;
  get: number[];
  getCash: number;
  at: number;
}

export interface ShowItem {
  e?: string;
  n: string;
}

/** Show's card category: built-in, or the host's own items. */
export interface PartyOptions {
  // Snakes & Ladders: layout (level + 1 of 5), board design (0–8) and pictures in the squares
  /** Snakes: board layout 0–14; Business: 'grout' | 'gold' look */
  board?: number | string;
  /** Business: random play order (default on) or the order they joined. */
  shuffle?: boolean;
  theme?: number;
  icons?: boolean;
  // Play for ₹ Amount (score only; no coins move)
  stake?: 'amount';
  amount?: number;
  /** Public = listed on the game's page for anyone to join; private (default) = code only. */
  public?: boolean;
  // Ashta Chamma
  start?: 'enter' | 'board';
  safe?: 'corners' | 'straight';
  teams?: boolean;
  needCut?: boolean;
  // Draw & Guess / Business: seat limit chosen by the host
  maxPlayers?: number;
  // Find the Spy: seconds to write a word, seconds to vote
  clueTime?: number;
  voteTime?: number;
  // Draw & Guess
  drawTime?: number;
  hints?: number;
  choices?: number;
  // Business: map, starting cash, round limit (0 = none)
  map?: 'world' | 'pairs' | 'quads' | 'sides';
  /** Business: a place nobody buys goes to auction (default on) */
  auction?: boolean;
  /** Business: each player's colour (userId → c0–c9), picked from the header */
  tokens?: Record<string, string>;
  cash?: number;
  maxRounds?: number;
  /** Business: taxes and fees wait on Vacation; rent while the owner is in prison */
  vacationCash?: boolean;
  jailRent?: boolean;
  /** Business: mortgage places (on) or sell them back to the bank for half (off) */
  mortgage?: boolean;
  /** Ashta Chamma board look 0–10 / Business board look 0–12 (0 = free; premium = admin preview) */
  look?: number;
  // Show
  category?: string;
  title?: string;
  items?: ShowItem[];
}

export interface PartyState {
  game: {
    id: string;
    code: string;
    kind: PartyKind;
    hostId: string | null;
    status: PartyStatus;
    rounds: number;
    roundNo: number;
    /** The room's name (optional, like Housie's) and the host's name for "Ravi's game". */
    title?: string | null;
    hostName?: string | null;
    phase: PartyPhase;
    turnNo: number;
    state: PartyRoundState;
    options: PartyOptions;
    deadline: string | null;
    /** Play coins each player pays at the start (0 = free); the winners share the pot. */
    entryCoins: number;
    pot: number;
  };
  players: PartyPlayer[];
  me: { userId: string; role: string | null; hand: number[] | null; pick: number | null; coins: number; clue?: string | null; vote?: string | null };
  /** Private game: players waiting for the host to let them in (only the host gets these). */
  requests?: { userId: string; name: string; avatarKey: string }[];
  serverNow: string;
}

export type PartyJoinResult = { id: string; status: 'member' | 'pending'; kind?: PartyKind };
export type PartyJoinStatus = { status: 'member' | 'pending' | 'rejected' | 'cancelled' | 'none'; kind?: PartyKind; title?: string | null; host?: string; started?: boolean };

export interface PartyChatMessage {
  id: number;
  userId: string;
  name: string;
  avatarKey: string;
  body: string;
  at: string;
  /** The message this one replies to. */
  replyTo?: import('@/types/api').ChatReplyTo | null;
  /** Deleted for everyone by its sender. */
  deleted?: boolean;
  reactions?: import('@/types/api').ChatReaction[] | null;
}

/** A public game waiting in the lobby (listed on the game's page). */
export interface PublicParty {
  id: string;
  code: string;
  kind: PartyKind;
  title?: string | null;
  host: string;
  hostAvatar: string;
  players: number;
  max: number;
  entry: number;
  rounds: number;
  stake: 'free' | 'coins' | 'amount';
  amount: number | null;
}

/** One player's line in a saved finished game. */
export interface PartyStanding {
  userId: string;
  name: string;
  avatarKey: string;
  score: number;
  wins: number;
  left: boolean;
}

/** "Your games": a game I'm in now, or (historyId set) a finished game saved for me. */
export interface MyParty {
  id: string | null;
  code: string;
  kind: PartyKind;
  status: PartyStatus;
  title?: string | null;
  host?: string | null;
  isHost: boolean;
  players: number;
  historyId?: string;
  rounds?: number;
  finishedAt?: string;
  standings?: PartyStanding[];
  winners?: string[];
}

/** Party games: points only. Every rule runs on the server. */
export const partyService = {
  async create(kind: PartyKind, rounds: number, entry = 0, options: PartyOptions | null = null): Promise<{ id: string; code: string }> {
    return unwrap(await supabase.rpc('create_party', { p_kind: kind, p_rounds: rounds, p_entry: entry, p_options: options })) as { id: string; code: string };
  },
  /** Join by code: a public game lets me in; a private one asks the host (status pending). */
  async join(code: string): Promise<PartyJoinResult> {
    return unwrap(await supabase.rpc('join_party', { p_code: code })) as PartyJoinResult;
  },
  async joinStatus(id: string): Promise<PartyJoinStatus> {
    return unwrap(await supabase.rpc('party_join_status', { p_game: id })) as PartyJoinStatus;
  },
  async respondJoin(id: string, userId: string, accept: boolean): Promise<void> {
    unwrap(await supabase.rpc('respond_party_join', { p_game: id, p_user: userId, p_accept: accept }));
  },
  async cancelJoin(id: string): Promise<void> {
    unwrap(await supabase.rpc('cancel_party_join', { p_game: id }));
  },
  async state(id: string): Promise<PartyState> {
    return unwrap(await supabase.rpc('get_party_state', { p_game: id })) as PartyState;
  },
  async publicGames(kind: PartyKind): Promise<PublicParty[]> {
    return (unwrap(await supabase.rpc('get_public_parties', { p_kind: kind })) as PublicParty[]) ?? [];
  },
  async mine(): Promise<MyParty[]> {
    return (unwrap(await supabase.rpc('get_my_parties')) as MyParty[]) ?? [];
  },
  /** Remove a finished game from my "Your games" (others keep theirs). */
  async hideHistory(historyId: string): Promise<void> {
    unwrap(await supabase.rpc('hide_party_history', { p_id: historyId }));
  },
  async leave(id: string): Promise<void> {
    unwrap(await supabase.rpc('leave_party', { p_game: id }));
  },
  async remove(id: string, userId: string): Promise<void> {
    unwrap(await supabase.rpc('remove_party_player', { p_game: id, p_user: userId }));
  },
  async start(id: string): Promise<void> {
    unwrap(await supabase.rpc('start_party', { p_game: id }));
  },
  async playAgain(id: string): Promise<void> {
    unwrap(await supabase.rpc('play_party_again', { p_game: id }));
  },
  async end(id: string): Promise<void> {
    unwrap(await supabase.rpc('end_party', { p_game: id }));
  },
  /** Find the Spy: my word about the secret word, then my vote. */
  /** The speaker is typing their word (others see "X is typing…"). */
  async spyTyping(id: string): Promise<void> {
    unwrap(await supabase.rpc('spy_typing', { p_game: id }));
  },
  async spyClue(id: string, text: string): Promise<void> {
    unwrap(await supabase.rpc('spy_clue', { p_game: id, p_text: text }));
  },
  async spyVote(id: string, target: string): Promise<void> {
    unwrap(await supabase.rpc('spy_vote', { p_game: id, p_target: target }));
  },
  async pick(id: string, index: number): Promise<void> {
    unwrap(await supabase.rpc('show_pick', { p_game: id, p_index: index }));
  },
  async callShow(id: string): Promise<void> {
    unwrap(await supabase.rpc('show_call', { p_game: id }));
  },
  async setOptions(id: string, category: string, items: ShowItem[] | null, title: string | null): Promise<void> {
    unwrap(await supabase.rpc('set_party_options', { p_game: id, p_category: category, p_items: items, p_title: title }));
  },
  async roll(id: string): Promise<void> {
    unwrap(await supabase.rpc('snakes_roll', { p_game: id }));
  },
  async throwSeeds(id: string): Promise<void> {
    unwrap(await supabase.rpc('chamma_throw', { p_game: id }));
  },
  /** Draw & Guess: the drawer picks word n of the choices. */
  async drawChoose(id: string, index: number): Promise<void> {
    unwrap(await supabase.rpc('draw_choose', { p_game: id, p_index: index }));
  },
  /** Draw & Guess: the drawer sends a batch of drawing steps (saved in order, sent to everyone). */
  async drawPush(id: string, turn: number, ops: DrawOp[]): Promise<number> {
    // A hung call on a weak network must never stop the drawing (owner, 2026-12-05): give up after 5 s and send again.
    return withTimeout(5000, async (signal) => Number(unwrap(await supabase.rpc('draw_push', { p_game: id, p_turn: turn, p_ops: ops }).abortSignal(signal))));
  },
  /**
   * Draw & Guess, every second on a watching phone: the server's turn / phase / drawer and every
   * drawing batch of my turn after `after` (none when my turn is out of date).
   */
  async drawSync(id: string, turn: number, after: number): Promise<{ turn: number | null; phase: string; status: string; drawer: string | null; ops: { seq: number; ops: DrawOp[] }[] }> {
    return withTimeout(4000, async (signal) =>
      unwrap(await supabase.rpc('draw_sync', { p_game: id, p_turn: turn, p_after: after }).abortSignal(signal)) as { turn: number | null; phase: string; status: string; drawer: string | null; ops: { seq: number; ops: DrawOp[] }[] },
    );
  },
  /** Draw & Guess: every drawing batch of this turn after `after` (a late or disconnected phone catches up). */
  async drawOpsSince(id: string, turn: number, after: number): Promise<{ seq: number; ops: DrawOp[] }[]> {
    return (unwrap(await supabase.rpc('draw_ops_since', { p_game: id, p_turn: turn, p_after: after })) ?? []) as { seq: number; ops: DrawOp[] }[];
  },
  /** Draw & Guess: a guess → correct (points, the word), close (one letter off) or wrong. */
  async drawGuess(id: string, text: string): Promise<{ result: 'correct' | 'close' | 'wrong'; points?: number; word?: string }> {
    return unwrap(await supabase.rpc('draw_guess', { p_game: id, p_text: text })) as { result: 'correct' | 'close' | 'wrong'; points?: number; word?: string };
  },
  async bizRoll(id: string): Promise<void> {
    unwrap(await supabase.rpc('biz_roll', { p_game: id }));
  },
  async bizBuy(id: string, buy: boolean): Promise<void> {
    unwrap(await supabase.rpc('biz_buy', { p_game: id, p_buy: buy }));
  },
  async bizBuild(id: string, tile: number, up: boolean): Promise<void> {
    unwrap(await supabase.rpc('biz_build', { p_game: id, p_tile: tile, p_up: up }));
  },
  async bizMortgage(id: string, tile: number, on: boolean): Promise<void> {
    unwrap(await supabase.rpc('biz_mortgage', { p_game: id, p_tile: tile, p_on: on }));
  },
  /** Business, Mortgage off: sell a place back to the bank for half its price. */
  async bizSell(id: string, tile: number): Promise<void> {
    unwrap(await supabase.rpc('biz_sell', { p_game: id, p_tile: tile }));
  },
  async bizBail(id: string): Promise<void> {
    unwrap(await supabase.rpc('biz_bail', { p_game: id }));
  },
  async bizEnd(id: string): Promise<void> {
    unwrap(await supabase.rpc('biz_end', { p_game: id }));
  },
  async bizTrade(id: string, to: string, give: number[], giveCash: number, get: number[], getCash: number): Promise<void> {
    unwrap(await supabase.rpc('biz_trade', { p_game: id, p_to: to, p_give: give, p_give_cash: giveCash, p_get: get, p_get_cash: getCash }));
  },
  /** Business: bid in the running auction (more than the top bid, no more than my cash). */
  async bizBid(id: string, amount: number): Promise<void> {
    unwrap(await supabase.rpc('biz_bid', { p_game: id, p_amount: amount }));
  },
  /** Business: pick my colour (c0–c9; each once). */
  async bizSetToken(id: string, token: string): Promise<void> {
    unwrap(await supabase.rpc('biz_set_token', { p_game: id, p_token: token }));
  },
  /** Business: vote a player out (3+ players; all the others must vote). */
  async bizVoteKick(id: string, target: string): Promise<void> {
    unwrap(await supabase.rpc('biz_vote_kick', { p_game: id, p_target: target }));
  },
  /** 'accepted' / 'declined', or 'stale': the offer was out of date and is cancelled. */
  async bizTradeReply(id: string, accept: boolean): Promise<string> {
    return String(unwrap(await supabase.rpc('biz_trade_reply', { p_game: id, p_accept: accept })) ?? '');
  },
  /** Move one pawn, or a group of count pawns from its square (Ashta Chamma pairs / triples). */
  async movePawn(id: string, pawn: number, count = 1): Promise<void> {
    unwrap(await supabase.rpc('chamma_move_group', { p_game: id, p_pawn: pawn, p_count: count }));
  },
  async chat(id: string): Promise<PartyChatMessage[]> {
    return ((unwrap(await supabase.rpc('get_party_chat', { p_game: id })) as PartyChatMessage[] | null) ?? []);
  },
  /** How far each player has read the chat (for ✓ / ✓✓ seen ticks). */
  async chatReads(id: string): Promise<Record<string, number>> {
    const rows = (unwrap(await supabase.rpc('get_party_chat_reads', { p_game: id })) as { userId: string; lastReadId: number }[] | null) ?? [];
    return Object.fromEntries(rows.map((r) => [r.userId, Number(r.lastReadId)]));
  },
  async markChatRead(id: string, lastId: number): Promise<void> {
    unwrap(await supabase.rpc('mark_party_chat_read', { p_game: id, p_last_id: lastId }));
  },
  /** React to a message (same emoji again = take it off); returns the message's reactions. */
  async reactChat(messageId: number, emoji: string): Promise<import('@/types/api').ChatReaction[]> {
    return (unwrap(await supabase.rpc('react_party_chat', { p_id: messageId, p_emoji: emoji })) as import('@/types/api').ChatReaction[] | null) ?? [];
  },
  async deleteChat(messageId: number): Promise<void> {
    unwrap(await supabase.rpc('delete_party_chat_message', { p_id: messageId }));
  },
  async sendChat(id: string, body: string, replyTo?: number | null): Promise<PartyChatMessage> {
    return unwrap(await supabase.rpc('send_party_chat', { p_game: id, p_body: body, p_reply: replyTo ?? null })) as PartyChatMessage;
  },
  async chatTyping(id: string): Promise<void> {
    unwrap(await supabase.rpc('party_chat_typing', { p_game: id }));
  },
  async nudge(id: string): Promise<void> {
    unwrap(await supabase.rpc('party_nudge', { p_game: id }));
  },
};
