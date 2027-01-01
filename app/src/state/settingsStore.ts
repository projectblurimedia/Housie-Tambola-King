import { APP_THEMES, applyAppTheme, type AppThemeKey } from '@/theme/colors';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Me } from '@/types/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, { SupportedLanguage } from '@/localization/i18n';
import { toHint, toPalette, type HintColorKey, type StrikeColorKey, type TicketShape, type TicketThemeKey } from '@/theme/ticketThemes';

export type ThemeMode = 'system' | 'light' | 'dark';

/** Pitch/speed variations so the same engine voice can sound different. */
export const VOICE_STYLES = {
  normal: { pitch: 1, rate: 0.9 },
  deep: { pitch: 0.6, rate: 0.82 },
  high: { pitch: 1.5, rate: 0.95 },
  slow: { pitch: 1, rate: 0.68 },
  fast: { pitch: 1.05, rate: 1.15 },
} as const;
export type VoiceStyle = keyof typeof VOICE_STYLES;

/** Caller voice in games: the app language, English, Telugu, or both (each number twice). */
export type CallLanguage = 'app' | 'en' | 'te' | 'both';

interface SettingsState {
  language: SupportedLanguage;
  hasSelectedLanguage: boolean;
  themeMode: ThemeMode;
  /** Speak each called number aloud. */
  voice: boolean;
  haptics: boolean;
  /** Chosen TTS voice identifier per language (null = phone default for that language). */
  voiceByLanguage: Partial<Record<SupportedLanguage, string | null>>;
  voiceStyle: VoiceStyle;
  /** Prize sound effects in the winner announcement. */
  sounds: boolean;
  /** A short pop for every number struck. */
  strikeSound: boolean;
  /** A party game's own sound groups switched off on this phone, "kind:group" (the game's ☰ menu). */
  soundOff: Record<string, boolean>;
  /** Soft background music on Home, lobbies and party games (never during a Housie game). */
  music: boolean;
  /** The cork-pop sound on every button tap. */
  buttonSounds: boolean;
  /** The app's colour theme (Profile → App theme). */
  appTheme: AppThemeKey;
  /** Premium ticket set (ticket + its own strike); null = the free colours below. Admin preview for now. */
  ticketSet: string | null;
  /** Premium winner celebration played when I win; null = none. Admin preview for now. */
  celebration: string | null;
  /** Premium Show card back / Find the Spy card, drawn on this phone only; null = the free look. Admin preview. */
  showBack: string | null;
  spyCard: string | null;
  /** My board for each party game (owner, 2026-12-16): used when I create a game; unset = my theme pack's board, else the free one. */
  gameBoards: Partial<Record<GameBoardKind, number>>;
  /** Number cell shape on tickets. */
  ticketShape: TicketShape;
  ticketTheme: TicketThemeKey;
  strikeColor: StrikeColorKey;
  hintColor: HintColorKey;
  /** Housie strike mode (each player's own): manual taps, or auto = the app strikes every called number. */
  strikeMode: 'manual' | 'auto';
  /** Housie auto hint (each player's own, default on): called numbers glow on my tickets. */
  autoHint: boolean;
  /** next = only the newest number until the next call; struck = every called number until struck. */
  hintMode: 'next' | 'struck';
  /** Last loaded profile, shown at once (name, avatar) while a fresh one loads or the network lags. */
  lastMe: Me | null;
  setLastMe: (me: Me | null) => void;
  /** Each account's own looks on this phone (owner, 2026-12-13): kept when it logs out, back when it logs in. */
  looksByUser: Record<string, Looks>;
  callLanguage: CallLanguage;
  setCallLanguage: (lang: CallLanguage) => void;
  isHydrated: boolean;
  setLanguage: (language: SupportedLanguage) => void;
  confirmLanguage: () => void;
  set: (patch: Partial<Pick<SettingsState, 'themeMode' | 'voice' | 'haptics' | 'voiceStyle' | 'sounds' | 'strikeSound' | 'soundOff' | 'music' | 'buttonSounds' | 'appTheme' | 'ticketShape' | 'ticketTheme' | 'strikeColor' | 'hintColor' | 'strikeMode' | 'autoHint' | 'hintMode' | 'ticketSet' | 'celebration' | 'showBack' | 'spyCard' | 'gameBoards'>>) => void;
  setVoiceFor: (language: SupportedLanguage, voiceId: string | null) => void;
}

/** The looks that belong to an account (theme, tickets, celebration, card looks). */
export type GameBoardKind = 'ludo' | 'rush' | 'biz' | 'draw';
export type Looks = Pick<SettingsState, 'appTheme' | 'ticketSet' | 'celebration' | 'showBack' | 'spyCard' | 'gameBoards' | 'ticketShape' | 'ticketTheme' | 'strikeColor' | 'hintColor'>;
export const DEFAULT_LOOKS: Looks = {
  appTheme: 'velvet',
  ticketSet: null,
  celebration: null,
  showBack: null,
  spyCard: null,
  gameBoards: {},
  ticketShape: 'box',
  ticketTheme: 'purple',
  strikeColor: 'purple',
  hintColor: 'theme',
};
function pickLooks(s: Looks): Looks {
  return {
    appTheme: s.appTheme,
    ticketSet: s.ticketSet,
    celebration: s.celebration,
    showBack: s.showBack,
    spyCard: s.spyCard,
    gameBoards: s.gameBoards ?? {},
    ticketShape: s.ticketShape,
    ticketTheme: s.ticketTheme,
    strikeColor: s.strikeColor,
    hintColor: s.hintColor,
  };
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      hasSelectedLanguage: true,
      themeMode: 'system',
      voice: true,
      // Vibration is off unless the player turns it on.
      haptics: false,
      voiceByLanguage: {},
      voiceStyle: 'normal',
      sounds: true,
      strikeSound: true,
      soundOff: {},
      music: true,
      buttonSounds: true,
      appTheme: 'velvet',
      ticketSet: null,
      celebration: null,
      showBack: null,
      spyCard: null,
      gameBoards: {},
      ticketShape: 'box',
      ticketTheme: 'purple',
      strikeColor: 'purple',
      // Same purple as the ticket and strike colours by default.
      hintColor: 'theme',
      strikeMode: 'manual',
      autoHint: true,
      hintMode: 'next',
      lastMe: null,
      looksByUser: {},
      setLastMe: (lastMe) =>
        set((s) => {
          const prevId = s.lastMe?.id;
          // Logged out: the account keeps its looks (saved here), the login screen shows the default look.
          if (!lastMe) {
            if (!prevId) return { lastMe: null };
            applyAppTheme(DEFAULT_LOOKS.appTheme);
            return { lastMe: null, looksByUser: { ...s.looksByUser, [prevId]: pickLooks(s) }, ...DEFAULT_LOOKS };
          }
          // Another account (or the same one after logging out): its own looks come back.
          const saved = prevId !== lastMe.id ? s.looksByUser[lastMe.id] : undefined;
          if (saved) applyAppTheme(saved.appTheme);
          // Looks the account no longer owns are taken off by LooksGuard once its wallet has loaded.
          return { lastMe, ...(saved ?? {}) };
        }),
      callLanguage: 'app',
      setCallLanguage: (callLanguage) => set({ callLanguage }),
      isHydrated: false,
      // English only: kept for older callers, always sets English.
      setLanguage: () => {
        i18n.changeLanguage('en');
        set({ language: 'en' });
      },
      confirmLanguage: () => set({ hasSelectedLanguage: true }),
      set: (patch) => set(patch),
      setVoiceFor: (language, voiceId) => set((s) => ({ voiceByLanguage: { ...s.voiceByLanguage, [language]: voiceId } })),
    }),
    {
      name: 'settings-storage',
      // v1: ticket / strike / hint colours share one palette (old theme names are mapped).
      // v2: vibration off by default — switched off once for everyone (they can turn it back on).
      // v3: Box is the default number shape (switched once for everyone).
      // v4: hint colour defaults to purple like ticket and strike (the old pink default moves once).
      // v5: hint colour follows the app theme / ticket set unless the player picked one after this.
      // v6: the app is English only (owner, 2026-12-24): Telugu app language and the language screen are gone.
      version: 6,
      migrate: (persisted, version) => {
        const s = (persisted ?? {}) as Record<string, unknown>;
        return {
          ...s,
          ...(version < 2 ? { haptics: false } : {}),
          ...(version < 3 ? { ticketShape: 'box' } : {}),
          ticketTheme: toPalette(s.ticketTheme as string | undefined, 'purple'),
          strikeColor: toPalette(s.strikeColor as string | undefined, 'purple'),
          hintColor: version < 5 ? 'theme' : toHint(s.hintColor as string | undefined),
          language: 'en',
          hasSelectedLanguage: true,
        } as never;
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ isHydrated: _h, setLanguage: _a, confirmLanguage: _b, set: _c, setVoiceFor: _d, setLastMe: _e, setCallLanguage: _f, ...rest }) => rest,
      onRehydrateStorage: () => (state) => {
        if (state && state.language !== 'en') useSettingsStore.setState({ language: 'en', hasSelectedLanguage: true });
        i18n.changeLanguage('en');
        // The saved app theme applies before anything draws (the opening scene uses it too).
        applyAppTheme(state?.appTheme);
        useSettingsStore.setState({ isHydrated: true });
      },
    },
  ),
);
