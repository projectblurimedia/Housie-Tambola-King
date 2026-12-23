import type { PrizeType } from '@/game/engine/ticket';

export type RoomKind = 'normal' | 'series';
export type RoomVisibility = 'public' | 'private';
export type RoomStatus = 'open' | 'ended';
export type GameStatus = 'lobby' | 'running' | 'finished' | 'cancelled';
export type PrizeStatus = 'open' | 'won' | 'settled' | 'unclaimed';

export interface Me {
  id: string;
  displayName: string;
  avatarKey: string;
  phone: string | null;
  isGuest: boolean;
  language: 'en' | 'te';
  role: 'player' | 'admin';
  /** May use every premium look (the admin, or a player the admin allowed) while nothing is sold. */
  premiumPreview?: boolean;
  /** Admin or an account given the ultra packs (server profiles.ultra_access). */
  ultraAccess?: boolean;
  isBanned: boolean;
  bannedReason: string | null;
  gamesPlayed: number;
  prizesWon: number;
  amountWon: number;
  /** Play coins (no money). */
  coins: number;
  createdAt: string;
  /** When the name may change again (once a day); null = now. */
  nameChangeAt?: string | null;
  /** Premium subscription (no ads, free ticket picks, one theme pack). */
  isPremium?: boolean;
  premiumUntil?: string | null;
  premiumPack?: string | null;
}

export interface Winner {
  userId: string;
  name: string;
  avatarKey: string;
  ticketSerial: number;
  numbers: number[];
  amount?: number;
}

export interface GamePrize {
  prize: PrizeType;
  weight: number;
  amount: number;
  status: PrizeStatus;
  wonAtCall: number | null;
  winners: Winner[];
}

export interface Ticket {
  id: string;
  serial: number;
  cells: number[];
}

export interface RoomMember {
  userId: string;
  name: string;
  avatarKey: string;
  tickets: number;
}

export interface Room {
  id: string;
  code: string;
  title: string;
  kind: RoomKind;
  visibility: RoomVisibility;
  status: RoomStatus;
  hostId: string | null;
  maxPlayers: number;
  ticketPrice: number;
  callIntervalSeconds: number;
  prizes: Partial<Record<PrizeType, number>>;
  seriesLength: number;
  totalGames: number;
  gamesPlayed: number;
  memberCount: number;
  /** Server value; the rule players see is ClaimRule (see claimRule()). */
  /** 'fair' = the Auto rule (server strikes and awards). */
  claimMode: 'fastest' | 'fair';
  /** "Auto hint": called numbers on tickets are highlighted (players still strike them). */
  autoMark: boolean;
  /** Normal rule: a claim waits ~10 s for others to check their tickets before announcing. */
  checkClaims: boolean;
  /** Room chat on (host's choice at creation). */
  chatEnabled: boolean;
  /** Normal rule: seconds everyone gets to check after a claim (5–60, default 10). */
  checkSeconds: number;
  /** Auto hint kind: 'next' = newest number until the next call; 'struck' = every called number until struck. */
  hintMode: HintMode;
  /**
   * Normal rule, "Late claim": 0 = off. K > 0 = during a check, a player who completed the prize
   * on an earlier number and claims within K numbers of completing it wins it instead.
   */
  lateClaimCalls: number;
  /** free = no price / amounts; coins = play coins; amount = casual ₹ just for scoring. */
  stakeMode: 'free' | 'coins' | 'amount';
  /** Most tickets one player may take per game (host's setting, 1–10). */
  maxTickets: number;
}

/**
 * Normal (default): claims are checked for 10 s and same-number completions share.
 * Fastest finger: whoever claims first wins it alone.
 */
export type HintMode = 'next' | 'struck';

export type ClaimRule = 'normal' | 'fastest' | 'auto';
/**
 * Normal: claims are checked, same-number completions share. Fastest finger: first claim wins.
 * Auto: the app strikes every called number and the server awards everyone who completes a
 * prize on the same number (shared) — no tapping.
 */
export const claimRule = (room: Pick<Room, 'checkClaims' | 'claimMode'>): ClaimRule =>
  room.claimMode === 'fair' ? 'auto' : room.checkClaims ? 'normal' : 'fastest';

/** Reactions on a chat message: each emoji with who picked it (most used first). */
export type ChatReaction = { e: string; users: string[] };

export interface ChatMessage {
  id: number;
  reactions?: ChatReaction[] | null;
  userId: string;
  name: string;
  avatarKey: string;
  body: string;
  at: string;
  /** 'join' / 'leave' lines are written by the server when someone joins or leaves; 'tickets' = a picture of a player's tickets. */
  kind?: 'user' | 'join' | 'leave' | 'removed' | 'tickets' | 'host';
  /** Deleted for everyone (body is null then). */
  deleted?: boolean;
  /** kind 'tickets': the shared tickets (numbers from the server, struck numbers from the player). */
  data?: {
    gameNo: number;
    tickets: { serial: number; cells: number[]; marks: number[] }[];
    /** The sender's ticket look (set / theme / strike / shape). */
    look?: { set?: string | null; theme?: string | null; strike?: string | null; shape?: string | null } | null;
  } | null;
  /** The message this one replies to. */
  replyTo?: ChatReplyTo | null;
}

/** A replied message, as the quote in a bubble shows it. */
export interface ChatReplyTo {
  id: number;
  userId: string;
  name: string;
  body: string | null;
  kind?: string;
  deleted?: boolean;
}

/** How far each member has read the room chat (for seen ticks). */
export interface ChatRead {
  userId: string;
  lastReadId: number;
  at?: string;
}

export interface CoinLedgerRow {
  id: number;
  delta: number;
  reason: 'welcome' | 'ticket' | 'refund' | 'prize' | 'admin';
  note: string | null;
  roomTitle: string | null;
  at: string;
}

export interface Game {
  id: string;
  gameNo: number;
  status: GameStatus;
  /** Lobby step: players joining, then everyone picks tickets. */
  /** Lobby steps: players join → tickets → prizes set, everyone confirms ready. */
  phase: 'joining' | 'tickets' | 'ready';
  ticketPrice: number;
  pot: number;
  prizesCustom: boolean;
  ticketCount: number;
  playerCount: number;
  calledNumbers: number[];
  lastCalledAt: string | null;
  nextCallAt: string | null;
  paused: boolean;
  /** A check round is open (after a claim, or the last check after number 90). */
  checkOpen: boolean;
  checkRound: number;
  /** All 90 numbers are out: the last check before the game ends. */
  finalCheck: boolean;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface RoomState {
  serverTime: string;
  room: Room;
  game: Game | null;
  prizes: GamePrize[];
  previousGameId: string | null;
  myTickets: Ticket[];
  members: RoomMember[];
  /** Pending join requests — only filled for the host. */
  joinRequests: { userId: string; name: string; avatarKey: string; requestedAt: string }[];
  /** Ready step: players who confirmed. */
  readyUserIds: string[];
  /** Running game, host view: players who asked to pause in the last minute. */
  pauseRequests?: { userId: string; name: string; at: string }[];
  /** Current check round: players who have checked (or claimed). */
  checkedUserIds: string[];
}

export type JoinStatus = 'member' | 'pending' | 'rejected' | 'none';

export interface JoinResult {
  roomId: string;
  status: 'member' | 'pending';
}

export interface MyJoinStatus {
  status: JoinStatus;
  roomStatus: RoomStatus;
  title: string;
  code: string;
  hostName: string | null;
  hostAvatar: string | null;
}

export interface GameResults {
  gameId: string;
  gameNo: number;
  status: GameStatus;
  pot: number;
  calledCount: number;
  finishedAt: string | null;
  prizes: GamePrize[];
  /** Each player's result for this game, best first. */
  players: { userId: string; name: string; avatarKey: string; tickets: number; spent: number; won: number; net: number }[];
}

/** One finished game: what each player spent / won / net. */
export interface LedgerGame {
  gameId: string;
  gameNo: number;
  finishedAt: string;
  pot: number;
  rows: { userId: string; tickets: number; spent: number; won: number; net: number }[];
}

export interface StandingRow {
  /** Still in the room (false = left; their history stays and continues if they rejoin). */
  isMember?: boolean;
  userId: string;
  name: string;
  avatarKey: string;
  games: number;
  tickets: number;
  spent: number;
  wins: number;
  won: number;
  net: number;
  list: { gameNo: number; prize: PrizeType; amount: number; numbers: number[] }[];
}

export interface PublicRoomSummary {
  id: string;
  code: string;
  title: string;
  kind: RoomKind;
  ticketPrice: number;
  maxPlayers: number;
  memberCount: number;
  seriesLength: number;
  gamesPlayed: number;
  hostName: string | null;
  hostAvatar: string | null;
  gameStatus: GameStatus | null;
  gameNo: number | null;
  isMember: boolean;
}

export interface MyRoomSummary {
  id: string;
  code: string;
  title: string;
  kind: RoomKind;
  status: RoomStatus;
  isHost: boolean;
  gamesPlayed: number;
  totalGames: number;
  memberCount: number;
  joinedAt: string;
  gameStatus: GameStatus | null;
  myWon: number;
  /** Free / coins / ₹ amount (scoring only). */
  stakeMode?: 'free' | 'coins' | 'amount';
  /** false = I played here but left / was removed (history only). */
  isMember?: boolean;
  endedAt?: string | null;
  /** Ended rooms are deleted on this date (admin's clean-up setting). */
  deleteAt?: string | null;
}

export interface AppSettings {
  min_app_version: string;
  maintenance_message: string | null;
}

/** A free name badge earned by playing (G60–G67), with my progress towards it. */
export interface Achievement {
  code: string;
  kind: 'prizes' | 'fullHouse' | 'games' | 'partyWins';
  goal: number;
  have: number;
  earned: boolean;
}
