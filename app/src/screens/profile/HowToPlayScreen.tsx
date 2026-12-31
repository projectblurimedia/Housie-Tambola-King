import { GlassSheen } from '@/components/GlassSheen';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Row, Screen, Spacer, T } from '@/components/ui';
import { TicketView } from '@/components/TicketView';
import { GameArtView } from '@/screens/party/parts/GameArtView';
import type { PartyKind } from '@/services/partyService';
import { withTap } from '@/services/sounds';
import { currentAppTheme, fonts, heroGradient, radius, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

const DEMO = [4, 0, 21, 0, 45, 0, 63, 0, 85, 0, 12, 0, 33, 0, 57, 0, 71, 88, 7, 18, 0, 39, 48, 0, 66, 0, 0];
const TOP_LINE = new Set([4, 21, 45, 63, 85]);

type IconName = keyof typeof Ionicons.glyphMap;
type Tab = 'housie' | 'create' | PartyKind;
const PARTY: PartyKind[] = ['draw', 'spy', 'rush', 'biz', 'ludo', 'show'];

/** Housie, in the order a game happens (howToPlay.s<n>t / s<n>). */
const HOUSIE: IconName[] = ['enter', 'pricetags', 'list', 'ticket', 'megaphone', 'trophy', 'shield-checkmark', 'chatbubbles'];
/** Creating a room or a party game (howToPlay.c<n>t / c<n>). */
const CREATE: IconName[] = ['add-circle', 'albums', 'lock-open', 'cash', 'people', 'options', 'share-social', 'play'];
const PARTY_ICONS: IconName[] = ['people', 'sparkles', 'game-controller', 'trophy'];

/**
 * How to play (owner, 2026-12-31): one tab for Housie, one for creating a room / party game, and one for
 * every party game — each with a picture of the game at the top and its steps as a numbered timeline.
 */
export function HowToPlayScreen() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('housie');
  const tabs: [Tab, string][] = [
    ['housie', t('howToPlay.tabHousie')],
    ['create', t('howToPlay.tabCreate')],
    ...PARTY.map((k) => [k, t(`party.${k}.title`)] as [Tab, string]),
  ];
  const steps: { icon: IconName; title: string; body: string }[] =
    tab === 'housie'
      ? HOUSIE.map((icon, i) => ({ icon, title: t(`howToPlay.s${i + 1}t`), body: t(`howToPlay.s${i + 1}`) }))
      : tab === 'create'
        ? CREATE.map((icon, i) => ({ icon, title: t(`howToPlay.c${i + 1}t`), body: t(`howToPlay.c${i + 1}`) }))
        : [
            ...[1, 2, 3, 4].map((n) => ({ icon: PARTY_ICONS[n - 1], title: t(`howToPlay.partyStep${n}`), body: t(`party.${tab}.step${n}`) })),
            { icon: 'medal' as IconName, title: t('howToPlay.partyWin'), body: tab === 'spy' ? t('howToPlay.spyWin') : t(`party.scoresHow.${tab}`) },
          ];

  return (
    <Screen scroll title={t('howToPlay.title')}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={{ marginHorizontal: -spacing.lg, flexGrow: 0 }}>
        {tabs.map(([k, label]) => {
          const on = k === tab;
          return (
            <Pressable key={k} onPress={withTap(() => setTab(k))} style={[styles.tab, on && styles.tabOn]}>
              {on ? <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={StyleSheet.absoluteFill} /> : null}
              <T style={[styles.tabText, on && { color: '#3B1D00' }]} numberOfLines={1}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </ScrollView>
      <Spacer h={spacing.sm} />
      <Hero tab={tab} />
      <Spacer />
      <Timeline steps={steps} />
    </Screen>
  );
}

/** The picture at the top of each tab: a real ticket, a drawn create screen, or the party game's own art. */
function Hero({ tab }: { tab: Tab }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const w = width - spacing.lg * 2;
  return (
    <View style={styles.hero}>
      <GlassSheen radius={radius.lg} />
      {tab === 'housie' ? (
        <View style={{ padding: 10, gap: 8 }}>
          <T variant="small" muted center>
            {t('howToPlay.intro')}
          </T>
          <TicketView cells={DEMO} marked={TOP_LINE} wonLines={[true, false, false]} />
          <T variant="tiny" center color="#FDE68A">
            {t('howToPlay.demoNote')}
          </T>
        </View>
      ) : tab === 'create' ? (
        <CreateMock />
      ) : (
        <View style={{ alignItems: 'center', padding: 12, gap: 6 }}>
          <LinearGradient colors={heroGradient as unknown as [string, string, string]} style={[styles.artBox, { width: w - 24 }]}>
            <GameArtView kind={tab} width={Math.min(240, w - 60)} height={Math.min(180, (w - 60) * 0.75)} />
          </LinearGradient>
          <T style={styles.heroTitle}>{t(`party.${tab}.title`)}</T>
          <T variant="small" muted center>
            {t(`party.${tab}.tagline`)}
          </T>
        </View>
      )}
    </View>
  );
}

/** A drawn picture of creating: the Create / Join cards, the choices, and the room code to share. */
function CreateMock() {
  const { t } = useTranslation();
  const th = currentAppTheme();
  return (
    <View style={{ padding: 12, gap: 10 }}>
      <Row gap={10}>
        {[
          ['add-circle', t('home.createRoom'), th.createStops ?? th.createCard],
          ['enter', t('home.joinRoom'), th.joinStops ?? th.joinCard],
        ].map(([icon, label, cols]) => (
          <LinearGradient key={label as string} colors={cols as unknown as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mockTile}>
            <Ionicons name={icon as IconName} size={22} color="#fff" />
            <T style={styles.mockTileText} numberOfLines={1}>
              {label as string}
            </T>
          </LinearGradient>
        ))}
      </Row>
      <Row gap={6} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
        {[t('howToPlay.chipSeries'), t('howToPlay.chipPublic'), t('howToPlay.chipCoins'), t('howToPlay.chipTickets')].map((c, i) => (
          <View key={c} style={[styles.chip, i === 0 && styles.chipOn]}>
            <T style={[styles.chipText, i === 0 && { color: '#3B1D00' }]}>{c}</T>
          </View>
        ))}
      </Row>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <T variant="tiny" muted>
          {t('howToPlay.codeLabel')}
        </T>
        <Row gap={5}>
          {'K7Q2PX'.split('').map((ch, i) => (
            <View key={i} style={styles.codeBox}>
              <T style={styles.codeText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {ch}
              </T>
            </View>
          ))}
        </Row>
      </View>
    </View>
  );
}

function Timeline({ steps }: { steps: { icon: IconName; title: string; body: string }[] }) {
  // Steps in the app theme's own colours (owner, 2026-12-11), alternating its two card gradients.
  const th = currentAppTheme();
  const tint = (i: number): [string, string] => (i % 2 ? th.joinCard : th.createCard);
  return (
    <>
      {steps.map((step, i) => {
        const n = i + 1;
        const last = i === steps.length - 1;
        return (
          <Row key={`${n}-${step.title}`} gap={spacing.md} style={{ alignItems: 'stretch' }}>
            <View style={{ alignItems: 'center', width: 40 }}>
              <LinearGradient colors={tint(i)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dot}>
                <Ionicons name={step.icon} size={18} color="#fff" />
              </LinearGradient>
              {last ? null : <LinearGradient colors={[tint(i)[1], tint(i + 1)[0]]} style={styles.line} />}
            </View>
            <LinearGradient colors={tint(i)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.frame}>
              <View style={styles.card}>
                <GlassSheen radius={radius.lg} />
                <Row gap={6}>
                  <View style={[styles.num, { backgroundColor: tint(i)[1] }]}>
                    <T variant="tiny" color="#fff" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {n}
                    </T>
                  </View>
                  <T variant="h3" style={{ flex: 1 }}>
                    {step.title}
                  </T>
                </Row>
                <T variant="small" muted style={{ marginTop: 4 }}>
                  {step.body}
                </T>
              </View>
            </LinearGradient>
          </Row>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  tabs: { paddingHorizontal: spacing.lg, gap: 8 },
  tab: { height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(255,255,255,0.06)' },
  tabOn: { borderColor: '#FFF1A8' },
  tabText: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: '#fff' },
  hero: { borderRadius: radius.lg, overflow: 'hidden' },
  heroTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: '#FDE68A' },
  artBox: { borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  mockTile: { flex: 1, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  mockTileText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff' },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(0,0,0,0.25)' },
  chipOn: { backgroundColor: '#F5B700', borderColor: '#FFF1A8' },
  chipText: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: '#fff' },
  codeBox: { width: 30, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  codeText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: '#FDE68A' },
  dot: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' },
  line: { width: 3, flex: 1, marginVertical: 2, borderRadius: 2 },
  frame: { flex: 1, padding: 1.5, borderRadius: radius.lg + 1.5, marginBottom: spacing.md },
  card: { padding: spacing.md, borderRadius: radius.lg, overflow: 'hidden' },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
