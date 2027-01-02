import React, { useEffect, memo, useState } from 'react';
import { Deferred } from '@/components/Deferred';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Button, T, type ButtonLook } from '@/components/ui';
import { warmCelebrationSound, withTap } from '@/services/sounds';
import { GlassSheen } from '@/components/GlassSheen';
import { fonts, spacing, heroGradient } from '@/theme';
import { PACK_BIZ_FROM, PACK_DRAW_FROM, PACK_LUDO_FROM, PACK_RUSH_FROM, THEME_PACKS, packFrameCode, type ThemePack } from '@/theme/themePacks';
import { packBadgeCode } from '@/theme/premiumBadges';
import { Avatar } from '@/components/Avatar';
import { NameBadge } from '@/components/NameBadge';
import { TicketView } from '@/components/TicketView';
import { CardBack, SpyCard } from '@/components/PremiumCards';
import { LudoLookThumb } from '@/screens/party/parts/LudoArt';
import { RushDeckThumb } from '@/screens/party/parts/RushCards';
import { BoardShot } from '@/data/boardShots';
import { splitAvatarKey } from '@/theme/premiumFrames';
import type { TicketSetKey } from '@/theme/premiumTickets';
import { ultraPreviews } from '@/theme/ultraAssets';
import { APP_THEMES, mixHex, type AppThemeKey } from '@/theme';

/** The previewed pack's own Create gradient for its Apply button (owner, 2027-01-01: not the app theme's). */
function packLook(id: string): ButtonLook | undefined {
  const th = APP_THEMES[`pk_${id}` as AppThemeKey];
  if (!th) return undefined;
  return { stops: th.createStops ?? th.createCard, edge: th.edge ?? [mixHex(th.primaryLight, '#FFFFFF', 0.4), th.createCard[1], th.primaryLight, th.createCard[0]], ink: th.createInk ?? '#FFFFFF' };
}
import { ThemePage } from '@/components/AppThemePicker';
import { UltraWinCard } from '@/components/UltraWinCard';
import { useWinnerStore } from '@/state/winnerStore';
import { useMe } from '@/hooks/useMe';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { RETIRED_ULTRA } from '@/services/lookAccess';
import { BuyPanel } from '@/components/store/BuyPanel';
import type { StoreItem } from '@/services/storeService';
import { AurexIcon } from '@/components/AurexIcon';

export const ULTRA_PACKS = (): ThemePack[] => THEME_PACKS.filter((p) => p.ultra != null && !RETIRED_ULTRA.has(p.ultra));

/** A remote picture with a spinner until it loads. */
function Pic({ uri, w, h }: { uri: string; w: number; h: number }) {
  const [done, setDone] = useState(false);
  return (
    <View style={{ width: w, height: h, borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' }}>
      {!done ? <ActivityIndicator color="#F5D06F" style={StyleSheet.absoluteFill} /> : null}
      <Image source={{ uri }} style={{ width: w, height: h }} resizeMode="contain" onLoadEnd={() => setDone(true)} />
    </View>
  );
}

/** An ultra pack tile like the theme pack tiles: the pack's header colours with its card back, photo ring,
 *  spy card and the pack's own ticket on top (owner, 2026-12-29: the app-theme picture alone said too little). */
const TICKET_SAMPLE = [4, 0, 21, 0, 45, 0, 63, 0, 85, 0, 12, 0, 33, 0, 57, 0, 71, 88, 7, 18, 0, 39, 48, 0, 66, 0, 0];
const TICKET_STRUCK = new Set([4, 33, 57, 18, 66]);

const Tile = memo(function Tile({ p, w, on, label, onPress }: { p: ThemePack; w: number; on: boolean; label: string; onPress: (p: ThemePack) => void }) {
  const { t } = useTranslation();
  const me = useMe();
  const i = THEME_PACKS.indexOf(p);
  const key = `pk_${p.id}`;
  const hero = (APP_THEMES[key as AppThemeKey] ?? { hero: heroGradient }).hero;
  const photo = splitAvatarKey(me.data?.avatarKey).avatar;
  const artW = w - 12;
  return (
    <Pressable onPress={withTap(() => onPress(p))} style={({ pressed }) => [{ width: w, borderRadius: 16, overflow: 'hidden' }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <GlassSheen radius={16} />
      <View style={{ padding: 6 }}>
        <LinearGradient colors={hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.art, { width: artW, minHeight: Math.round(artW * 0.86) }]} renderToHardwareTextureAndroid shouldRasterizeIOS>
          <View style={[styles.artGlow, { backgroundColor: p.acc }]} />
          {/* drawn one tile a frame (no hang when the tab opens) */}
          <Deferred w={artW - 12} h={Math.round(artW * 0.7)}>
          <View style={styles.artRow} pointerEvents="none">
            <CardBack kind={key} width={Math.round(artW * 0.2)} />
            <Avatar avatarKey={`${photo}|${packFrameCode(i)}`} size={Math.round(artW * 0.36)} hero={hero} />
            <SpyCard kind={key} width={Math.round(artW * 0.24)} word="MANGO" />
          </View>
          <View style={{ width: artW - 12, marginTop: 4 }} pointerEvents="none">
            <TicketView cells={TICKET_SAMPLE} marked={TICKET_STRUCK} compact look={{ set: key as TicketSetKey }} />
          </View>
          </Deferred>
          <View style={styles.count}>
            <T style={styles.countText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              11
            </T>
            <Ionicons name="layers" size={10} color="#3B1D00" />
          </View>
        </LinearGradient>
        <T style={styles.name} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {t(`store.ultra.names.${p.id}`)}
        </T>
        <View style={[styles.chip, on && styles.chipOn]}>
          {on ? <Ionicons name="checkmark-circle" size={13} color="#3B1D00" /> : /^[0-9]+$/.test(label) ? <AurexIcon size={13} /> : <Ionicons name="sparkles" size={13} color="#FDE68A" />}
          <T style={[styles.chipText, on && { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {on ? t('store.inUse') : /^[0-9]+$/.test(label) ? `${t('store.buyShort')} · ${label}` : label}
          </T>
        </View>
      </View>
    </Pressable>
  );
});

/**
 * Ultra packs (admin / premium preview only): the owner's approved redesigned packs. A tile opens
 * every approved look (11 pictures) with Apply (theme, ticket, celebration, ring, badge, card backs).
 */

/** One look of an ultra pack, drawn with the game's own components. */
function LiveLook({ p, what, w, avatar, name, fallback }: { p: ThemePack; what: string; w: number; avatar: string; name: string; fallback: React.ReactNode }) {
  const i = THEME_PACKS.indexOf(p);
  const key = `pk_${p.id}`;
  const photo = splitAvatarKey(avatar).avatar;
  switch (what) {
    case 'ring':
      return <Avatar avatarKey={`${photo}|${packFrameCode(i)}`} size={120} hero={(APP_THEMES[key as AppThemeKey] ?? { hero: heroGradient }).hero} />;
    case 'badge':
      return (
        <View style={{ alignItems: 'center', paddingVertical: 14 }}>
          <NameBadge code={packBadgeCode(i)} size="md" center />
        </View>
      );
    case 'ticket':
      return (
        <View style={{ width: Math.min(w, 340) }} pointerEvents="none">
          <TicketView cells={TICKET_SAMPLE} marked={TICKET_STRUCK} compact look={{ set: key as TicketSetKey }} />
        </View>
      );
    case 'ludo':
      return <LudoLookThumb index={PACK_LUDO_FROM + i} size={Math.min(w, 320)} />;
    case 'rush':
      return <RushDeckThumb index={PACK_RUSH_FROM + i} size={Math.min(w, 240)} />;
    case 'biz':
      return <BoardShot kind="biz" look={PACK_BIZ_FROM + i} size={Math.min(w, 340)} />;
    case 'draw':
      return <BoardShot kind="draw" look={PACK_DRAW_FROM + i} w={Math.min(w, 320)} h={Math.min(w, 320) * (498 / 388)} />;
    case 'show':
      return <CardBack kind={key} width={120} />;
    case 'spy':
      return <SpyCard kind={key} width={200} word="MANGO" />;
    default:
      return <>{fallback}</>;
  }
}

/** The height a look takes, so its place is kept while it waits to be drawn (nothing jumps while scrolling). */
function lookH(what: string, w: number): number {
  const m = Math.min(w, 300);
  if (what === 'theme') return Math.round(m * 1.9);
  if (what === 'winner') return Math.round(m * 1.62) + 44;
  if (what === 'ring') return 150;
  if (what === 'badge') return 60;
  if (what === 'ticket') return Math.round(Math.min(w, 340) * 0.42);
  if (what === 'ludo') return Math.min(w, 320);
  if (what === 'rush') return Math.round(Math.min(w, 240) * 0.8);
  if (what === 'biz') return Math.min(w, 340);
  if (what === 'draw') return m;
  if (what === 'show') return 170;
  if (what === 'spy') return 140;
  return 200;
}

/** Two ultra pack tiles side by side: one row of the Store's virtualised list (only rows on screen are drawn). */
export const UltraTileRow = memo(function UltraTileRow({ packs, isOn, labelOf, onOpen }: { packs: ThemePack[]; isOn: (p: ThemePack) => boolean; labelOf: (p: ThemePack) => string; onOpen: (p: ThemePack) => void }) {
  const { width } = useWindowDimensions();
  const tileW = Math.floor((width - spacing.lg * 2 - spacing.sm) / 2);
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
      {packs.map((p) => (
        <Tile key={p.id} p={p} w={tileW} on={isOn(p)} label={labelOf(p)} onPress={onOpen} />
      ))}
    </View>
  );
});

/** The ultra packs in rows of two. */
export function ultraRows(): ThemePack[][] {
  const all = ULTRA_PACKS();
  const out: ThemePack[][] = [];
  for (let i = 0; i < all.length; i += 2) out.push(all.slice(i, i + 2));
  return out;
}

/** The pack's preview window (opened from a tile). */
export const UltraPreview = memo(function UltraPreview({ open, setOpen, isOn, onApply, canUse, itemOf, onNeedAurex }: { open: ThemePack | null; setOpen: (p: ThemePack | null) => void; isOn: (p: ThemePack) => boolean; onApply: (p: ThemePack) => void; canUse: (p: ThemePack) => boolean; itemOf: (p: ThemePack) => StoreItem | null; onNeedAurex: () => void }) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  // the pack's winner sound is loaded as soon as its preview opens, so Play starts it at once
  useEffect(() => {
    if (open) warmCelebrationSound(`PK-${open.id}`);
  }, [open]);
  const me = useMe();
  const sample = { userId: me.data?.id ?? 'me', name: me.data?.displayName || 'Manasa', avatarKey: me.data?.avatarKey ?? '', ticketSerial: 1, numbers: [] };
  const picW = Math.min(width - 48, 460);
  const labels = ['theme', 'ring', 'badge', 'winner', 'ticket', 'ludo', 'rush', 'biz', 'draw', 'show', 'spy'];
  return (
    <>
      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <View style={styles.back}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(null)} />
          {open ? (
            <View style={[styles.card, { width: picW + 24, maxHeight: height * 0.88 }]}>
              {/* the window in the pack's own app theme */}
              <LinearGradient colors={(APP_THEMES[`pk_${open.id}` as AppThemeKey] ?? { hero: heroGradient }).hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              <View style={styles.head}>
                <T style={styles.title} numberOfLines={1}>
                  {t(`store.ultra.names.${open.id}`)}
                </T>
                <Pressable onPress={withTap(() => setOpen(null))} hitSlop={8} accessibilityLabel={t('common.close')} style={styles.close}>
                  <Ionicons name="close" size={20} color="#fff" />
                </Pressable>
              </View>
              <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingBottom: 8 }} showsVerticalScrollIndicator={false} removeClippedSubviews>
                {ultraPreviews(open.ultra!).map((uri, k) => (
                  // each look waits its turn to be drawn, then scrolls as one picture (no lag)
                  <View key={uri} renderToHardwareTextureAndroid shouldRasterizeIOS>
                    <T style={styles.label}>{t(`store.ultra.looks.${labels[k]}`)}</T>
                    <Deferred w={picW} h={lookH(labels[k], picW)}>
                    {labels[k] === 'theme' ? (
                      // the app as it really looks in this theme (header + page), not a picture
                      <View style={{ alignItems: 'center' }}>
                        <ThemePage k={`pk_${open.id}` as AppThemeKey} w={Math.min(picW, 300)} fit />
                      </View>
                    ) : labels[k] === 'winner' ? (
                      // the real winner card of this pack; Play shows it over the screen with its celebration and sound
                      <View style={{ alignItems: 'center', gap: 8 }}>
                        <UltraWinCard u={open.ultra!} items={[{ prize: 'full_house', amount: 500, winners: [sample] }]} meId={sample.userId} iWon onClose={() => {}} width={Math.min(picW, 300)} />
                        <Pressable
                          onPress={withTap(() => {
                            const p = open;
                            setOpen(null);
                            // after this window has closed (two pop-ups at once: Android dropped the winner card)
                            setTimeout(() => useWinnerStore.getState().previewWin(`PK-${p.id}`, sample), 420);
                          })}
                          style={styles.play}
                        >
                          <Ionicons name="play" size={16} color="#3B1D00" />
                          <T style={styles.playText}>{t('store.playCelebration')}</T>
                        </Pressable>
                      </View>
                    ) : (
                      // every look drawn live, exactly as the game shows it (the web pictures went out of date)
                      <View style={{ alignItems: 'center' }}>
                        <LiveLook p={open} what={labels[k]} w={picW} avatar={me.data?.avatarKey ?? ''} name={me.data?.displayName || 'Manasa'} fallback={<Pic uri={uri} w={picW} h={Math.round(picW * 0.75)} />} />
                      </View>
                    )}
                    </Deferred>
                  </View>
                ))}
              </ScrollView>
              {canUse(open) ? (
                <Button
                  title={isOn(open) ? t('store.inUse') : t('store.applyPack')}
                  icon={isOn(open) ? 'checkmark-circle' : 'sparkles'}
                  variant="gold"
                  look={packLook(open.id)}
                  onPress={() => {
                    const p = open;
                    setOpen(null);
                    onApply(p);
                  }}
                  style={{ marginTop: 10 }}
                />
              ) : itemOf(open) ? (
                <View style={{ marginTop: 10 }}>
                  <BuyPanel it={itemOf(open)!} name={t(`store.ultra.names.${open.id}`)} onNeedAurex={onNeedAurex} />
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
});

const styles = StyleSheet.create({
  art: { borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  artGlow: { position: 'absolute', width: 140, height: 140, borderRadius: 70, opacity: 0.22 },
  artRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  count: { position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
  countText: { fontFamily: fonts.bold, fontSize: 9.5, lineHeight: 13, color: '#3B1D00' },
  name: { fontFamily: fonts.semibold, fontSize: 14, color: '#fff', textAlign: 'center', marginTop: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 6, paddingVertical: 6, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.5)' },
  chipOn: { backgroundColor: '#F5B700', borderColor: '#FFF1A8' },
  chipText: { fontFamily: fonts.semibold, fontSize: 12, color: '#FDE68A' },
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 20, overflow: 'hidden', padding: 12, borderWidth: 1.5, borderColor: '#F2CF63' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 18, color: '#FDE68A' },
  close: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)' },
  play: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F5B700', borderWidth: 1, borderColor: '#FFF1A8' },
  playText: { fontFamily: fonts.bold, fontSize: 13, color: '#3B1D00' },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: 'rgba(255,255,255,0.85)', marginBottom: 4 },
});
