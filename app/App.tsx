import '@/localization/i18n';
import { PlayerCardHost } from '@/components/PlayerCardHost';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus, Linking, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import * as Updates from 'expo-updates';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Montserrat_800ExtraBold, Montserrat_900Black } from '@expo-google-fonts/montserrat';
import { LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
} from '@expo-google-fonts/poppins';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createNavigationContainerRef, DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { installCrashReporting, setCurrentScreen } from '@/services/crashReporter';
import type { RootStackParamList } from '@/navigation/types';
import { codeFromLink } from '@/constants/config';
import { AUTH_REDIRECT, handleAuthUrl } from '@/services/googleAuth';
import { playGamesWelcome } from '@/services/playGames';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider, focusManager, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { IS_CONFIGURED } from '@/constants/config';
import { RootNavigator } from '@/navigation/RootNavigator';
import { ToastHost } from '@/components/ToastHost';
import { CoinFlyHost } from '@/components/CoinFly';
import { WinnerOverlay } from '@/components/WinnerOverlay';
import { OfflineWatch } from '@/components/OfflineWatch';
import { StoreSync } from '@/components/StoreSync';
import { GoogleLinkPrompt } from '@/components/GoogleLinkPrompt';
import { AchievementWatch } from '@/components/AchievementWatch';
import { ModerationHost, handleBanned } from '@/components/ModerationHost';
import { setMusicPlaying } from '@/services/sounds';
import { UpdateOverlay } from '@/components/UpdateOverlay';
import { BRAND_GRADIENT, ConfirmModal } from '@/components/ConfirmModal';
import { LaunchIntro } from '@/components/Wordmark';
import { Screen, T } from '@/components/ui';
import { useSessionStore } from '@/state/sessionStore';
import { useSettingsStore } from '@/state/settingsStore';
import { useMe } from '@/hooks/useMe';
import { canUseLook, useLookAccess } from '@/services/lookAccess';
import { useWalletStore } from '@/state/walletStore';
import { profileService } from '@/services/profileService';
import { cardBackCode } from '@/theme/premiumCards';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { THEME_PACKS, packFrameCode, packKey } from '@/theme/themePacks';
import { packBadgeCode } from '@/theme/premiumBadges';
import { FRIENDS_TARGET, registerForPush, roomFromNotification } from '@/services/pushService';
import { startAds } from '@/services/ads';
import { connectBilling, refreshWallet } from '@/services/billing';
import { hideNavigationBar } from '@/services/systemBars';
import { toAppError } from '@/services/errors';
import { useThemeColors } from '@/theme';

// No native splash logo: the coded opening scene is drawn on the very first frame (while fonts
// and the session load), and the native splash is hidden as soon as it is up.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const APPLIED_UPDATE_KEY = 'ota-applied-update-id';

// Crash reports (admin web → Crashes): installed before anything else can throw.
installCrashReporting();
const navigationRef = createNavigationContainerRef<RootStackParamList>();
const trackScreen = () => setCurrentScreen(navigationRef.getCurrentRoute()?.name);

// A banned account is signed out the moment any request says so (sessions are also ended on the server).
const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (e) => void handleBanned(e) }),
  mutationCache: new MutationCache({ onError: (e) => void handleBanned(e) }),
  defaultOptions: {
    queries: {
      retry: (count, err) => count < 2 && toAppError(err).code === 'NETWORK_ERROR',
    },
  },
});

// React Native has no window focus: treat "app came to foreground" as focus so live
// game state and the wallet refetch after the phone was locked (same fix as NearbyU).
function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
}

/**
 * Background music (owner's pick N5, Bouncy party): plays softly on every screen while the app is
 * open and Music is on — but never in a Housie room or Caller Mode, where numbers are spoken.
 */
function MusicController({ route }: { route?: string }) {
  const music = useSettingsStore((s) => s.music);
  // On a cold start Android often reports 'unknown' (not 'active') and sends no change event
  // when it becomes active — the music then never started on a new install (owner, 2026-12-16).
  // Only background / inactive count as away.
  const [active, setActive] = useState(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s !== 'background' && s !== 'inactive'));
    // Ask again a moment after start (the first answer can be stale).
    const id = setTimeout(() => setActive(AppState.currentState !== 'background' && AppState.currentState !== 'inactive'), 1500);
    return () => {
      sub.remove();
      clearTimeout(id);
    };
  }, []);
  const quiet = route === 'Room' || route === 'Caller';
  useEffect(() => {
    setMusicPlaying(music && active && !!route && !quiet);
  }, [music, active, route, quiet]);
  return null;
}

/**
 * Looks other players see (owner, 2026-12-11): my Show card back lives with my avatar on the server,
 * so the Show table draws every player's own back. Saved whenever my pick changes (premium only;
 * clearing is always allowed).
 */
function LooksSync() {
  const showBack = useSettingsStore((s) => s.showBack);
  const access = useLookAccess();
  const premium = access.can('showBack', showBack);
  const me = useMe();
  const qc = useQueryClient();
  const busy = useRef(false);
  const want = premium ? cardBackCode(showBack) : null;
  const have = me.data ? splitAvatarKey(me.data.avatarKey).back : undefined;
  useEffect(() => {
    if (have === undefined || have === want || busy.current) return;
    busy.current = true;
    profileService
      .setCardBack(want)
      .then((next) => qc.setQueryData(['me'], next))
      .catch(() => undefined)
      .finally(() => (busy.current = false));
  }, [have, want, qc]);
  // My winner celebration (every phone plays the winner's own): sent once per app start and on change.
  const celebration = useSettingsStore((s) => s.celebration);
  const celOk = access.can('celebration', celebration);
  const celWant = celebration && celOk ? celebration : null;
  const celSent = useRef<string | null | undefined>(undefined);
  const meId = me.data?.id;
  useEffect(() => {
    if (!meId || celSent.current === `${meId}:${celWant}`) return;
    celSent.current = `${meId}:${celWant}`;
    profileService.setCelebration(celWant).catch(() => (celSent.current = undefined));
  }, [meId, celWant]);
  // My app theme, so every phone draws my winner card in my theme (owner, 2026-12-24).
  const myTheme = useSettingsStore((s) => s.appTheme);
  const themeSent = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!meId || themeSent.current === `${meId}:${myTheme}`) return;
    themeSent.current = `${meId}:${myTheme}`;
    profileService.setAppTheme(myTheme ?? null).catch(() => (themeSent.current = undefined));
  }, [meId, myTheme]);
  // An ultra pack theme brings its own photo ring + name badge (owner, 2026-12-23: the theme was on
  // but the ring did not show anywhere). Set when the theme is picked, or when no ring / another
  // pack's ring is worn.
  const appTheme = useSettingsStore((s) => s.appTheme);
  const ultraOk = useSettingsStore((s) => s.lastMe?.role === 'admin' || !!s.lastMe?.ultraAccess);
  const frame = me.data ? (splitAvatarKey(me.data.avatarKey).frame ?? null) : undefined;
  const themeSeen = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (frame === undefined || !meId) return;
    const prev = themeSeen.current;
    themeSeen.current = `${meId}:${appTheme}`;
    const i = THEME_PACKS.findIndex((p) => packKey(p) === appTheme);
    if (i < 0 || THEME_PACKS[i].ultra == null || !ultraOk) return;
    const ring = packFrameCode(i);
    if (frame === ring) return;
    const picked = prev !== undefined && prev !== themeSeen.current;
    // another pack's ring (e.g. the plain Kisses ring under Ultra Kisses) is swapped too
    const packRing = !!frame && THEME_PACKS.some((_, k) => packFrameCode(k) === frame);
    if (!picked && frame && !packRing) return;
    void profileService
      .setFrame(ring)
      .then(() => profileService.setBadge(packBadgeCode(i)))
      .then((next) => qc.setQueryData(['me'], next))
      .catch(() => undefined);
  }, [appTheme, ultraOk, frame, meId, qc]);
  return null;
}

/**
 * Looks bought for a time (owner, 2026-12-14): once the wallet has loaded, a look this account no
 * longer owns (ended, refunded, another account on the phone) goes back to the free one. Checked
 * again every minute, so a 1-day look ends on time.
 */
function LooksGuard() {
  const loaded = useWalletStore((w) => w.loaded);
  const owned = useWalletStore((w) => w.owned);
  const meId = useSettingsStore((s) => s.lastMe?.id);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!loaded || !meId) return;
    const s = useSettingsStore.getState();
    const patch: Partial<Pick<typeof s, 'appTheme' | 'ticketSet' | 'celebration' | 'showBack' | 'spyCard'>> = {};
    if (!canUseLook('theme', s.appTheme)) patch.appTheme = 'velvet';
    if (!canUseLook('ticket', s.ticketSet)) patch.ticketSet = null;
    if (!canUseLook('celebration', s.celebration)) patch.celebration = null;
    if (!canUseLook('showBack', s.showBack)) patch.showBack = null;
    if (!canUseLook('spyCard', s.spyCard)) patch.spyCard = null;
    if (Object.keys(patch).length) s.set(patch);
  }, [loaded, owned, meId, tick]);
  return null;
}

/** Gates that need the signed-in profile: banned accounts see only a notice. */
function SessionGate() {
  const { t } = useTranslation();
  const session = useSessionStore((s) => s.session);
  const me = useMe();
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  useEffect(() => {
    if (me.data?.language) setLanguage(me.data.language);
  }, [me.data?.language, setLanguage]);

  useEffect(() => {
    if (!session) return;
    registerForPush();
    // Ads settings + consent, and any Play purchase left unfinished last time (build 1.2.0+).
    startAds().catch(() => undefined);
    useWalletStore.getState().reset();
    refreshWallet().catch(() => undefined);
    connectBilling()
      .then((ok) => (ok ? refreshWallet() : undefined))
      .catch(() => undefined);
  }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (session && me.data?.isBanned) {
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <T variant="h1" center>
            {t('banned.title')}
          </T>
          <T muted center style={{ marginTop: 12 }}>
            {t('banned.message', { reason: me.data.bannedReason ?? '—' })}
          </T>
        </View>
      </Screen>
    );
  }
  return <RootNavigator />;
}

function NotConfigured() {
  const { t } = useTranslation();
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <T variant="h1" center>
          {t('setup.title')}
        </T>
        <T muted center style={{ marginTop: 12 }}>
          {t('setup.message')}
        </T>
      </View>
    </Screen>
  );
}

/** Screens where an update is only offered (a restart would interrupt a game). */
const IN_GAME = new Set(['Room', 'Party', 'Caller']);

export default function App() {
  const { t } = useTranslation();
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
    // Title font (header + opening screen).
    Montserrat_800ExtraBold,
    Montserrat_900Black,
    LuckiestGuy_400Regular,
  });
  const { colors, isDark } = useThemeColors();
  const sessionReady = useSessionStore((s) => s.isReady);
  const settingsHydrated = useSettingsStore((s) => s.isHydrated);
  const setSession = useSessionStore((s) => s.setSession);
  const session = useSessionStore((s) => s.session);

  // Shared room links (housietambolaking://join/CODE): kept until the player is logged in and
  // the screens are ready, then Join Room opens and sends the request by itself.
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [navReady, setNavReady] = useState(false);
  useEffect(() => {
    Linking.getInitialURL()
      .then(async (url) => {
        if (await handleAuthUrl(url ?? null)) return;
        setLinkCode((c) => c ?? codeFromLink(url ?? null));
      })
      .catch(() => undefined);
    const sub = Linking.addEventListener('url', ({ url }) => {
      // Google sign-in coming back from the browser.
      if (url.startsWith(AUTH_REDIRECT)) {
        handleAuthUrl(url).catch(() => undefined);
        return;
      }
      const code = codeFromLink(url);
      if (code) setLinkCode(code);
    });
    return () => sub.remove();
  }, []);
  // Play Games "Welcome back" banner once the app is on screen (new builds only).
  useEffect(() => {
    if (!navReady || !session) return;
    // Again for each account that signs in (only the one that connected Play Games is greeted).
    const id = setTimeout(() => void playGamesWelcome(), 1200);
    return () => clearTimeout(id);
  }, [navReady, session?.user.id]);
  // A tapped reminder (host Notify) opens that room — also when it started the app.
  const [pushRoom, setPushRoom] = useState<string | null>(null);
  useEffect(() => {
    const last = Notifications.getLastNotificationResponse();
    const first = roomFromNotification(last);
    if (first) setPushRoom(first);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const id = roomFromNotification(r);
      if (id) setPushRoom(id);
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!pushRoom || !session || !navReady) return;
    const id = setTimeout(() => {
      if (navigationRef.isReady()) {
        if (pushRoom === FRIENDS_TARGET) navigationRef.navigate('Friends');
        else navigationRef.navigate('Room', { roomId: pushRoom });
        setPushRoom(null);
        Notifications.clearLastNotificationResponse?.();
      }
    }, 400);
    return () => clearTimeout(id);
  }, [pushRoom, session, navReady]);

  useEffect(() => {
    if (!linkCode || !session || !navReady) return;
    // Let the logged-in screens mount first (the navigator switches stacks on login).
    const id = setTimeout(() => {
      if (navigationRef.isReady()) {
        navigationRef.navigate('JoinRoom', { code: linkCode, auto: true });
        setLinkCode(null);
      }
    }, 400);
    return () => clearTimeout(id);
  }, [linkCode, session, navReady]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', onAppStateChange);
    return () => sub.remove();
  }, []);

  // Full-screen game: no Back / Home / Recents bar over the buttons at the bottom.
  useEffect(() => {
    hideNavigationBar();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && hideNavigationBar());
    return () => sub.remove();
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) {
        queryClient.clear();
        // The saved profile belongs to whoever just logged out.
        useSettingsStore.getState().setLastMe(null);
      }
      else queryClient.invalidateQueries({ queryKey: ['me'] });
    });
    return () => data.subscription.unsubscribe();
  }, [setSession]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);

  // OTA updates (EAS Update): checked on launch, when the app returns to the foreground and every
  // 5 minutes. A found update is OFFERED (owner, 2026-12-11: never auto-update): Update now downloads
  // it behind a full-screen progress overlay and restarts; Later keeps this version and the offer
  // comes back the next time the app is opened / brought back. expo-updates gives no byte progress,
  // so the bar is a simulated ramp (5% → 88%) snapped to 100% when the update is ready.
  // Game state lives on the server and strikes are persisted, so a restart mid-game is safe.
  const { isUpdateAvailable, isUpdatePending, isDownloading, availableUpdate } = Updates.useUpdates();
  const [showUpdateOverlay, setShowUpdateOverlay] = useState(false);
  /** Update found and offered (Update now / Later). */
  const [offerUpdate, setOfferUpdate] = useState(false);
  /** Bumped when the app comes back, so an update declined earlier is offered again. */
  const [askTick, setAskTick] = useState(0);
  const [downloadProgress, setDownloadProgress] = useState(0);
  // Logo intro when the app opens (once per launch).
  const [introDone, setIntroDone] = useState(false);
  /** The screen showing now (music stays off in a Housie room and Caller Mode). */
  const [routeName, setRouteName] = useState<string | undefined>(undefined);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  const appStateRef = useRef(AppState.currentState);

  // Each update is fetched once. After the restart the same update can still be reported as
  // "available" by the next check — it's already running, so it must not show the overlay again.
  const routeRef = useRef<string | undefined>(undefined);
  routeRef.current = routeName;
  const startUpdateRef = useRef<() => void>(() => undefined);
  const handledUpdateId = useRef<string | null>(null);
  const overlayRef = useRef(false);
  overlayRef.current = showUpdateOverlay;
  useEffect(() => {
    const id = availableUpdate?.updateId?.toLowerCase() ?? null;
    if (!isUpdateAvailable || !id || overlayRef.current) return;
    if (id === Updates.updateId?.toLowerCase() || handledUpdateId.current === id) return;
    handledUpdateId.current = id;
    let cancelled = false;
    // The id applied last time is kept on the phone: never offer the same update twice.
    AsyncStorage.getItem(APPLIED_UPDATE_KEY)
      .catch(() => null)
      .then((applied) => {
        if (cancelled || applied === id) return;
        // Owner, 2026-12-26: players kept tapping Later and stayed on old versions (free Auto strike).
        // Outside a game the update now installs by itself; inside a room / party game it is offered,
        // and installs by itself the next time the player is out of the game.
        if (IN_GAME.has(routeRef.current ?? '')) setOfferUpdate(true);
        else startUpdateRef.current();
      });
    return () => {
      cancelled = true;
    };
  }, [isUpdateAvailable, availableUpdate?.updateId, askTick]);

  // Simulated ramp; it only ever moves forward (a second download event can't reset it to 5%).
  useEffect(() => {
    if (!isDownloading || !showUpdateOverlay) return;
    const id = setInterval(() => {
      setDownloadProgress((p) => Math.max(p, Math.min(Math.max(p, 0.05) + Math.random() * 0.1 + 0.04, 0.88)));
    }, 400);
    return () => clearInterval(id);
  }, [isDownloading, showUpdateOverlay]);

  useEffect(() => {
    if (!isUpdatePending || !showUpdateOverlay) return;
    setDownloadProgress(1);
    const applied = handledUpdateId.current;
    const timeout = setTimeout(async () => {
      if (applied) await AsyncStorage.setItem(APPLIED_UPDATE_KEY, applied).catch(() => undefined);
      Updates.reloadAsync().catch(() => setShowUpdateOverlay(false));
    }, 1800);
    return () => clearTimeout(timeout);
  }, [isUpdatePending, showUpdateOverlay]);

  const startUpdate = useCallback(() => {
    setOfferUpdate(false);
    setShowUpdateOverlay(true);
    setDownloadProgress(0.05);
    Updates.fetchUpdateAsync().catch(() => setShowUpdateOverlay(false));
  }, []);
  startUpdateRef.current = startUpdate;
  // Left the game with an update still waiting (it was only offered there): install it now.
  const inGame = IN_GAME.has(routeName ?? '');
  const wasInGame = useRef(inGame);
  useEffect(() => {
    if (wasInGame.current && !inGame && !overlayRef.current) {
      handledUpdateId.current = null;
      setOfferUpdate(false);
      setAskTick((n) => n + 1);
    }
    wasInGame.current = inGame;
  }, [inGame]);
  // Later: not again in this visit; asked again when the app is opened / brought back.
  const laterUpdate = useCallback(() => setOfferUpdate(false), []);

  const checkForUpdate = useCallback(async () => {
    // Never while an update is already downloading / about to restart.
    if (__DEV__ || !Updates.isEnabled || overlayRef.current) return;
    try {
      await Updates.checkForUpdateAsync();
    } catch {
      // Offline / update server unreachable — the installed version keeps working.
    }
  }, []);

  useEffect(() => {
    checkForUpdate();
    const sub = AppState.addEventListener('change', (status) => {
      if (appStateRef.current !== 'active' && status === 'active') {
        // Back in the app: a declined update is offered again.
        handledUpdateId.current = null;
        setAskTick((n) => n + 1);
        checkForUpdate();
      }
      appStateRef.current = status;
    });
    const interval = setInterval(() => {
      if (appStateRef.current === 'active') checkForUpdate();
    }, UPDATE_CHECK_INTERVAL_MS);
    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [checkForUpdate]);

  const ready = (fontsLoaded || !!fontError) && settingsHydrated && (sessionReady || !IS_CONFIGURED);

  // The opening scene's background is on screen from the first render — drop the splash now.
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  // Still loading: only the opening scene (it starts animating once the fonts are in).
  if (!ready) return <LaunchIntro onDone={finishIntro} ready={false} />;

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme : DefaultTheme).colors,
      background: colors.background,
      card: colors.surface,
      primary: colors.primary,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer theme={navTheme} ref={navigationRef} onReady={() => {
            trackScreen();
            setRouteName(navigationRef.getCurrentRoute()?.name);
            setNavReady(true);
          }} onStateChange={() => {
            trackScreen();
            setRouteName(navigationRef.getCurrentRoute()?.name);
          }}>
          {/* Always white: every screen has the purple gradient behind the status bar. */}
          <StatusBar style="light" />
          {IS_CONFIGURED ? <SessionGate /> : <NotConfigured />}
        </NavigationContainer>
        <WinnerOverlay />
        <ToastHost />
        <CoinFlyHost />
        <OfflineWatch />
        {IS_CONFIGURED && sessionReady ? <PlayerCardHost /> : null}
        {IS_CONFIGURED && sessionReady ? <ModerationHost /> : null}
        <MusicController route={introDone ? routeName : undefined} />
        {IS_CONFIGURED && sessionReady ? <LooksSync /> : null}
        {IS_CONFIGURED && sessionReady ? <StoreSync /> : null}
        {IS_CONFIGURED && sessionReady ? <GoogleLinkPrompt /> : null}
        {IS_CONFIGURED && sessionReady ? <AchievementWatch /> : null}
        {IS_CONFIGURED && sessionReady ? <LooksGuard /> : null}
        {showUpdateOverlay ? <UpdateOverlay progress={downloadProgress} /> : null}
        {introDone ? (
          <ConfirmModal
            visible={offerUpdate && !showUpdateOverlay}
            icon="cloud-download"
            gradient={BRAND_GRADIENT}
            title={t('update.offerTitle')}
            message={t('update.offerMessage')}
            confirmLabel={t('update.now')}
            cancelLabel={t('update.later')}
            onConfirm={startUpdate}
            onCancel={laterUpdate}
          />
        ) : null}
        {introDone ? null : <LaunchIntro onDone={finishIntro} ready />}
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
