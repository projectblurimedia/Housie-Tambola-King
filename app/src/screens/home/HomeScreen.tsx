import { GoldLine, HeaderStars, StarBox, StarScope } from '@/components/HeaderStars';
import { PageBackground } from '@/components/PageBackground';
import { GlassSheen } from '@/components/GlassSheen';
import { EmptyCard } from '@/components/EmptyCard';
import { FriendChip, FriendProfileModal, InviteCard, RequestRow, useFriendActions, useFriends, useJoinInvite } from '@/components/Friends';
import type { Friend } from '@/services/friendService';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CoinPill } from '@/components/CoinPill';
import { CoinIcon } from '@/components/CoinIcon';
import { Avatar } from '@/components/Avatar';
import { PullToRefresh } from '@/components/PullToRefresh';
import { AppIcon } from '@/components/Wordmark';
import { HeaderFx, Logo105 } from '@/components/HeaderLogo';
import { BRAND_GRADIENT, ConfirmModal } from '@/components/ConfirmModal';
import { formatCoins, formatRupees } from '@/components/Money';
import { Card, BackButton, IconButton, Pill, Row, T } from '@/components/ui';
import { useAppSettings, useMe } from '@/hooks/useMe';
import { roomService } from '@/services/roomService';
import { withTap } from '@/services/sounds';
import { partyService, type PartyKind } from '@/services/partyService';
import { GOLD_EDGE, PARTY_LOOK, ShineSweep } from '@/screens/party/parts/Premium';
import { GameArtView } from '@/screens/party/parts/GameArtView';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { APP_NAME } from '@/constants/config';
import { accentGradient, currentAppTheme, fonts, heroGradient, radius, seriesGradient, spacing, useThemeColors } from '@/theme';
import type { MyRoomSummary, PublicRoomSummary } from '@/types/api';
import { AdBanner } from '@/components/AdBanner';
import { SponsoredCard } from '@/components/SponsoredCard';
import { DailyBonusCard } from '@/components/RewardedCoins';
import { OfferPopup } from '@/components/Offers';
import { isSponsored, useAdsStore, withSponsored } from '@/services/ads';
import type { ScreenProps } from '@/navigation/types';
import { showActionAd, useActionAd } from '@/services/ads';

type IconName = keyof typeof Ionicons.glyphMap;

export function BigAction({
  icon,
  title,
  desc,
  colors,
  onPress,
  delay,
}: {
  icon: IconName;
  title: string;
  desc: string;
  colors: readonly string[];
  onPress: () => void;
  delay: number;
}) {
  const enter = useRef(new Animated.Value(0)).current;
  const zoom = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, delay, friction: 6, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(zoom, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(zoom, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [enter, zoom, delay]);
  return (
    <Animated.View
      style={{ flex: 1, opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}
    >
      <Pressable
        onPress={withTap(onPress)}
        style={({ pressed }) => [styles.qaTile, { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
      >
        <LinearGradient colors={colors as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.qaGradient}>
          {/* Owner, 2026-12-01: richer cards in the app theme — soft light orb, top gloss, stars. */}
          <View pointerEvents="none" style={styles.qaOrb} />
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.26)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.qaGloss} />
          <HeaderStars opacity={0.8} few />
          {/* A large faded copy of the icon, gently zooming in and out. */}
          <Animated.View
            pointerEvents="none"
            style={[styles.qaWatermark, { transform: [{ scale: zoom.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] }) }] }]}
          >
            <Ionicons name={icon} size={86} color="rgba(255,255,255,0.17)" />
          </Animated.View>
          <View style={styles.qaIcon}>
            <Ionicons name={icon} size={23} color="#fff" />
          </View>
          <T variant="bodyMedium" color="#fff" numberOfLines={1} style={styles.qaLabel}>
            {title}
          </T>
          <T variant="tiny" color="rgba(255,255,255,0.85)" numberOfLines={1}>
            {desc}
          </T>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

function PublicRoomCard({ room, onPress }: { room: PublicRoomSummary; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const series = room.kind === 'series';
  const live = room.gameStatus === 'running';
  const full = room.memberCount >= room.maxPlayers;
  const fill = Math.min(1, room.memberCount / Math.max(1, room.maxPlayers));
  return (
    <Pressable
      onPress={withTap(onPress)}
      style={({ pressed }) => [
        styles.pubCard,
        { backgroundColor: 'transparent', borderColor: colors.border, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <GlassSheen radius={radius.lg + 2} />
      {/* Coloured band: mode + status. */}
      <LinearGradient
        colors={accentGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.pubBand}
      >
        <Row gap={6}>
          <View style={styles.pubBandIcon}>
            <Ionicons name={series ? 'layers' : 'grid'} size={14} color="#fff" />
          </View>
          <T variant="smallBold" color="#fff">
            {t(`kind.${room.kind}`)}
          </T>
        </Row>
        <View style={[styles.pubStatus, { backgroundColor: live ? '#16A34A' : 'rgba(255,255,255,0.22)' }]}>
          {live ? <View style={styles.pubLiveDot} /> : null}
          <T variant="tiny" color="#fff">
            {live ? t('game.live') : t('status.open')}
          </T>
        </View>
      </LinearGradient>

      <View style={{ padding: spacing.md, gap: 8 }}>
        <T variant="h3" numberOfLines={1}>
          {room.title}
        </T>
        {/* Seats taken. */}
        <View style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={4}>
              <Ionicons name="people" size={13} color={colors.textMuted} />
              <T variant="tiny" muted>
                {t('join.players', { count: room.memberCount, max: room.maxPlayers })}
              </T>
            </Row>
            {full ? (
              <T variant="tiny" color={colors.error}>
                {t('join.full')}
              </T>
            ) : null}
          </Row>
          <View style={[styles.pubBar, { backgroundColor: colors.surfaceAlt }]}>
            <View
              style={{ width: `${fill * 100}%`, height: '100%', borderRadius: 3, backgroundColor: full ? colors.error : colors.success }}
            />
          </View>
        </View>
        <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
          <View style={[styles.pubPrice, { backgroundColor: 'rgba(245,183,0,0.14)' }]}>
            <T variant="smallBold" color={colors.goldDark}>
              🎫 {formatRupees(room.ticketPrice)}
            </T>
          </View>
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pubJoin}>
            <T variant="tiny" color="#fff">
              {room.isMember ? t('join.open') : t('join.join')}
            </T>
            <Ionicons name="chevron-forward" size={12} color="#fff" />
          </LinearGradient>
        </Row>
      </View>
    </Pressable>
  );
}

function MyRoomRow({ room, onPress }: { room: MyRoomSummary; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const left = room.isMember === false;
  const statusKey = left ? 'left' : room.status === 'ended' ? 'ended' : (room.gameStatus ?? 'open');

  const live = statusKey === 'running';
  // Live = green, You left = red, ended = grey, waiting in the lobby = purple.
  const statusColor = live ? colors.success : left ? colors.error : statusKey === 'ended' ? colors.textMuted : colors.primary;
  const series = room.kind === 'series';
  return (
    <Card onPress={onPress} style={styles.roomCard}>
      <Row gap={spacing.md}>
        <LinearGradient
          colors={accentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.roomTile}
        >
          <Ionicons name={series ? 'layers' : 'grid'} size={22} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1, gap: 5 }}>
          <Row gap={6}>
            <T variant="h3" numberOfLines={1} style={{ flexShrink: 1 }}>
              {room.title}
            </T>
            {room.isHost ? <T style={{ fontSize: 14, lineHeight: 18 }}>👑</T> : null}
          </Row>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {/* A filled chip in the theme colours: readable on any background (owner, 2026-12-01). */}
            <LinearGradient colors={accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
              <Ionicons name={series ? 'layers' : 'grid'} size={10} color="#fff" />
              <T variant="tiny" color="#fff" style={{ fontFamily: fonts.semibold }}>
                {series ? t('kind.series') : t('kind.normal')}
              </T>
            </LinearGradient>
            <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="people" size={11} color={colors.textMuted} />
              <T variant="tiny" muted>
                {room.memberCount}
              </T>
            </View>
          </Row>
        </View>
        <View style={[styles.statusPill, { borderColor: statusColor }]}>
          {live ? <View style={[styles.liveDot, { backgroundColor: statusColor }]} /> : null}
          <T variant="tiny" color={statusColor}>
            {t(`status.${statusKey}`)}
          </T>
        </View>
      </Row>
    </Card>
  );
}

// Cards peeking out under the front one, like a stack of iPhone notifications (as in NearbyU).
const PEEK_CARDS = 2;
const PEEK_OFFSET = 9;
const PEEK_SHRINK = 0.05;

/**
 * "My rooms" on Home: a heading with "See all · N", the latest room in front and up to two
 * cards peeking out underneath — so many rooms never push the rest of Home down. See all opens
 * every room in a separate full-screen list.
 */
/** Home section heading, the same everywhere: gradient icon · title · thin rule · See all · N. */
/**
 * A party game card (owner, 2026-12-04 redesign): three a row, a gold rim round the game's jewel
 * colours with foil light bands, an inner hairline and a gold gem; its picture floats; the name sits
 * on a dark foot with an accent underline; a light sweep now and then.
 */
function PartyCard({ kind, live, onPress, delay }: { kind: PartyKind; live: number; onPress: () => void; delay: number }) {
  const { t } = useTranslation();
  const look = PARTY_LOOK[kind];
  // Tapped: a spinner shows on the card at once, then the game page opens (next frame).
  const [opening, setOpening] = useState(false);
  const open = () => {
    if (opening) return;
    setOpening(true);
    requestAnimationFrame(() => {
      onPress();
      setTimeout(() => setOpening(false), 900);
    });
  };
  const enter = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, delay, friction: 7, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [enter, float, delay]);
  return (
    <Animated.View style={{ width: '31.5%', opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
      <Pressable onPress={withTap(open)} style={({ pressed }) => [styles.partyTile, { transform: [{ scale: pressed || opening ? 0.96 : 1 }] }]}>
        <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.partyEdge}>
          <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.partyGradient}>
            {/* Foil: top light, two soft diagonal light bands, a dark foot for the name */}
            <LinearGradient colors={['rgba(255,255,255,0.26)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.5 }} style={StyleSheet.absoluteFill} />
            <View pointerEvents="none" style={[styles.partyBand, { left: -10 }]} />
            <View pointerEvents="none" style={[styles.partyBand, { left: 34, width: 8, opacity: 0.6 }]} />
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.partyFoot} pointerEvents="none" />
            <View style={styles.partyInner} pointerEvents="none" />
            <View style={styles.partyGem} pointerEvents="none">
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#B45309']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            </View>
            <Animated.View style={{ marginTop: 10, transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [3, -3] }) }, { scale: float.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }] }}>
              <GameArtView kind={kind} width={88} height={66} />
            </Animated.View>
            <View style={styles.partyNameBox}>
              <T style={styles.partyName} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
                {t(`party.${kind}.title`)}
              </T>
              <LinearGradient colors={['rgba(253,230,138,0)', look.accent, 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.partyUnder} />
            </View>
            <ShineSweep width={140} every={3200 + delay * 2} />
            {live ? (
              <View style={styles.partyLive}>
                <View style={styles.partyLiveDot} />
                <T variant="tiny" color="#fff" maxFontSizeMultiplier={1}>
                  {live}
                </T>
              </View>
            ) : null}
            {opening ? (
              <View style={styles.partyOpening}>
                <ActivityIndicator color="#fff" />
              </View>
            ) : null}
          </LinearGradient>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export function SectionHeading({ icon, title, count, onSeeAll, gradient = accentGradient }: { icon: IconName; title: string; count?: number; onSeeAll?: () => void; /** Party pages pass their own colours. */ gradient?: readonly [string, string, ...string[]] }) {
  const { t } = useTranslation();
  // Owner, 2026-12-01: a richer heading — glossy icon with a gold spark, bigger title with a gold
  // underline, and a filled See all pill in the theme colours.
  return (
    <Row gap={10} style={{ marginBottom: 12, alignItems: 'center' }}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headIcon}>
        <LinearGradient colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.headGloss} />
        <Ionicons name={icon} size={17} color="#fff" />
        <View style={styles.headSpark} />
      </LinearGradient>
      <View style={{ flexShrink: 1 }}>
        <T style={styles.headTitle} numberOfLines={1}>
          {title}
        </T>
        <LinearGradient colors={['#FDE68A', '#F5B700', 'rgba(245,183,0,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.headLine} />
      </View>
      <View style={{ flex: 1 }} />
      {onSeeAll ? (
        <Pressable onPress={withTap(onSeeAll)} hitSlop={8} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}>
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.seeAll}>
            <T variant="smallBold" color="#fff">
              {t('home.seeAll')}
            </T>
            {count !== undefined ? (
              <View style={styles.seeAllCount}>
                <T variant="tiny" color={gradient[gradient.length - 1]} style={{ fontFamily: fonts.bold }}>
                  {count}
                </T>
              </View>
            ) : (
              <Ionicons name="chevron-forward" size={14} color="#fff" />
            )}
          </LinearGradient>
        </Pressable>
      ) : null}
    </Row>
  );
}

function MyRoomsStack({ rooms, onOpen, onSeeAll }: { rooms: MyRoomSummary[]; onOpen: (room: MyRoomSummary) => void; onSeeAll: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const [frontHeight, setFrontHeight] = useState(0);
  const front = rooms[0];
  const behind = rooms.slice(1, 1 + PEEK_CARDS);

  return (
    <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
      <SectionHeading
        icon="albums"
        title={t('home.myRooms')}
        count={rooms.length || undefined}
        onSeeAll={rooms.length ? onSeeAll : undefined}
      />

      {front ? (
        <View style={{ paddingBottom: behind.length * PEEK_OFFSET }}>
          {/* The cards behind, smaller and lower, drawn first so the front card covers them. */}
          {frontHeight > 0
            ? behind
                .map((room, index) => {
                  const depth = index + 1;
                  return (
                    <View
                      key={room.id}
                      pointerEvents="none"
                      style={[
                        styles.peek,
                        {
                          height: frontHeight,
                          backgroundColor: 'transparent',
                          borderColor: 'transparent',
                          opacity: depth === 1 ? 0.9 : 0.75,
                          transform: [{ translateY: depth * PEEK_OFFSET }, { scaleX: 1 - depth * PEEK_SHRINK }],
                        },
                      ]}
                    >
                      <GlassSheen radius={radius.lg} />
                    </View>
                  );
                })
                .reverse()
            : null}
          <View onLayout={(e) => setFrontHeight(e.nativeEvent.layout.height)}>
            <MyRoomRow room={front} onPress={() => (rooms.length > 1 ? onSeeAll() : onOpen(front))} />
          </View>
        </View>
      ) : (
        <EmptyCard icon="albums" title={t('home.myRoomsEmptyTitle')} hint={t('home.myRoomsEmpty')} />
      )}

    </View>
  );
}

/** A room from My rooms: the room itself, or its history when I have left it. */
function openMyRoom(navigation: ScreenProps<'Home'>['navigation'] | ScreenProps<'MyRooms'>['navigation'], r: MyRoomSummary) {
  if (r.isMember === false) navigation.navigate('RoomHistory', { roomId: r.id, title: r.title, stakeMode: r.stakeMode });
  else navigation.navigate('Room', { roomId: r.id });
}

/**
 * My rooms, the full list (owner, 2026-12-05: Back from a room opened here must come back here,
 * not to Home) — a real screen in the stack instead of a pop-up that closed when a room opened.
 */
export function MyRoomsScreen({ navigation }: ScreenProps<'MyRooms'>) {
  useAdsStore((s) => s.ready && s.config?.enabled); // sponsored cards appear once ads are ready
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const myRooms = useQuery({ queryKey: ['myRooms'], queryFn: roomService.myRooms });
  const rooms = myRooms.data ?? [];
  const refetch = myRooms.refetch;
  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch]),
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageBackground />
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.listHeader, { paddingTop: insets.top + 12 }]}>
        <StarScope>
          <HeaderStars top={insets.top} />
          <GoldLine />
          <StarBox>
            <BackButton onPress={() => navigation.goBack()} />
          </StarBox>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <StarBox>
              <T variant="h2" color="#fff">
                {t('home.myRooms')}
              </T>
            </StarBox>
            <StarBox>
              <T variant="tiny" color="rgba(255,255,255,0.85)">
                {t('home.roomsCount', { count: rooms.length })}
              </T>
            </StarBox>
          </View>
        </StarScope>
      </LinearGradient>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: insets.bottom + spacing.xl }}>
        {myRooms.isLoading ? <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ marginTop: spacing.xl }} /> : null}
        {!myRooms.isLoading && !rooms.length ? <EmptyCard icon="albums" title={t('home.myRoomsEmptyTitle')} hint={t('home.myRoomsEmpty')} /> : null}
        {withSponsored(rooms).map((r) => (isSponsored(r) ? <SponsoredCard key={`ad-${r.sponsored}`} /> : <MyRoomRow key={r.id} room={r} onPress={() => openMyRoom(navigation, r)} />))}
      </ScrollView>
      <AdBanner placement="lists_banner" />
    </View>
  );
}


/** Friends on Home (owner, 2026-12-13): game invites, requests to answer, then every friend (tap = profile). */
function HomeFriends({ onSeeAll }: { onSeeAll: () => void }) {
  const { t } = useTranslation();
  const friends = useFriends();
  const { busy, respond, dismiss } = useFriendActions();
  const join = useJoinInvite();
  const [open, setOpen] = useState<Friend | null>(null);
  const d = friends.data;
  return (
    <View style={{ marginTop: spacing.xl }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <SectionHeading icon="people" title={t('friends.title')} count={d?.friends.length || undefined} onSeeAll={onSeeAll} />
      </View>
      {d?.invites.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.md }}>
          {d.invites.map((inv) => (
            <InviteCard key={inv.id} inv={inv} joining={join.isPending && join.variables?.id === inv.id} onJoin={() => join.mutate(inv)} onDismiss={() => dismiss(inv)} />
          ))}
        </ScrollView>
      ) : null}
      {d?.incoming.length ? (
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.md }}>
          {d.incoming.slice(0, 3).map((r) => (
            <RequestRow key={r.id} req={r} busy={busy === r.id} onAccept={() => respond(r, true)} onDecline={() => respond(r, false)} />
          ))}
        </View>
      ) : null}
      {d?.friends.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
          {/* Friends who are playing come first. */}
          {[...d.friends].sort((a, b) => Number(b.playing) - Number(a.playing)).slice(0, 20).map((f) => (
            <FriendChip key={f.id} friend={f} onPress={() => setOpen(f)} />
          ))}
        </ScrollView>
      ) : d ? (
        <View style={{ paddingHorizontal: spacing.lg }}>
          <EmptyCard icon="people" title={t('friends.noneYet')} hint={t('friends.howToAdd')} />
        </View>
      ) : null}
      <FriendProfileModal friend={open} onClose={() => setOpen(null)} />
    </View>
  );
}

export function HomeScreen({ navigation }: ScreenProps<'Home'>) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  // The chosen app theme (Profile → App theme): header effects and the Create / Join card colours.
  const appTheme = currentAppTheme();
  // Keeps the last cards above the phone's Back / Home / Recents bar.
  const insets = useSafeAreaInsets();
  const me = useMe();
  const settings = useAppSettings();
  const publicRooms = useQuery({ queryKey: ['publicRooms'], queryFn: roomService.listPublic, refetchInterval: 15000 });
  const myRooms = useQuery({ queryKey: ['myRooms'], queryFn: roomService.myRooms });
  const myParties = useQuery({ queryKey: ['myParties'], queryFn: partyService.mine });
  // Home stays loaded behind a room: refresh "My rooms" every time we come back to it
  // (a series restarted, moved on or ended while we were inside).
  const refetchMyRooms = myRooms.refetch;
  useFocusEffect(
    React.useCallback(() => {
      refetchMyRooms();
      myParties.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refetchMyRooms]),
  );

  const qcHome = useQueryClient();
  const refresh = () => Promise.all([me.refetch(), publicRooms.refetch(), myRooms.refetch(), myParties.refetch(), qcHome.invalidateQueries({ queryKey: ['friends'] })]);

  const [confirmRoom, setConfirmRoom] = useState<PublicRoomSummary | null>(null);
  const showAd = useActionAd();
  const [joining, setJoining] = useState(false);
  const joinPublic = async (room: PublicRoomSummary) => {
    setJoining(true);
    try {
      const res = await roomService.joinPublic(room.id);
      if (res.status === 'pending') showToast({ variant: 'info', title: t('join.requestSent') });
    } catch (err) {
      // Full / closed / gone: say so and stay here (it used to open the room anyway, then bounce back).
      setJoining(false);
      setConfirmRoom(null);
      showToast({ variant: 'error', title: errorMessage(err) });
      publicRooms.refetch();
      return;
    }
    setJoining(false);
    setConfirmRoom(null);
    await showActionAd();
    navigation.navigate('Room', { roomId: room.id });
  };
  // Members go straight in; anyone else confirms "Join this room?" first.
  const openPublic = (room: PublicRoomSummary) => {
    if (room.isMember) navigation.navigate('Room', { roomId: room.id });
    else setConfirmRoom(room);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageBackground />
      {/* Diagonal, so the header reads as one even piece (top-to-bottom made it look like two halves). */}
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        {/* The app theme's header effects: turning rays, stars, aurora light, gold line. */}
        <StarScope>
        <HeaderFx theme={appTheme} top={insets.top} />
        <SafeAreaView edges={['top']}>
          {/* App icon on the left · the title logo small in the centre · photo on the right. */}
          <Row style={{ alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: 2 }}>
            <View style={styles.headSide}>
              <StarBox>
                <AppIcon size={54} />
              </StarBox>
            </View>
            {/* Big title, same header height: the logo overlaps the header padding a little. */}
            <View style={{ flex: 1, alignItems: 'center', marginVertical: -6 }}>
              <StarBox>
                <Logo105 height={70} />
              </StarBox>
            </View>
            {/* Photo with the play-coins balance as a small gold pill hanging under it. */}
            <View style={{ width: 60, alignItems: 'flex-end' }}>
              <StarBox style={{ alignItems: 'center' }}>
              <Pressable onPress={() => navigation.navigate('Profile')}>
                <Avatar avatarKey={me.data?.avatarKey ?? 'a1'} size={44} ring="#FDE68A" />
              </Pressable>
              {me.data ? (
                <CoinPill coins={me.data.coins ?? 0} label={formatCoins(me.data.coins ?? 0)} onPress={() => showToast({ variant: 'info', title: t('coins.playOnly') })} />
              ) : null}
              </StarBox>
            </View>
          </Row>
        </SafeAreaView>
        </StarScope>
      </LinearGradient>

      <PullToRefresh refreshing={me.isRefetching || publicRooms.isRefetching || myRooms.isRefetching} onRefresh={refresh}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl + insets.bottom }} showsVerticalScrollIndicator={false}>
        <Row gap={spacing.md} style={{ paddingHorizontal: spacing.lg, marginTop: spacing.lg, alignItems: 'stretch' }}>
          <BigAction
            icon="add-circle"
            title={t('home.createRoom')}
            desc={t('home.createRoomDesc')}
            colors={appTheme.createStops ?? appTheme.createCard}
            delay={0}
            onPress={() => navigation.navigate('CreateRoom')}
          />
          <BigAction
            icon="enter"
            title={t('home.joinRoom')}
            desc={t('home.joinRoomDesc')}
            // Designed per theme: always different from Create, always in the theme (owner, 2026-12-01).
            colors={appTheme.joinStops ?? appTheme.joinCard}
            delay={120}
            onPress={() => navigation.navigate('JoinRoom')}
          />
        </Row>

        {/* Daily bonus: today's rewarded ads, each worth more coins (hidden when ads are off). */}
        <DailyBonusCard />
        <OfferPopup />

        <Row gap={spacing.md} style={{ paddingHorizontal: spacing.lg, marginTop: spacing.md }}>
          {(
            [
              ['megaphone', t('home.caller'), t('home.callerDesc'), appTheme.createCard, () => navigation.navigate('Caller')],
              ['book', t('home.howToPlay'), t('home.howToPlayDesc'), appTheme.joinCard, () => navigation.navigate('HowToPlay')],
            ] as [IconName, string, string, readonly string[], () => void][]
          ).map(([icon, title, desc, grad, onPress]) => (
            // Framed in the app theme's own card colours (owner, 2026-12-11).
            <LinearGradient
              key={title}
              colors={[grad[0], grad[grad.length - 1]] as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.pickFrame}
            >
              <Pressable
                onPress={onPress}
                style={({ pressed }) => [styles.pickCard, { backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1 }]}
              >
                <LinearGradient colors={[grad[0], grad[grad.length - 1]] as [string, string]} style={styles.pickIcon}>
                  <Ionicons name={icon} size={18} color="#FFFFFF" />
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <T variant="smallBold" numberOfLines={1}>
                    {title}
                  </T>
                  <T variant="tiny" muted numberOfLines={1}>
                    {desc}
                  </T>
                </View>
                <Ionicons name="chevron-forward" size={14} color={appTheme.primaryLight} />
              </Pressable>
            </LinearGradient>
          ))}
        </Row>

        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
          <SectionHeading icon="sparkles" title={t('party.homeTitle')} />
          <View style={styles.partyGrid}>
            {(['draw', 'spy', 'rush', 'biz', 'ludo', 'show'] as PartyKind[]).map((k, i) => (
              <PartyCard
                key={k}
                kind={k}
                delay={200 + i * 90}
                live={(myParties.data ?? []).filter((g) => g.kind === k && g.status !== 'finished').length}
                onPress={() => navigation.navigate('PartyIntro', { kind: k })}
              />
            ))}
          </View>
        </View>

        {settings.data?.maintenance_message ? (
          <Card style={{ margin: spacing.lg, marginBottom: 0, borderColor: colors.warning }}>
            <T variant="smallBold" color={colors.warning}>
              {t('home.maintenance')}
            </T>
            <T variant="small">{settings.data.maintenance_message}</T>
          </Card>
        ) : null}

        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
          <SectionHeading
            icon="earth"
            title={t('home.publicRooms')}
            count={publicRooms.data?.length || undefined}
            onSeeAll={() => navigation.navigate('JoinRoom')}
          />
        </View>
        {publicRooms.data?.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
          >
            {publicRooms.data.slice(0, 10).map((r) => (
              <PublicRoomCard key={r.id} room={r} onPress={() => openPublic(r)} />
            ))}
          </ScrollView>
        ) : (
          <View style={{ paddingHorizontal: spacing.lg }}>
            <EmptyCard icon="earth" title={t('home.publicRoomsEmptyTitle')} hint={t('home.publicRoomsEmpty')} />
          </View>
        )}

        <HomeFriends onSeeAll={() => navigation.navigate('Friends')} />

        <MyRoomsStack rooms={myRooms.data ?? []} onSeeAll={() => navigation.navigate('MyRooms')} onOpen={(r) => openMyRoom(navigation, r)} />
      </ScrollView>
      </PullToRefresh>
      <AdBanner placement="home_banner" />
      <ConfirmModal
        visible={confirmRoom !== null}
        icon="enter-outline"
        gradient={BRAND_GRADIENT}
        title={t('join.confirmTitle', { title: confirmRoom?.title ?? '' })}
        message={t('join.confirmMessage', {
          host: confirmRoom?.hostName ?? '—',
          price: formatRupees(confirmRoom?.ticketPrice ?? 0),
          count: confirmRoom?.memberCount ?? 0,
          max: confirmRoom?.maxPlayers ?? 0,
        })}
        confirmLabel={t('join.join')}
        loading={joining}
        confirmAd={showAd}
        onConfirm={() => confirmRoom && joinPublic(confirmRoom)}
        onCancel={() => setConfirmRoom(null)}
      />
    </View>
  );
}

/** Short balance for the small pill: 1,250 → 1.2K, 25,000 → 25K, 1,500,000 → 1.5M. */
function compactCoins(n: number): string {
  const v = Number(n) || 0;
  if (v >= 1e6) return `${Math.floor(v / 1e5) / 10}M`;
  if (v >= 1e4) return `${Math.floor(v / 1e3)}K`;
  if (v >= 1e3) return `${Math.floor(v / 100) / 10}K`;
  return String(Math.floor(v));
}

const styles = StyleSheet.create({
  coinEdge: { borderRadius: 999, padding: 1.5 },
  coinChip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingLeft: 1.5, paddingRight: 6, paddingVertical: 1.5, backgroundColor: '#0B1026' },
  qaTile: { borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  partyGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  partyGroup: { alignItems: 'center', marginBottom: spacing.sm },
  partyGroupVs: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, color: '#F59E0B' },
  partyGroupLine: { flex: 1, height: StyleSheet.hairlineWidth },
  partyTile: { borderRadius: 22, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 7 }, elevation: 8 },
  partyEdge: { borderRadius: 22, padding: 2 },
  partyGradient: { height: 118, borderRadius: 20, alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  partyInner: { position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  partyBand: { position: 'absolute', top: -40, bottom: -40, width: 22, backgroundColor: 'rgba(255,255,255,0.08)', transform: [{ rotate: '24deg' }] },
  partyFoot: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 52 },
  partyGem: { position: 'absolute', left: 9, top: 9, width: 9, height: 9, borderRadius: 2, overflow: 'hidden', transform: [{ rotate: '45deg' }], borderWidth: 0.8, borderColor: '#FFF7D6' },
  partyNameBox: { alignSelf: 'stretch', alignItems: 'center', paddingHorizontal: 6, paddingBottom: 9, gap: 4 },
  partyUnder: { width: '70%', height: 2, borderRadius: 1 },
  partyName: { fontFamily: fonts.display, fontSize: 14, lineHeight: 19, color: '#fff', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  partyLive: { position: 'absolute', right: 7, top: 7, flexDirection: 'row', alignItems: 'center', gap: 4, height: 20, borderRadius: 10, paddingHorizontal: 7, backgroundColor: 'rgba(0,0,0,0.4)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  partyOpening: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 20 },
  partyLiveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ADE80' },
  qaGradient: { padding: 14, paddingTop: 12, paddingBottom: 12, justifyContent: 'flex-start' },
  qaWatermark: { position: 'absolute', right: -12, top: -14 },
  qaIcon: {
    marginBottom: 8,
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qaLabel: { fontSize: 15.5, fontFamily: fonts.semibold },
  qaOrb: { position: 'absolute', width: 120, height: 120, borderRadius: 60, left: -30, bottom: -60, backgroundColor: 'rgba(255,255,255,0.12)' },
  qaGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 46 },
  pickFrame: { flex: 1, borderRadius: 17.5, padding: 1.5 },
  pickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  pickIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  pubCard: { width: 240, borderRadius: radius.lg + 2, borderWidth: 1, overflow: 'hidden' },
  pubBand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  pubBandIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pubStatus: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  pubLiveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  pubBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  pubPrice: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pubJoin: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  roomCard: { paddingVertical: spacing.md, paddingHorizontal: spacing.md },
  roomTile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  headIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  headGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 18 },
  headSpark: { position: 'absolute', right: 4, top: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: '#FDE68A' },
  headTitle: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  headLine: { height: 3, width: 34, borderRadius: 2, marginTop: 1 },
  rule: { flex: 1, height: 1, minWidth: 8 },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, borderRadius: 15, paddingLeft: 12, paddingRight: 6, marginRight: 4 },
  seeAllCount: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  peek: { position: 'absolute', left: 0, right: 0, top: 0, borderRadius: radius.lg, borderWidth: 1.5 },
  listHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  hero: { paddingBottom: spacing.sm + 2, borderBottomLeftRadius: radius.md, borderBottomRightRadius: radius.md, overflow: 'hidden' },
  headSide: { width: 60, alignItems: 'flex-start' },
  // No elevation: Android's shadow turns into a dark smear when a system dialog dims the screen.
  big: { borderRadius: radius.xl, padding: spacing.md + 2, minHeight: 118 },
  greeting: { fontFamily: fonts.bold, fontSize: 17, color: '#fff', includeFontPadding: false },
  bigIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLine: { alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  smallTile: { flex: 1, paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.md },
  smallTileIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { justifyContent: 'space-between', paddingHorizontal: spacing.lg, marginTop: spacing.xl, marginBottom: spacing.sm },
  roomIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
