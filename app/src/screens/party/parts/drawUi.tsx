import React from 'react';
import { Image, View } from 'react-native';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { heroGradient } from '@/theme/colors';
import Svg, { Defs, LinearGradient as SvgLinear, Path, Stop } from 'react-native-svg';

/**
 * Draw & Guess around the board, per pack, from the approved designs (docs/premium/packs/pk0X/09):
 * metal rim, the word pill, letters, timer arc, the colour gems' shape and the tool coins.
 */
export type GemShape = 'heart' | 'lipstick' | 'round' | 'hex' | 'star' | 'diamond' | 'eclipse' | 'pic';
export interface DrawUi {
  /** Rim gradient (4 stops, lit top-left) for the badge, pill, timer, frame and tray. */
  rim: [string, string, string, string];
  /** Word pill / badge / timer inside. */
  pill: [string, string];
  letter: string;
  arc: string;
  /** Tray inside. */
  tray: [string, string];
  gem: GemShape;
  /** gem 'pic': the pack's own symbol (ultra pack u) as the colour's shape. */
  gemPic?: number;
  coin: [string, string, string];
  ink: string;
  ring: string;
  /** The guess window's page. */
  page: [string, string, string];
  sideSym?: boolean;
}

const GOLD: DrawUi['rim'] = ['#FFF1B8', '#D4A24C', '#8A5A1C', '#E2B65A'];
const SILVER: DrawUi['rim'] = ['#FFFFFF', '#C8D3E0', '#6B7A8F', '#DCE4EE'];

/** Ordinary papers: the bars, tray and page take the live app theme (no fixed purple). */
export const DRAW_UI_DEFAULT: DrawUi = {
  rim: GOLD,
  get pill() { return [heroGradient[1], heroGradient[0]] as [string, string]; },
  letter: '#FDE68A',
  arc: '#F5B700',
  get tray() { return [heroGradient[1], heroGradient[0]] as [string, string]; },
  gem: 'round',
  coin: ['#FFF4C2', '#E2B65A', '#8A6A1C'],
  ink: '#3B2106',
  ring: '#F5B700',
  get page() { return [heroGradient[2], heroGradient[1], heroGradient[0]] as [string, string, string]; },
} as DrawUi;

/** Index = ultra pack u (0 Hearts, 1 Kisses, 2 Royal Gold, 3 Frozen, 4 Galaxy, 5 Black Diamond, 6 Steel, 7 Black Rose). */
export const DRAW_UI: DrawUi[] = [
  { rim: GOLD, pill: ['#2A0A14', '#14040A'], letter: '#E9C46A', arc: '#E11D48', tray: ['#2A0A14', '#12040A'], gem: 'heart', coin: ['#FFF1B8', '#D4A24C', '#8A5A1C'], ink: '#3B2106', ring: '#E11D48', page: ['#3A0A1C', '#22060F', '#12030A'], sideSym: true },
  { rim: ['#FFE4EC', '#E8A0B4', '#9D4A66', '#F5C2D2'], pill: ['#8A1E4A', '#5A0F2E'], letter: '#FDE2EA', arc: '#E11D48', tray: ['#5A0F2E', '#3A0820'], gem: 'lipstick', coin: ['#FFE4EC', '#F5A9C0', '#C2607E'], ink: '#7A1238', ring: '#E11D48', page: ['#5A0F2E', '#3A0820', '#22040F'] },
  { rim: GOLD, pill: ['#16110A', '#080604'], letter: '#E9C46A', arc: '#DC2626', tray: ['#16110A', '#080604'], gem: 'round', coin: ['#FFF1B8', '#D4A24C', '#8A5A1C'], ink: '#3B2106', ring: '#DC2626', page: ['#1E170C', '#100C06', '#060402'] },
  { rim: SILVER, pill: ['#EAF5FF', '#B9D7F0'], letter: '#0B2545', arc: '#38BDF8', tray: ['#163A63', '#0B2545'], gem: 'hex', coin: ['#FFFFFF', '#D6E6F5', '#8EA9C6'], ink: '#1D4E89', ring: '#2563EB', page: ['#1E4A7A', '#123359', '#0A1F3A'] },
  { rim: ['#FBCFE8', '#EC4899', '#7C3AED', '#C084FC'], pill: ['#1A0F3A', '#0D0722'], letter: '#F5F3FF', arc: '#22D3EE', tray: ['#1A0F3A', '#0D0722'], gem: 'eclipse', coin: ['#E9D5FF', '#A855F7', '#4C1D95'], ink: '#FFFFFF', ring: '#22D3EE', page: ['#2A1260', '#160A3A', '#0A0420'] },
  { rim: SILVER, pill: ['#F8F8F8', '#FBFBFC'], letter: '#000000', arc: '#191C21', tray: ['#F8F8F8', '#FBFBFC'], gem: 'diamond', coin: ['#000000', '#3F4652', '#DFDFDF'], ink: '#EAEEF6', ring: '#000000', page: ['#F5F5F5', '#F5F5F7', '#FBFBFC'] },
  { rim: ['#DFDBD9', '#DEA381', '#854622', '#E7CAB9'], pill: ['#472917', '#2A1A10'], letter: '#F59E0B', arc: '#F59E0B', tray: ['#472917', '#2A1A10'], gem: 'hex', coin: ['#DFDBD9', '#E2B499', '#A35528'], ink: '#351F12', ring: '#F59E0B', page: ['#4B2A17', '#311E12', '#1B110B'] },
  { rim: ['#FFF1A8', '#D4A017', '#7A5200', '#EAC960'], pill: ['#0E6746', '#03100B'], letter: '#FFF1A8', arc: '#D5F4FF', tray: ['#0E6746', '#03100B'], gem: 'pic', gemPic: 7, coin: ['#FFF1A8', '#D4A017', '#7A5200'], ink: '#03100B', ring: '#D5F4FF', page: ['#1A8960', '#0E6746', '#03100B'] },
  { rim: ['#FFE4E6', '#F9A8D4', '#9D174D', '#FCC6DD'], pill: ['#1E1B4B', '#070B18'], letter: '#FFE4E6', arc: '#F9A8D4', tray: ['#1E1B4B', '#070B18'], gem: 'pic', gemPic: 8, coin: ['#FFE4E6', '#F9A8D4', '#9D174D'], ink: '#070B18', ring: '#F9A8D4', page: ['#3B0764', '#1E1B4B', '#070B18'] },
  { rim: ['#FFF8F0', '#F3C29E', '#B06A4E', '#F9DDC7'], pill: ['#4A1832', '#12060E'], letter: '#FFF8F0', arc: '#FFD7C2', tray: ['#4A1832', '#12060E'], gem: 'pic', gemPic: 9, coin: ['#FFF8F0', '#F3C29E', '#B06A4E'], ink: '#12060E', ring: '#FFD7C2', page: ['#9C4A5E', '#4A1832', '#12060E'] },
  { rim: ['#FFFFFF', '#B8BEC6', '#34383E', '#DCDFE3'], pill: ['#050505', '#000000'], letter: '#FFFFFF', arc: '#F1F5F9', tray: ['#050505', '#000000'], gem: 'pic', gemPic: 10, coin: ['#FFFFFF', '#B8BEC6', '#34383E'], ink: '#000000', ring: '#F1F5F9', page: ['#121212', '#050505', '#000000'] },
  { rim: ['#FFE0B0', '#E0502A', '#6A0A0A', '#F0986D'], pill: ['#1C0406', '#0A0102'], letter: '#FFE0B0', arc: '#FF5A3A', tray: ['#1C0406', '#0A0102'], gem: 'pic', gemPic: 11, coin: ['#FFE0B0', '#E0502A', '#6A0A0A'], ink: '#0A0102', ring: '#FF5A3A', page: ['#3A0608', '#1C0406', '#0A0102'] },
  { rim: ['#E0F2FE', '#38BDF8', '#1E40AF', '#8CD8FB'], pill: ['#082F49', '#01040F'], letter: '#E0F2FE', arc: '#7DF9FF', tray: ['#082F49', '#01040F'], gem: 'pic', gemPic: 12, coin: ['#E0F2FE', '#38BDF8', '#1E40AF'], ink: '#01040F', ring: '#7DF9FF', page: ['#1E3A8A', '#082F49', '#01040F'] },
  { rim: ['#A5F3FC', '#22D3EE', '#C026D3', '#64E3F5'], pill: ['#0B1120', '#02040A'], letter: '#A5F3FC', arc: '#E879F9', tray: ['#0B1120', '#02040A'], gem: 'pic', gemPic: 13, coin: ['#A5F3FC', '#22D3EE', '#C026D3'], ink: '#02040A', ring: '#E879F9', page: ['#1E1B4B', '#0B1120', '#02040A'] },
  { rim: ['#E0F2FE', '#60A5FA', '#1E3A8A', '#A0CCFC'], pill: ['#111827', '#060912'], letter: '#E0F2FE', arc: '#7DD3FC', tray: ['#111827', '#060912'], gem: 'pic', gemPic: 14, coin: ['#E0F2FE', '#60A5FA', '#1E3A8A'], ink: '#060912', ring: '#7DD3FC', page: ['#1E293B', '#111827', '#060912'] },
];

export const drawUiOf = (u: number | null | undefined): DrawUi => (u != null ? (DRAW_UI[u] ?? DRAW_UI_DEFAULT) : DRAW_UI_DEFAULT);

const SHAPES: Record<GemShape, string> = {
  heart: 'M12 21 C5 16 2 12.5 2 8.5 A4.8 4.8 0 0 1 12 6 A4.8 4.8 0 0 1 22 8.5 C22 12.5 19 16 12 21Z',
  round: 'M12 3 A9 9 0 1 1 11.99 3Z',
  hex: 'M12 2.5 L20.2 7.25 L20.2 16.75 L12 21.5 L3.8 16.75 L3.8 7.25Z',
  star: 'M12 2.5 L14.6 8.8 L21.4 9.3 L16.2 13.7 L17.8 20.4 L12 16.8 L6.2 20.4 L7.8 13.7 L2.6 9.3 L9.4 8.8Z',
  diamond: 'M7 4 L17 4 L21.5 9 L12 21 L2.5 9Z',
  eclipse: 'M12 2.5 A9.5 9.5 0 1 1 11.99 2.5Z M13.2 6.5 A5.6 5.6 0 1 0 13.21 6.5Z',
  pic: '',
  lipstick: 'M9 11 L9 6 Q9 2.5 13 2 L15 2 L15 11Z M7.5 11.5 L16.5 11.5 L16.5 15 L7.5 15Z M8 15.5 L16 15.5 L16 22 L8 22Z',
};

/** A colour as a glossy gem in the pack's shape. */
export function Gem({ shape, color, size, id, pic }: { shape: GemShape; color: string; size: number; id: string; pic?: number }) {
  if (shape === 'pic' && pic != null) {
    // The pack's symbol filled with the colour, a white gloss on its top half and a soft dark edge.
    const src = ULTRA_ART[pic]?.strike;
    return (
      <View style={{ width: size, height: size }}>
        <Image source={src} tintColor="rgba(0,0,0,0.45)" resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', left: 0.6, top: 1.2, width: size, height: size }} />
        <Image source={src} tintColor={color} resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: size, height: size }} />
        <View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size * 0.46, overflow: 'hidden', opacity: 0.38 }}>
          <Image source={src} tintColor="#FFFFFF" resizeMode="contain" resizeMethod="scale" style={{ width: size, height: size }} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          <SvgLinear id={`${id}g`} x1="0" y1="0" x2="0.8" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
            <Stop offset="0.35" stopColor={color} />
            <Stop offset="1" stopColor={color} />
          </SvgLinear>
        </Defs>
        <Path d={SHAPES[shape]} fill={color} fillRule="evenodd" />
        <Path d={SHAPES[shape]} fillRule="evenodd" fill={`url(#${id}g)`} stroke="rgba(0,0,0,0.35)" strokeWidth={0.8} />
        <Path d="M7 7.5 Q8.5 5.5 11 5.8" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}
