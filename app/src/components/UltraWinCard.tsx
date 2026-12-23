import React from 'react';
import { Dimensions, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { PrizeWin } from '@/state/winnerStore';
import { fonts } from '@/theme';
import { ULTRA_WIN_CARDS, type WinText } from '@/theme/ultraWinCards';
import { THEME_PACKS } from '@/theme/themePacks';
import { Avatar } from './Avatar';
import { formatRupees } from './Money';
import { isFreeRoom } from '@/state/stakeStore';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** The ultra pack of an app theme key ("pk_uhearts" → 0), else null. */
export const ultraOfTheme = (appTheme: string | undefined): number | null =>
  THEME_PACKS.find((p) => `pk_${p.id}` === appTheme)?.ultra ?? null;

/** Text placed on the picture: centred on (cx, cy) unless `left` is given. */
function PicText({ spec, s, text, left, width }: { spec: WinText; s: number; text: string; left?: number; width?: number }) {
  const fs = spec.fs * s;
  const w = (width ?? 360) * s;
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
      style={{
        position: 'absolute',
        left: left != null ? left * s : spec.cx * s - w / 2,
        width: w,
        top: spec.cy * s - fs * 0.75,
        height: fs * 1.5,
        lineHeight: fs * 1.5,
        textAlign: left != null ? 'left' : 'center',
        fontSize: fs,
        color: spec.fill,
        fontFamily: spec.serif ? 'serif' : fonts.bold,
        fontWeight: spec.w === '800' ? '800' : '700',
        letterSpacing: spec.ls * s,
        includeFontPadding: false,
        textShadowColor: spec.stroke ?? 'rgba(0,0,0,0.35)',
        textShadowRadius: spec.stroke ? 3 : 2,
        textShadowOffset: { width: 0, height: 1 },
      }}
    >
      {text}
    </Text>
  );
}

/** One horizontal band [y0, y1) of the card picture. */
function Band({ img, W, H, y0, y1, s }: { img: number; W: number; H: number; y0: number; y1: number; s: number }) {
  return (
    <View style={{ width: W * s, height: (y1 - y0) * s, overflow: 'hidden' }}>
      <Image source={img} resizeMethod="scale" style={{ position: 'absolute', top: -y0 * s, left: 0, width: W * s, height: H * s }} />
    </View>
  );
}

/**
 * The winner card of an ultra pack, exactly the approved picture: top part (ribbon, emblem,
 * title), one name plate per winner (the plate band repeats) and the bottom with the approved
 * small ticket.
 */
export function UltraWinCard({ u, items, meId, iWon, onClose }: { u: number; items: PrizeWin[]; meId?: string; iWon: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const c = ULTRA_WIN_CARDS[u];
  const win = Dimensions.get('window');

  const people = new Map<string, { winner: PrizeWin['winners'][number]; prizes: string[]; total: number }>();
  items.forEach((item) => {
    const count = item.winners.length || 1;
    const each = Math.floor((item.amount / count) * 100) / 100;
    item.winners.forEach((w) => {
      const p = people.get(w.userId) ?? { winner: w, prizes: [], total: 0 };
      p.prizes.push(t(`prizes.${item.prize}`));
      p.total += each;
      people.set(w.userId, p);
    });
  });
  const rows = [...people.values()];
  const free = isFreeRoom();

  const top = c.plate.y;
  const plateH = c.plate.h + 8; // the band holds the plate and a little of the card round it
  const plateY0 = c.plate.y - 4;
  const bottomY0 = plateY0 + plateH;
  const shownRows = Math.min(rows.length, 3);
  const totalH = top - 4 + plateH * shownRows + (c.H - bottomY0);
  const s = Math.min((win.width * 0.92) / c.W, (win.height * 0.9) / totalH);
  const prizeNames = items.map((i) => t(`prizes.${i.prize}`)).join(' · ');

  return (
    <View style={{ width: c.W * s }}>
      {/* top: ribbon, emblem, title */}
      <View>
        <Band img={c.img} W={c.W} H={c.H} y0={0} y1={plateY0} s={s} />
        <PicText spec={c.ribbon} s={s} text={prizeNames.toUpperCase()} width={200} />
        <PicText spec={c.title} s={s} text={(iWon ? t('winner.congrats') : t('winner.title')).toUpperCase()} width={c.plate.w} />
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={{ position: 'absolute', left: (c.W - 100) * s, top: 66 * s, width: 80 * s, height: 80 * s }}
        />
      </View>
      {/* one plate per winner (3 shown, the rest scroll) */}
      <ScrollView style={{ maxHeight: plateH * shownRows * s }} showsVerticalScrollIndicator={false} bounces={false} nestedScrollEnabled>
        {rows.map(({ winner, prizes, total }) => {
          const leftX = c.avatar.cx + c.avatar.r + 10;
          const rightX = c.amountPill && !free ? c.amountPill.x - 6 : c.plate.x + c.plate.w - 12;
          const sub = c.amountPill || free ? prizes.join(' · ') : `${t('winner.wonAmount', { amount: formatRupees(Math.round(total * 100) / 100) })} · ${prizes.join(' · ')}`;
          return (
            <View key={winner.userId}>
              <Band img={c.img} W={c.W} H={c.H} y0={plateY0} y1={plateY0 + plateH} s={s} />
              <View style={{ position: 'absolute', left: (c.avatar.cx - c.avatar.r) * s, top: (c.avatar.cy - c.avatar.r - plateY0) * s }}>
                <Avatar avatarKey={winner.avatarKey} size={c.avatar.r * 2 * s} />
              </View>
              <PicText spec={{ ...c.name, cy: c.name.cy - plateY0 }} s={s} left={leftX} width={rightX - leftX} text={winner.userId === meId ? t('winner.you') : winner.name} />
              <PicText spec={{ ...c.sub, cy: c.sub.cy - plateY0 }} s={s} left={leftX} width={rightX - leftX} text={sub} />
              {c.amountPill && c.amount && !free ? (
                <PicText
                  spec={{ ...c.amount, cx: c.amountPill.x + c.amountPill.w / 2, cy: c.amount.cy - plateY0 }}
                  s={s}
                  width={c.amountPill.w - 6}
                  text={formatRupees(Math.round(total * 100) / 100)}
                />
              ) : null}
            </View>
          );
        })}
      </ScrollView>
      {/* bottom: the approved small ticket, exactly as drawn (every number struck) */}
      <View>
        <Band img={c.img} W={c.W} H={c.H} y0={bottomY0} y1={c.H} s={s} />
        {c.caption ? <PicText spec={{ ...c.caption, cy: c.caption.cy - bottomY0 }} s={s} text={prizeNames} width={300} /> : null}
      </View>
    </View>
  );
}
