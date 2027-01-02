import * as Haptics from 'expo-haptics';
import { requireOptionalNativeModule } from 'expo';
import { FAST_PRIZES, LINE_PRIZES, COLUMN_PRIZES, PrizeType } from '@/game/engine/ticket';

export type PrizeSound = 'fast' | 'line' | 'column' | 'fullhouse';

const SOURCES: Record<PrizeSound, number> = {
  fast: require('../../assets/sounds/fast.wav'),
  line: require('../../assets/sounds/line.wav'),
  column: require('../../assets/sounds/column.wav'),
  fullhouse: require('../../assets/sounds/fullhouse.wav'),
};

export function soundFor(prize: PrizeType): PrizeSound {
  if (prize === 'full_house') return 'fullhouse';
  if (FAST_PRIZES.includes(prize)) return 'fast';
  if (LINE_PRIZES.includes(prize)) return 'line';
  if (COLUMN_PRIZES.includes(prize)) return 'column';
  return 'fast';
}

/** Several prizes on one number play one sound: Full Housie wins, then lines, columns, fast. */
const PRIORITY: PrizeSound[] = ['fullhouse', 'line', 'column', 'fast'];
export function pickSound(prizes: PrizeType[]): PrizeSound {
  const kinds = new Set(prizes.map(soundFor));
  return PRIORITY.find((k) => kinds.has(k)) ?? 'fast';
}

type Player = { play: () => void; seekTo: (s: number) => Promise<void> | void; volume: number };
type AudioModule = {
  createAudioPlayer: (source: number) => Player;
  setAudioModeAsync?: (mode: Record<string, unknown>) => Promise<void>;
};

/**
 * expo-audio is loaded lazily: builds made before it was added have no native module, and
 * they fall back to a haptic pattern. The native module must be checked FIRST — requiring a
 * package whose native side is missing is a fatal error in Metro (try/catch can't stop it).
 */
let audio: AudioModule | null | undefined;
function loadAudio(): AudioModule | null {
  if (audio !== undefined) return audio;
  if (!requireOptionalNativeModule('ExpoAudio')) {
    audio = null;
    return audio;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    audio = require('expo-audio') as AudioModule;
    // In-game sounds only: never background / lock-screen media (owner, 2026-12-01: a music-app
    // style play / pause notification appeared, and closing it stopped the game music).
    audio.setAudioModeAsync?.({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => undefined);
  } catch {
    audio = null;
  }
  return audio;
}

const players: Partial<Record<PrizeSound, Player>> = {};

const HAPTIC_PATTERNS: Record<PrizeSound, number[]> = {
  fast: [0, 90, 180],
  line: [0, 220],
  column: [0, 120, 240],
  fullhouse: [0, 150, 300, 450, 700],
};

export function playPrizeSound(kind: PrizeSound, withHaptics = true) {
  const mod = loadAudio();
  let played = false;
  if (mod) {
    try {
      const player = players[kind] ?? (players[kind] = mod.createAudioPlayer(SOURCES[kind]));
      player.volume = 1;
      Promise.resolve(player.seekTo(0)).catch(() => undefined);
      player.play();
      played = true;
    } catch {
      played = false;
    }
  }
  // Vibrate only when the player has vibration on (never as a stand-in for sound).
  if (withHaptics) {
    HAPTIC_PATTERNS[kind].forEach((ms) =>
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined), ms),
    );
  }
}

const STRIKE_SOURCE: number = require('../../assets/sounds/strike.wav');
let strikePlayer: Player | null = null;

/** Short "pop" when a player strikes a number (sound only; the strike already gives a haptic). */
export function playStrikeSound() {
  const mod = loadAudio();
  if (!mod) return;
  try {
    strikePlayer = strikePlayer ?? mod.createAudioPlayer(STRIKE_SOURCE);
    strikePlayer.volume = 0.7;
    Promise.resolve(strikePlayer.seekTo(0)).catch(() => undefined);
    strikePlayer.play();
  } catch {
    // No audio in this build.
  }
}

export type GameSound = 'dice' | 'step' | 'winSpy' | 'winShow' | 'winRush' | 'winLudo' | 'move' | 'cut' | 'home' | 'deal' | 'reveal' | 'right' | 'wrong' | 'pass' | 'pick' | 'show' | 'lucky' | 'safe' | 'tick' | 'missed'
  // Draw & Guess and Business: their own sounds (owner, 2026-12-03)
  | 'drawTurn' | 'drawPick' | 'drawCorrect' | 'drawDing' | 'drawClose' | 'drawReveal' | 'winDraw'
  | 'bizDice' | 'bizBuy' | 'bizCoins' | 'bizCard' | 'bizJail' | 'bizBuild' | 'bizTrade' | 'bizTurn' | 'bizSet' | 'winBiz' | 'bizStart' | 'bizBust' | 'playerLeft'
  // Housie lobby steps: Choose tickets / I'm ready come up (owner, 2026-12-18; scripts/make-lobby-sounds.cjs)
  | 'lobbyTickets' | 'lobbyReady'
  // Colour Rush cards: shuffle, a card dealt, a card put down, my hand fanning open (Kenney Casino Audio, CC0) + my turn
  | 'rushShuffle' | 'rushDeal' | 'rushPlace' | 'rushFan' | 'rushTurn' | 'rushSwap' | 'rushLast' | 'roundStart' | 'roundOver' | 'spyWord'
  // Challenges (scripts/make-challenge-sounds.cjs): a step of today's tasks done, a day / the challenge done
  | 'challengeStep' | 'challengeDay';
const GAME_SOURCES: Record<GameSound, number> = {
  dice: require('../../assets/sounds/dice.wav'),
  lobbyTickets: require('../../assets/sounds/lobby_tickets.wav'),
  lobbyReady: require('../../assets/sounds/lobby_ready.wav'),
  // Turn timer (scripts/make-timer-sounds.cjs): a tick for each of my last 5 seconds, a buzz when a turn is missed.
  tick: require('../../assets/sounds/tick.wav'),
  missed: require('../../assets/sounds/missed.wav'),
  step: require('../../assets/sounds/step.wav'),
  // Each party game's winner (owner's picks; scripts/make-win-sounds.cjs): Find the Spy (was Find Seeta) = shehnai + dhol,
  // Show = rock victory, Colour Rush = guitar hero, Royal Pachisi = steel drum party.
  winSpy: require('../../assets/sounds/win_seeta.wav'),
  winShow: require('../../assets/sounds/win_show.wav'),
  winRush: require('../../assets/sounds/win_rush.wav'),
  winLudo: require('../../assets/sounds/win_ludo.wav'),
  winDraw: require('../../assets/sounds/win_draw.wav'),
  winBiz: require('../../assets/sounds/win_biz.wav'),
  drawTurn: require('../../assets/sounds/draw_turn.wav'),
  drawPick: require('../../assets/sounds/draw_pick.wav'),
  drawCorrect: require('../../assets/sounds/draw_correct.wav'),
  drawDing: require('../../assets/sounds/draw_ding.wav'),
  drawClose: require('../../assets/sounds/draw_close.wav'),
  drawReveal: require('../../assets/sounds/draw_reveal.wav'),
  // scripts/make-party-event-sounds.cjs: the game starts, someone is out, someone leaves
  bizStart: require('../../assets/sounds/biz_start.wav'),
  bizBust: require('../../assets/sounds/biz_bust.wav'),
  playerLeft: require('../../assets/sounds/player_left.wav'),
  bizDice: require('../../assets/sounds/biz_dice.wav'),
  bizBuy: require('../../assets/sounds/biz_buy.wav'),
  bizCoins: require('../../assets/sounds/biz_coins.wav'),
  bizCard: require('../../assets/sounds/biz_card.wav'),
  bizJail: require('../../assets/sounds/biz_jail.wav'),
  bizBuild: require('../../assets/sounds/biz_build.wav'),
  bizTrade: require('../../assets/sounds/biz_trade.wav'),
  bizTurn: require('../../assets/sounds/biz_turn.wav'),
  bizSet: require('../../assets/sounds/biz_set.wav'),
  move: require('../../assets/sounds/step.wav'),
  cut: require('../../assets/sounds/cut.wav'),
  home: require('../../assets/sounds/home.wav'),
  // Find the Spy (deal, reveal, right, wrong)
  deal: require('../../assets/sounds/deal.wav'),
  reveal: require('../../assets/sounds/reveal.wav'),
  right: require('../../assets/sounds/right.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  // Show
  pass: require('../../assets/sounds/pass.wav'),
  pick: require('../../assets/sounds/pick.wav'),
  show: require('../../assets/sounds/show.wav'),
  // A six (Royal Pachisi) / a wild card (Colour Rush)
  lucky: require('../../assets/sounds/lucky.wav'),
  safe: require('../../assets/sounds/safe.wav'),
  rushShuffle: require('../../assets/sounds/rush_shuffle.wav'),
  rushDeal: require('../../assets/sounds/rush_deal.wav'),
  rushPlace: require('../../assets/sounds/rush_place.wav'),
  rushFan: require('../../assets/sounds/rush_fan.wav'),
  rushTurn: require('../../assets/sounds/lobby_ready.wav'),
  rushSwap: require('../../assets/sounds/rush_swap.wav'),
  rushLast: require('../../assets/sounds/rush_last.wav'),
  roundStart: require('../../assets/sounds/round_start.wav'),
  roundOver: require('../../assets/sounds/round_over.wav'),
  spyWord: require('../../assets/sounds/spy_word.wav'),
  challengeStep: require('../../assets/sounds/challenge_step.wav'),
  challengeDay: require('../../assets/sounds/challenge_day.wav'),
};
const gamePlayers: Partial<Record<GameSound, Player>> = {};
const GAME_VOLUME: Record<GameSound, number> = { dice: 0.95, step: 0.5, winSpy: 0.9, winShow: 0.9, winRush: 0.9, winLudo: 0.9, move: 0.55, cut: 0.9, home: 0.85, deal: 0.7, reveal: 0.8, right: 0.9, wrong: 0.8, pass: 0.6, pick: 0.5, show: 0.95, lucky: 0.85, safe: 0.8, tick: 0.7, missed: 0.8,
  winDraw: 0.9, winBiz: 0.9, drawTurn: 0.7, drawPick: 0.6, drawCorrect: 0.85, drawDing: 0.6, drawClose: 0.7, drawReveal: 0.8,
  bizStart: 0.9, bizBust: 0.9, playerLeft: 0.85, bizDice: 0.9, bizBuy: 0.8, bizCoins: 0.7, bizCard: 0.8, bizJail: 0.85, bizBuild: 0.75, bizTrade: 0.8, bizTurn: 0.6, bizSet: 0.9, lobbyTickets: 0.8, lobbyReady: 0.85,
  rushShuffle: 0.85, rushDeal: 0.7, rushPlace: 0.85, rushFan: 0.6, rushTurn: 0.85, rushSwap: 0.9, rushLast: 0.95, roundStart: 0.5, roundOver: 0.6, spyWord: 0.75, challengeStep: 0.8, challengeDay: 0.85 };

/**
 * Board-game effects: dice, a pop per square, capture and home (Royal Pachisi); deal / pick (Colour Rush).
 * Only when the player has Sounds on (Profile); silent on builds without the audio module.
 */
/**
 * Each party game's own sounds in groups the player can switch off in that game's ☰ menu (owner, 2027-01-01).
 * Round / winner sounds stay under "Prize & game sounds".
 */
export const PARTY_SOUND_GROUPS: Record<string, { key: string; icon: string; sounds: GameSound[] }[]> = {
  rush: [
    { key: 'cards', icon: 'albums', sounds: ['rushShuffle', 'rushDeal', 'rushPlace', 'rushFan', 'rushSwap'] },
    { key: 'turn', icon: 'notifications', sounds: ['rushTurn', 'rushLast', 'tick', 'missed', 'lucky'] },
  ],
  ludo: [
    { key: 'dice', icon: 'cube', sounds: ['dice', 'lucky'] },
    { key: 'moves', icon: 'footsteps', sounds: ['step', 'move', 'cut', 'home', 'safe'] },
    { key: 'turn', icon: 'notifications', sounds: ['tick', 'missed'] },
  ],
  biz: [
    { key: 'dice', icon: 'cube', sounds: ['bizDice'] },
    { key: 'money', icon: 'cash', sounds: ['bizBuy', 'bizCoins', 'bizBuild', 'bizTrade', 'bizSet', 'bizCard', 'bizJail', 'step'] },
    { key: 'turn', icon: 'notifications', sounds: ['bizTurn', 'tick', 'missed'] },
  ],
  draw: [
    { key: 'guess', icon: 'chatbubble-ellipses', sounds: ['drawCorrect', 'drawDing', 'drawClose', 'drawReveal'] },
    { key: 'turn', icon: 'notifications', sounds: ['drawTurn', 'drawPick', 'tick', 'missed'] },
  ],
  spy: [
    { key: 'words', icon: 'chatbubble-ellipses', sounds: ['spyWord', 'reveal', 'right', 'wrong', 'pass'] },
    { key: 'turn', icon: 'notifications', sounds: ['tick', 'missed'] },
  ],
  show: [
    { key: 'cards', icon: 'albums', sounds: ['deal', 'pass', 'pick', 'show'] },
    { key: 'turn', icon: 'notifications', sounds: ['tick', 'missed', 'lucky'] },
  ],
};
let activeParty: string | null = null;
/** The party game on screen (its ☰ menu switches apply to it); null when none. */
export function setActivePartyKind(kind: string | null) {
  activeParty = kind;
}

export function playGameSound(kind: GameSound) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useSettingsStore } = require('@/state/settingsStore') as typeof import('@/state/settingsStore');
  const st = useSettingsStore.getState();
  if (!st.sounds) return;
  if (activeParty) {
    const g = PARTY_SOUND_GROUPS[activeParty]?.find((x) => x.sounds.includes(kind));
    if (g && st.soundOff?.[`${activeParty}:${g.key}`]) return;
  }
  const mod = loadAudio();
  if (!mod) return;
  try {
    const player = gamePlayers[kind] ?? (gamePlayers[kind] = mod.createAudioPlayer(GAME_SOURCES[kind]));
    player.volume = GAME_VOLUME[kind];
    Promise.resolve(player.seekTo(0)).catch(() => undefined);
    player.play();
  } catch {
    // No audio in this build.
  }
}

// ─── App-wide sounds (owner, 2026-11-30; scripts/make-app-sounds.cjs) ─────────────────────────
// Every button: the cork pop (L7). No internet: the "oops" tone (B13). Music: Bouncy party (N5), looped.
type UiSound = 'tap' | 'error';
const UI_SOURCES: Record<UiSound, number> = {
  tap: require('../../assets/sounds/ui_tap.wav'),
  error: require('../../assets/sounds/ui_error.wav'),
};
const UI_VOLUME: Record<UiSound, number> = { tap: 0.55, error: 0.9 };
const uiPlayers: Partial<Record<UiSound, Player>> = {};

/** Button tap / error sound — only when Sounds is on; silent on builds without the audio module. */
export function playUiSound(kind: UiSound) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useSettingsStore } = require('@/state/settingsStore') as typeof import('@/state/settingsStore');
  const st = useSettingsStore.getState();
  // Taps follow the Button sounds switch; the error tone follows Sounds.
  if (kind === 'tap' ? !st.buttonSounds : !st.sounds) return;
  const mod = loadAudio();
  if (!mod) return;
  try {
    const p = uiPlayers[kind] ?? (uiPlayers[kind] = mod.createAudioPlayer(UI_SOURCES[kind]));
    p.volume = UI_VOLUME[kind];
    Promise.resolve(p.seekTo(0)).catch(() => undefined);
    p.play();
  } catch {
    // No audio in this build.
  }
}

/** Wraps a press handler so the tap sound plays first (undefined stays undefined). */
export function withTap<A extends unknown[]>(fn?: (...args: A) => void): ((...args: A) => void) | undefined {
  if (!fn) return undefined;
  return (...args: A) => {
    playUiSound('tap');
    fn(...args);
  };
}

const MUSIC_SOURCE: number = require('../../assets/sounds/music_party.wav');
type LoopPlayer = Player & { loop?: boolean; pause?: () => void; setActiveForLockScreen?: (active: boolean) => void };
let musicPlayer: LoopPlayer | null = null;
let musicWanted = false;
/**
 * Builds before 1.2.2 show the looping music as an "unknown song" media notification (the audio
 * library registered every player with Android; fixed natively in 1.2.2 — patches/expo-audio).
 * On those builds the background music stays off so the notification never appears.
 */
function musicSafeBuild(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rv = String((require('expo-updates') as { runtimeVersion?: string | null }).runtimeVersion ?? '');
    const [a, b, c] = rv.split('.').map((x) => parseInt(x, 10) || 0);
    // 1.2.2 shipped the ready-made audio module (the media-session patch was not compiled in);
    // 1.2.3 builds expo-audio from the patched source.
    return a > 1 || (a === 1 && (b > 2 || (b === 2 && c >= 3)));
  } catch {
    return false;
  }
}

/** Background music on / off (looped, soft). */
export function setMusicPlaying(on: boolean) {
  musicWanted = on;
  const mod = loadAudio();
  if (!mod) return;
  if (on && !musicSafeBuild()) return;
  try {
    if (on) {
      if (!musicPlayer) {
        musicPlayer = mod.createAudioPlayer(MUSIC_SOURCE) as LoopPlayer;
        musicPlayer.loop = true;
        // No media notification / lock-screen controls for the background music.
        try {
          musicPlayer.setActiveForLockScreen?.(false);
        } catch {
          // Older audio module: nothing to switch off.
        }
      }
      musicPlayer.volume = 0.22;
      musicPlayer.play();
      // A brand-new install can still be setting up audio when the first play() comes: try again.
      const p = musicPlayer;
      setTimeout(() => {
        try {
          if (musicWanted && p === musicPlayer && !(p as LoopPlayer & { playing?: boolean }).playing) p.play();
        } catch {
          // ignore
        }
      }, 2500);
    } else musicPlayer?.pause?.();
  } catch {
    // No audio in this build.
  }
}

// ─── Winner celebrations: one sound each (scripts/make-celebration-sounds.cjs, 2026-12-10) ─────
const CELEBRATION_SOURCES: Record<string, number> = {
  rosePetals: require('../../assets/sounds/cel_rosePetals.wav'),
  'W01-A': require('../../assets/sounds/cel_W01-A.wav'),
  'W01-C': require('../../assets/sounds/cel_W01-C.wav'),
  'W02-B': require('../../assets/sounds/cel_W02-B.wav'),
  'W03-B': require('../../assets/sounds/cel_W03-B.wav'),
  'W04-B': require('../../assets/sounds/cel_W04-B.wav'),
  'W05-A': require('../../assets/sounds/cel_W05-A.wav'),
  'W05-B': require('../../assets/sounds/cel_W05-B.wav'),
  'W06-B': require('../../assets/sounds/cel_W06-B.wav'),
  'W06-C': require('../../assets/sounds/cel_W06-C.wav'),
  'W07-A': require('../../assets/sounds/cel_W07-A.wav'),
  'W09-B': require('../../assets/sounds/cel_W09-B.wav'),
  'W09-C': require('../../assets/sounds/cel_W09-C.wav'),
  'W10-C': require('../../assets/sounds/cel_W10-C.wav'),
  'W13-A': require('../../assets/sounds/cel_W13-A.wav'),
  'W14-A': require('../../assets/sounds/cel_W14-A.wav'),
  'W14-B': require('../../assets/sounds/cel_W14-B.wav'),
  'W14-C': require('../../assets/sounds/cel_W14-C.wav'),
  'W15-A': require('../../assets/sounds/cel_W15-A.wav'),
  'W16-A': require('../../assets/sounds/cel_W16-A.wav'),
  'W16-B': require('../../assets/sounds/cel_W16-B.wav'),
  'N-PK3': require('../../assets/sounds/cel_N-PK3.wav'),
  'N-VL1': require('../../assets/sounds/cel_N-VL1.wav'),
  'N-VL2': require('../../assets/sounds/cel_N-VL2.wav'),
  'N-VL3': require('../../assets/sounds/cel_N-VL3.wav'),
  'N-GX2': require('../../assets/sounds/cel_N-GX2.wav'),
  'N-TR1': require('../../assets/sounds/cel_N-TR1.wav'),
};
// Theme packs (2026-12-11) reuse the sound of the closest celebration.
for (const [pack, src] of Object.entries({"hearts":"N-VL1","kisses":"N-VL2","royal":"W07-A","ice":"W15-A","galaxy":"N-GX2","wood":"rosePetals","obsidian":"W06-C","steel":"W02-B","blackrose":"W03-B","diwali":"W04-B","moon":"W10-C","butterfly":"W16-B","phoenix":"W01-A","neon":"W06-B"})) CELEBRATION_SOURCES[`PK-${pack}`] = CELEBRATION_SOURCES[src];
// Ultra packs (2026-12-20): their own approved winner sounds (Ultra Hearts keeps Ruby heartbeat).
/* eslint-disable @typescript-eslint/no-require-imports */
// 2026-12-25: every ultra sound fitted to exactly 5 s (quiet lead-in removed, tempo tightened, ending kept).
CELEBRATION_SOURCES['PK-uhearts'] = require('../../assets/ultra/u0_win.wav');
CELEBRATION_SOURCES['PK-ukisses'] = require('../../assets/ultra/u1_win.wav');
CELEBRATION_SOURCES['PK-uroyal'] = require('../../assets/ultra/u2_win.wav');
CELEBRATION_SOURCES['PK-uice'] = require('../../assets/ultra/u3_win.wav');
CELEBRATION_SOURCES['PK-ugalaxy'] = require('../../assets/ultra/u4_win.wav');
CELEBRATION_SOURCES['PK-udiamond'] = require('../../assets/ultra/u5_win.wav');
CELEBRATION_SOURCES['PK-usteel'] = require('../../assets/ultra/u6_win.wav');
CELEBRATION_SOURCES['PK-umasq'] = require('../../assets/ultra/u7_win.wav');
CELEBRATION_SOURCES['PK-usakura'] = require('../../assets/ultra/u8_win.wav');
CELEBRATION_SOURCES['PK-urosegold'] = require('../../assets/ultra/u9_win.wav');
CELEBRATION_SOURCES['PK-unoir'] = require('../../assets/ultra/u10_win.wav');
CELEBRATION_SOURCES['PK-ulava'] = require('../../assets/ultra/u11_win.wav');
CELEBRATION_SOURCES['PK-udeep'] = require('../../assets/ultra/u12_win.wav');
CELEBRATION_SOURCES['PK-uneon'] = require('../../assets/ultra/u13_win.wav');
CELEBRATION_SOURCES['PK-ustorm'] = require('../../assets/ultra/u14_win.wav');
/* eslint-enable @typescript-eslint/no-require-imports */
const celebrationPlayers: Record<string, Player> = {};
let celebrationPlaying: Player | null = null;

/** The celebration's own sound (one at a time) — only when Sounds is on; silent without the audio module. */
let celebrationToken = 0;
export function playCelebrationSound(kind: string): number {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useSettingsStore } = require('@/state/settingsStore') as typeof import('@/state/settingsStore');
  if (!useSettingsStore.getState().sounds) return 0;
  const src = CELEBRATION_SOURCES[kind];
  const mod = loadAudio();
  if (!src || !mod) return 0;
  try {
    stopCelebrationSound();
    const p = celebrationPlayers[kind] ?? (celebrationPlayers[kind] = mod.createAudioPlayer(src));
    p.volume = 0.9;
    Promise.resolve(p.seekTo(0)).catch(() => undefined);
    p.play();
    celebrationPlaying = p;
    return ++celebrationToken;
  } catch {
    return 0; // No audio in this build.
  }
}

/** Loads one celebration's sound now (Store / picker preview), so Play starts it without a delay. */
export function warmCelebrationSound(kind: string | null | undefined) {
  const mod = loadAudio();
  if (!kind || !mod || !CELEBRATION_SOURCES[kind] || celebrationPlayers[kind]) return;
  try {
    celebrationPlayers[kind] = mod.createAudioPlayer(CELEBRATION_SOURCES[kind]);
  } catch {
    // No audio in this build.
  }
}

/** Stops the celebration sound (preview closed / another one started). */
/** Stops the celebration sound; with a token, only if that very play is still the one sounding. */
export function stopCelebrationSound(token?: number) {
  if (token && token !== celebrationToken) return;
  try {
    (celebrationPlaying as (Player & { pause?: () => void }) | null)?.pause?.();
  } catch {
    // ignore
  }
  celebrationPlaying = null;
}

/**
 * Loads the prize sounds and the given celebrations' sounds ahead (owner, 2026-12-24: a win lagged —
 * each sound file was only opened the moment it had to play). Spread out so the screen stays smooth.
 */
export function warmGameSounds(celebrations: (string | null | undefined)[]) {
  const mod = loadAudio();
  if (!mod) return;
  const jobs: (() => void)[] = [];
  (Object.keys(SOURCES) as PrizeSound[]).forEach((k) => {
    if (!players[k]) jobs.push(() => (players[k] = mod.createAudioPlayer(SOURCES[k])));
  });
  [...new Set(celebrations.filter((k): k is string => !!k && !!CELEBRATION_SOURCES[k]))].forEach((k) => {
    if (!celebrationPlayers[k]) jobs.push(() => (celebrationPlayers[k] = mod.createAudioPlayer(CELEBRATION_SOURCES[k])));
  });
  jobs.forEach((job, i) =>
    setTimeout(() => {
      try {
        job();
      } catch {
        // No audio in this build.
      }
    }, 600 + i * 250),
  );
}
