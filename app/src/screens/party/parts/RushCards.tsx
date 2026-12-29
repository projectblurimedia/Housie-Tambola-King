import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { T } from '@/components/ui';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { rushColor, rushValue } from '@/game/engine/rush';
import { darkOf } from './BoardBits';
import { rushDeck, type RushDeck } from './rushDecks';
import { ULTRA_RUSH_FACES, FREE_RUSH_FACES, FREE_RUSH_BACK } from '@/theme/ultraRushFaces';

export const CARD_RATIO = 1.48;
const lighten = (hex: string, k = 0.35) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(v + (255 - v) * k);
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('')}`;
};

/** What a card shows: a number, or an icon / text for the action cards. */
function Face({ card, size, color }: { card: number; size: number; color: string }) {
  const v = rushValue(card);
  const txt = (s: string, k = 1) => (
    <T style={{ fontFamily: fonts.display, fontSize: size * k, lineHeight: size * k * 1.15, color, includeFontPadding: false }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
      {s}
    </T>
  );
  if (typeof v === 'number') return txt(String(v));
  if (v === 'skip') return <Ionicons name="ban" size={size * 0.95} color={color} />;
  if (v === 'reverse') return <Ionicons name="repeat" size={size} color={color} />;
  if (v === 'draw2') return txt('+2', 0.82);
  if (v === 'wild4') return txt('+4', 0.82);
  if (v === 'swap') return <Ionicons name="swap-horizontal" size={size} color={color} />;
  return <Ionicons name="color-wand" size={size * 0.9} color={color} />;
}

/** Four colour quarters in a diamond (wild cards / the colour wheel). */
export function RushWheel({ size, suits, chosen }: { size: number; suits: RushDeck['suits']; chosen?: number }) {
  const q = size / 2;
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: '45deg' }], borderRadius: size * 0.18, overflow: 'hidden', borderWidth: Math.max(1, size * 0.05), borderColor: '#FFFFFF' }}>
      {[0, 1].map((r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {[0, 1].map((c) => {
            const i = r * 2 + c;
            return <View key={c} style={{ width: q - size * 0.025, height: q - size * 0.025, backgroundColor: suits[i], opacity: chosen === undefined || chosen === i ? 1 : 0.35 }} />;
          })}
        </View>
      ))}
    </View>
  );
}

/**
 * One Colour Rush card, face up. Our own look: the card in its colour with a lightning band across,
 * a white rim, and the value on a tilted gem (diamond) in the middle; small values in two corners.
 * Wild cards are night-black with the four-colour diamond.
 */
export const RushCard = React.memo(function RushCard({ card, w, deck = 0, dim, chosenColor }: { card: number; w: number; deck?: number; dim?: boolean; chosenColor?: number }) {
  const d = rushDeck(deck);
  const h = Math.round(w * CARD_RATIO);
  const c = rushColor(card);
  const base = c >= 0 ? d.suits[c] : '#111827';
  const wild = c < 0;
  const r = w * 0.13;
  const gem = w * 0.56;
  const ink = wild ? '#FFFFFF' : base;
  // Ultra packs: the approved card face (owner, 2026-12-23: "same as what we saved"), the value written
  // where the approved card writes it, in its colours.
  // Ultra packs and the free Original deck: the approved crest card as a picture (owner, 2026-12-27), the value
  // written where the approved card writes it.
  const faces = d.ultra != null ? ULTRA_RUSH_FACES[d.ultra] : d.key === 'royal' ? FREE_RUSH_FACES : null;
  if (faces) {
    const F = faces[c >= 0 ? c : 4];
    const k = w / 76;
    const v = rushValue(card);
    const label = typeof v === 'number' ? String(v) : v === 'draw2' ? '+2' : v === 'wild4' ? '+4' : v === 'wild' ? 'W' : '';
    const icon = v === 'skip' ? 'ban' : v === 'reverse' ? 'repeat' : v === 'swap' ? 'swap-horizontal' : null;
    const slots = label.length > 1 ? F.two : F.one;
    return (
      <View style={[{ width: w, height: h }, dim && { opacity: 0.45 }]}>
        <Image source={F.img} resizeMode="stretch" resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: w / 2 - F.hx * k, top: h / 2 - F.hy * k, width: 2 * F.hx * k, height: 2 * F.hy * k }} />
        {slots.map((sl, i) => {
          const fs = sl.fs * k;
          const box = fs * 2.4;
          return (
            <View key={i} pointerEvents="none" style={{ position: 'absolute', left: w / 2 + sl.x * k - box / 2, top: h / 2 + sl.y * k - box / 2, width: box, height: box, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${sl.rot}deg` }] }}>
              {icon ? (
                <Ionicons name={icon} size={fs * 1.05} color={sl.fill} />
              ) : (
                <T
                  style={{ fontFamily: sl.serif ? 'serif' : fonts.bold, fontWeight: sl.w === '900' || sl.w === '800' ? '900' : '700', fontSize: fs, lineHeight: fs * 1.22, color: sl.fill, textAlign: 'center', includeFontPadding: false, ...(sl.stroke ? { textShadowColor: sl.stroke, textShadowRadius: Math.max(1, (sl.sw ?? 1) * k * 1.4) } : null) }}
                  maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
                >
                  {label}
                </T>
              )}
            </View>
          );
        })}
        {wild && chosenColor !== undefined ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: w / 2 - w * 0.09, top: h / 2 + h * 0.3, width: w * 0.18, height: w * 0.18, borderRadius: w, backgroundColor: d.suits[chosenColor], borderWidth: Math.max(1, w * 0.025), borderColor: '#FFFFFF' }} />
        ) : null}
      </View>
    );
  }
  return (
    <View style={[styles.card, { width: w, height: h, borderRadius: r, backgroundColor: d.rim, padding: Math.max(2, w * 0.05) }, dim && { opacity: 0.45 }]}>
      <LinearGradient colors={wild ? ['#374151', '#0B0F19'] : [lighten(base, 0.22), base, darkOf(base, 0.3)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: r * 0.75, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {/* Lightning band */}
        <View style={{ position: 'absolute', width: w * 1.6, height: h * 0.16, backgroundColor: 'rgba(255,255,255,0.16)', transform: [{ rotate: '-32deg' }] }} />
        <View style={{ position: 'absolute', width: w * 1.6, height: h * 0.035, top: h * 0.6, backgroundColor: 'rgba(255,255,255,0.22)', transform: [{ rotate: '-32deg' }] }} />
        {wild ? (
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <RushWheel size={gem * 0.9} suits={d.suits} chosen={chosenColor} />
            <View style={StyleSheet.absoluteFill as object}>
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Face card={card} size={w * 0.3} color="#FFFFFF" />
              </View>
            </View>
          </View>
        ) : (
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: gem, height: gem, borderRadius: gem * 0.2, backgroundColor: d.gem, transform: [{ rotate: '45deg' }], borderWidth: Math.max(1, w * 0.025), borderColor: 'rgba(0,0,0,0.12)' }} />
            <View style={StyleSheet.absoluteFill as object}>
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Face card={card} size={w * 0.4} color={ink} />
              </View>
            </View>
          </View>
        )}
        <View style={[styles.corner, { left: w * 0.06, top: w * 0.03 }]}>
          <Face card={card} size={w * 0.17} color="#FFFFFF" />
        </View>
        <View style={[styles.corner, { right: w * 0.06, bottom: w * 0.03, transform: [{ rotate: '180deg' }] }]}>
          <Face card={card} size={w * 0.17} color="#FFFFFF" />
        </View>
      </LinearGradient>
    </View>
  );
});

/** A card face down: the deck's back (gradient, ring, emblem, RUSH). */
export const RushBack = React.memo(function RushBack({ w, deck = 0 }: { w: number; deck?: number }) {
  const d = rushDeck(deck);
  const h = Math.round(w * CARD_RATIO);
  const r = w * 0.13;
  if (d.ultra != null || d.key === 'royal') return <Image resizeMethod="scale" fadeDuration={0} source={d.ultra != null ? ULTRA_ART[d.ultra].rushBack : FREE_RUSH_BACK} style={{ width: w, height: h }} resizeMode="stretch" />;
  return (
    <View style={[styles.card, { width: w, height: h, borderRadius: r, backgroundColor: d.edge, padding: Math.max(1.5, w * 0.04) }]}>
      <LinearGradient colors={[d.back[0], d.back[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: r * 0.8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <View style={{ position: 'absolute', width: w * 1.6, height: h * 0.2, backgroundColor: 'rgba(255,255,255,0.08)', transform: [{ rotate: '-32deg' }] }} />
        <View style={{ width: w * 0.62, height: w * 0.62, borderRadius: w, borderWidth: Math.max(1, w * 0.035), borderColor: d.edge, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' }}>
          <T style={{ fontSize: w * 0.3, lineHeight: w * 0.38 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {d.emblem}
          </T>
        </View>
        {w >= 40 ? (
          <T style={{ fontFamily: fonts.display, fontSize: w * 0.13, color: d.edge, letterSpacing: 1, marginTop: w * 0.04 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            RUSH
          </T>
        ) : null}
      </LinearGradient>
    </View>
  );
});

/** A deck preview (pickers, Store): the deck's own card back in the middle, a face fanned out on each side. */
export const RushDeckThumb = React.memo(function RushDeckThumb({ index, size = 78 }: { index: number; size?: number }) {
  const w = size * 0.4;
  const h = w * 1.47;
  const top = (size - h) / 2;
  const side = [
    { c: 16 + 7, left: size * 0.1, rot: -16, dy: size * 0.04 },
    { c: 48 + 12, left: size * 0.9 - w, rot: 16, dy: size * 0.04 },
  ];
  return (
    <View style={{ width: size, height: size }}>
      {side.map((p) => (
        <View key={p.c} style={{ position: 'absolute', left: p.left, top: top + p.dy, transform: [{ rotate: `${p.rot}deg` }] }}>
          <RushCard card={p.c} w={w * 0.92} deck={index} />
        </View>
      ))}
      <View style={{ position: 'absolute', left: (size - w * 1.08) / 2, top: top - size * 0.03 }}>
        <RushBack w={w * 1.08} deck={index} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  corner: { position: 'absolute' },
});
