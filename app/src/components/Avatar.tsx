import React from 'react';
import { Image, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { parse, SvgAst } from 'react-native-svg';

/** Ring drawings parsed once for the whole app (a list of 20 photos used to parse 20 times per render). */
const ringAst = new Map<string, ReturnType<typeof parse>>();
const astOf = (xml: string) => {
  let a = ringAst.get(xml);
  if (!a) {
    a = parse(xml);
    ringAst.set(xml, a);
  }
  return a;
};
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { fonts } from '@/theme/typography';
import { APP_THEMES, heroGradient, mixHex } from '@/theme/colors';
import { useSettingsStore } from '@/state/settingsStore';
import { frameXml, splitAvatarKey } from '@/theme/premiumFrames';
import { THEME_PACKS, packFrameCode } from '@/theme/themePacks';
import { ULTRA_ART } from '@/theme/ultraAssets';

/** Ultra pack rings are pictures. Since 2026-12-27 all 15 share one design (the richer Hearts ring: diamonds on the
 *  outer band, set gems, crest with a diamond halo and wings, pendant with a pearl drop; docs/premium/packs/rings-v2):
 *  300 × 340 units, photo hole at (150, 170) r 87. */
type RingPic = { src: number; W: number; H: number; cx: number; cy: number; hole: number; reach: number };
const ULTRA_RING = new Map<string, RingPic>();
THEME_PACKS.forEach((p, i) => {
  if (p.ultra == null) return;
  // reach = how far the drawn ring goes from its centre (units): the ring is sized to stay inside the box.
  const geo = { W: 300, H: 340, cx: 150, cy: 170, hole: 87, reach: 152 };
  ULTRA_RING.set(packFrameCode(i), { src: ULTRA_ART[p.ultra].ring, ...geo });
});

/** 50 built-in avatars (no uploads → no moderation needed). Keys a1…a50 match the server check; a1–a12 never change. */
export const AVATARS: Record<string, { emoji: string; bg: string }> = {
  a1: { emoji: '🦁', bg: '#FDE68A' },
  a2: { emoji: '🐯', bg: '#FDBA74' },
  a3: { emoji: '🐼', bg: '#E5E7EB' },
  a4: { emoji: '🦊', bg: '#FCA5A5' },
  a5: { emoji: '🐸', bg: '#BBF7D0' },
  a6: { emoji: '🐵', bg: '#D6D3D1' },
  a7: { emoji: '🦄', bg: '#F5D0FE' },
  a8: { emoji: '🐙', bg: '#FBCFE8' },
  a9: { emoji: '🐧', bg: '#BAE6FD' },
  a10: { emoji: '🐨', bg: '#CBD5E1' },
  a11: { emoji: '🐰', bg: '#FECDD3' },
  a12: { emoji: '🐘', bg: '#C7D2FE' },
  a13: { emoji: '🐶', bg: '#FEF3C7' },
  a14: { emoji: '🐱', bg: '#FFE4E6' },
  a15: { emoji: '🐻', bg: '#E7D5C0' },
  a16: { emoji: '🐮', bg: '#F1F5F9' },
  a17: { emoji: '🐷', bg: '#FBCFE8' },
  a18: { emoji: '🐔', bg: '#FEF9C3' },
  a19: { emoji: '🦉', bg: '#DDD6FE' },
  a20: { emoji: '🦋', bg: '#BFDBFE' },
  a21: { emoji: '🐢', bg: '#D9F99D' },
  a22: { emoji: '🐬', bg: '#A5F3FC' },
  a23: { emoji: '🦈', bg: '#CBD5E1' },
  a24: { emoji: '🐳', bg: '#BAE6FD' },
  a25: { emoji: '🦓', bg: '#E5E7EB' },
  a26: { emoji: '🦒', bg: '#FDE68A' },
  a27: { emoji: '🦘', bg: '#FED7AA' },
  a28: { emoji: '🦩', bg: '#FBCFE8' },
  a29: { emoji: '🦜', bg: '#BBF7D0' },
  a30: { emoji: '🦚', bg: '#99F6E4' },
  a31: { emoji: '🐝', bg: '#FEF08A' },
  a32: { emoji: '🐞', bg: '#FECACA' },
  a33: { emoji: '🦖', bg: '#BBF7D0' },
  a34: { emoji: '🐲', bg: '#A7F3D0' },
  a35: { emoji: '🦅', bg: '#E7E5E4' },
  a36: { emoji: '🐿️', bg: '#FED7AA' },
  a37: { emoji: '🦔', bg: '#E7D5C0' },
  a38: { emoji: '🦦', bg: '#D6D3D1' },
  a39: { emoji: '🐹', bg: '#FFEDD5' },
  a40: { emoji: '🐭', bg: '#F3F4F6' },
  a41: { emoji: '👑', bg: '#FDE68A' },
  a42: { emoji: '🎩', bg: '#E5E7EB' },
  a43: { emoji: '🌟', bg: '#FEF9C3' },
  a44: { emoji: '🍀', bg: '#BBF7D0' },
  a45: { emoji: '🎯', bg: '#FECACA' },
  a46: { emoji: '🎲', bg: '#E0E7FF' },
  a47: { emoji: '🎉', bg: '#FBCFE8' },
  a48: { emoji: '🚀', bg: '#BFDBFE' },
  a49: { emoji: '⚡', bg: '#FEF08A' },
  a50: { emoji: '🔥', bg: '#FED7AA' },
};

export const AVATAR_KEYS = Object.keys(AVATARS);

/** Glossy look per avatar (owner, 2026-12-24): a light top and a deeper, richer bottom from its colour. */
function hsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
const css = (h: number, s: number, l: number) => `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
const LOOK = new Map<string, [string, string, string]>();
for (const [k, v] of Object.entries(AVATARS)) {
  const [h, s, l] = hsl(v.bg);
  // greys become polished silver; colours get a jewel-deep bottom
  const deep = s < 0.12 ? css(h, 0.12, 0.52) : css(h, Math.min(0.92, s + 0.28), Math.max(0.36, l - 0.3));
  LOOK.set(k, [css(h, Math.min(1, s), Math.min(0.96, l + 0.08)), v.bg, deep]);
}

/**
 * Thinner rings (owner, 2026-12-11): the photo is drawn ON TOP of the ring with a radius of 36 ring
 * units (the ring's photo hole is 31.5), so it covers the inner part of the band — the band looks
 * about a third thinner and the photo bigger, in the same box (outer edge ≈ 44.2 units).
 */
/** Letter avatars (owner, 2026-12-27): the key's photo part is 'L' + the first letter of the name (the server
 *  keeps it in step with the name). Each letter gets its own rich jewel colour so the white letter reads. */
export function letterOfAvatar(avatar: string): string | null {
  if (avatar === 'a0') return '?';
  return /^L./u.test(avatar) ? avatar.slice(1) : null;
}
/** The letter disc in the app theme: the header gradient, lit a little so the white letter reads. */
const THEME_LOOK = new Map<string, [string, string, string]>();
function letterLookOf(h: readonly string[]): [string, string, string] {
  return [mixHex(h[2], '#FFFFFF', 0.22), mixHex(h[2], h[1], 0.45), h[1]];
}
function themeLetterLook(theme: string, own?: string | null): [string, string, string] {
  // The owner's own theme when the key carries it; else this phone's theme.
  const ownHero = own ? (APP_THEMES as Record<string, { hero: readonly string[] } | undefined>)[own]?.hero : undefined;
  const h = ownHero ?? heroGradient;
  const k = (ownHero ? 'own:' + own : theme) + '|' + h.join(',');
  let v = THEME_LOOK.get(k);
  if (!v) {
    v = letterLookOf(h);
    THEME_LOOK.set(k, v);
  }
  return v;
}

const WHITE_LOOK: [string, string, string] = ['#FFFFFF', '#F3F4F8', '#D9DDE6'];
const WHITE_THEME = 'pk_udiamond';
function isWhiteDiamond(hero: readonly string[] | undefined, theme: string | null | undefined): boolean {
  if (hero) {
    const h = (APP_THEMES as Record<string, { hero: readonly string[] } | undefined>)[WHITE_THEME]?.hero;
    return !!h && h[0] === hero[0] && h[2] === hero[2];
  }
  return theme === WHITE_THEME;
}

const PHOTO_R = 36;
const FRAMED_PHOTO = PHOTO_R / 44.2;

/**
 * A player's photo. The key may carry a premium profile ring ("a5|F01"): it is drawn around the
 * photo in the same box (ornaments such as crowns and wings reach a little outside it); avatars
 * under 34 px get the ring alone.
 */

export const Avatar = React.memo(function Avatar({ avatarKey, size = 40, ring, hero }: { avatarKey: string; size?: number; ring?: string; /** a theme's header colours for the letter disc (Store previews of another theme) */ hero?: readonly string[] }) {
  const { avatar, frame, theme: ownTheme } = splitAvatarKey(avatarKey);
  const letter = letterOfAvatar(avatar);
  const a = AVATARS[avatar] ?? AVATARS.a1;
  const ultraRing = frame ? ULTRA_RING.get(frame) : undefined;
  const xml = ultraRing ? null : frame ? frameXml(frame, size < 34) : null;
  const framed = !!xml || !!ultraRing;
  const photo = framed ? size * FRAMED_PHOTO : size;
  // a letter avatar takes the app theme's header colours (owner, 2026-12-29), everywhere it shows
  const appTheme = useSettingsStore((x) => x.appTheme);
  // White Diamond (owner, 2026-12-30): a white disc with a black letter
  const white = !!letter && isWhiteDiamond(hero, ownTheme ?? appTheme);
  const look = letter ? (white ? WHITE_LOOK : hero ? letterLookOf(hero) : themeLetterLook(appTheme, ownTheme)) : LOOK.get(avatar) ?? LOOK.get('a1')!;
  // Unframed: a jewel ball inside a thin ring of its own colour (light → deep) with a white gap.
  const rimW = framed || ring ? 0 : Math.max(1.5, photo * 0.06);
  const ringW = ring && !framed ? 3 : 0;
  const ball = photo - rimW * 2 - ringW * 2;
  const face = (
    <LinearGradient
      colors={look}
      locations={[0, 0.5, 1]}
      start={{ x: 0.15, y: 0 }}
      end={{ x: 0.85, y: 1 }}
      style={{
        width: ball,
        height: ball,
        borderRadius: ball / 2,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderWidth: framed || ringW ? 0 : Math.max(1, ball * 0.03),
        borderColor: 'rgba(255,255,255,0.85)',
      }}
    >
      {/* light bouncing up from the bottom, then the crisp shine on top of the glass */}
      <View pointerEvents="none" style={{ position: 'absolute', bottom: -ball * 0.18, left: ball * 0.12, width: ball * 0.76, height: ball * 0.42, borderRadius: ball * 0.38, backgroundColor: 'rgba(255,255,255,0.2)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: ball * 0.04, left: ball * 0.2, width: ball * 0.6, height: ball * 0.26, borderRadius: ball * 0.3, backgroundColor: 'rgba(255,255,255,0.26)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: ball * 0.13, left: ball * 0.24, width: ball * 0.12, height: ball * 0.08, borderRadius: ball * 0.06, backgroundColor: 'rgba(255,255,255,0.85)' }} />
      {letter ? (
        <Text
          maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
          allowFontScaling={false}
          style={{ fontSize: ball * 0.5, lineHeight: ball * 0.62, fontFamily: fonts.bold, color: white ? '#0B0B10' : '#FFFFFF', includeFontPadding: false, textAlign: 'center', textShadowColor: white ? 'transparent' : 'rgba(0,0,0,0.35)', textShadowOffset: { width: 0, height: ball * 0.03 }, textShadowRadius: ball * 0.05 }}
        >
          {letter}
        </Text>
      ) : (
        <Text
          maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
          style={{ fontSize: ball * 0.56, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: ball * 0.035 }, textShadowRadius: ball * 0.06 }}
        >
          {a.emoji}
        </Text>
      )}
    </LinearGradient>
  );
  const disc = rimW ? (
    <LinearGradient colors={[look[0], look[2], look[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: photo, height: photo, borderRadius: photo / 2, alignItems: 'center', justifyContent: 'center' }}>
      {face}
    </LinearGradient>
  ) : ringW ? (
    <View style={{ width: photo, height: photo, borderRadius: photo / 2, borderWidth: ringW, borderColor: ring, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{face}</View>
  ) : (
    face
  );
  if (!framed) return disc;
  const k = photo / 2 / PHOTO_R;
  if (ultraRing) {
    // The ring stays inside the box (it was cut by cards / lists); the photo is drawn a little larger than
    // the ring's hole and covers the inner part of the band, so it reads as big as an ordinary framed photo.
    // The ring may reach a little past the box (like the crowns / wings of the other rings), so the
    // photo stays as big as an ordinary framed photo (owner, 2026-12-23: it looked smaller than normal).
    const q = Math.min(photo / 2 / ultraRing.hole, (size * 0.72) / ultraRing.reach);
    // exactly in the hole (a hair over its edge), so every band of the approved ring shows (owner,
    // 2026-12-24: a photo 1.2× the hole hid the inner rim and the ring looked like a different one)
    // 1.1 × the hole: the photo as big as the others' (owner, 2026-12-24), the rim still shows
    const ph = ultraRing.hole * q * 2 * 1.1;
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Image pointerEvents="none" resizeMethod="scale" fadeDuration={0} source={ultraRing.src} style={{ position: 'absolute', left: size / 2 - ultraRing.cx * q, top: size / 2 - ultraRing.cy * q, width: ultraRing.W * q, height: ultraRing.H * q }} />
        {/* the photo on top, inside the ring's hole */}
        <View style={{ transform: [{ scale: ph / photo }] }}>{disc}</View>
      </View>
    );
  }
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: size / 2 - 70 * k, top: size / 2 - 76 * k, width: 140 * k, height: 140 * k }}>
        <SvgAst ast={astOf(xml!)} override={{ width: 140 * k, height: 140 * k }} />
      </View>
      {/* the photo on top hides the inner part of the band */}
      {disc}
    </View>
  );
});
