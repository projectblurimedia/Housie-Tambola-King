import React, { useEffect, useRef, useState } from 'react';
import { PixelRatio, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import Svg, { Circle, Defs, G, LinearGradient as SvgGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { standingsKey } from '@/hooks/useRoom';
import { roomService } from '@/services/roomService';
import { showToast } from '@/state/toastStore';
import { useStakeStore } from '@/state/stakeStore';
import { signedRupees } from '@/screens/room/parts/StandingsList';
import type { StandingRow } from '@/types/api';

const W = 360;
const ROW = 58;
const TOP = 150;
const BOTTOM = 54;
const MAX_ROWS = 15;
const SCALE = 3;
/** Phone-shaped picture (9 : 16, 1080 × 1920 px) — taller only when there are many players. */
const MIN_H = Math.round((W * 16) / 9);
/** toDataURL captures the view at its own pixel size: sized in dp so the PNG is exactly 1080 px wide. */
const PX = PixelRatio.get();

/** Picture height and where the header / rows start (extra room is shared above and below the rows). */
function layout(n: number) {
  const content = TOP + n * ROW + BOTTOM;
  const H = Math.max(content, MIN_H);
  const spare = H - content;
  return { H, head: Math.round(spare * 0.3), rows: TOP + Math.round(spare * 0.5) };
}
const RANK: [string, string][] = [
  ['#FFF1A8', '#D4A017'],
  ['#F1F5F9', '#94A3B8'],
  ['#FED7AA', '#C2410C'],
];

/** Picture sharing needs expo-sharing (added 2026-12-07) — only in app builds made after that. */
export const canSharePictures = () => !!requireOptionalNativeModule('ExpoSharing') && !!requireOptionalNativeModule('FileSystem');

/** Saves a PNG (base64) in the cache and opens the share sheet with it (WhatsApp etc.). */
export async function sharePng(b64: string, name: string, dialogTitle: string) {
  const { File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');
  const file = new File(Paths.cache, name);
  await file.write(b64, { encoding: 'base64' });
  await Sharing.shareAsync(file.uri, { mimeType: 'image/png', dialogTitle, UTI: 'public.png' });
}

/** Seeded random: the dust in the picture is the same every time. */
function rng(seed: number) {
  let v = seed;
  return () => {
    v = (v + 0x6d2b79f5) | 0;
    let q = Math.imul(v ^ (v >>> 15), 1 | v);
    q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
}

/** A small gold crown for the winner's row (centred on x, sitting on baseline y). */
const crownPath = (x: number, y: number, w: number) => {
  const h = w * 0.62;
  return `M${x - w / 2} ${y} L${x - w / 2} ${y - h * 0.55} L${x - w * 0.25} ${y - h * 0.25} L${x} ${y - h} L${x + w * 0.25} ${y - h * 0.25} L${x + w / 2} ${y - h * 0.55} L${x + w / 2} ${y} Z`;
};

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * Housie standings as a picture to share, drawn in the app theme (owner, 2026-12-19): the app's page
 * (theme gradient, horizon glow, dust), a header band in the theme header colours with a gold crown, and
 * every player on a card like the app's (bright left → dark right, gold edge; the winner wears a crown).
 * (2026-12-07: after a game / series ends the header's
 * share button sends the standings cards as an image — no table, no link). Drawn as SVG off screen,
 * turned into a PNG (Svg.toDataURL) and handed to the share sheet.
 */
export function useStandingsShare(roomId: string, title: string, subtitle?: string) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const free = useStakeStore((st) => st.mode) === 'free';
  const [rows, setRows] = useState<StandingRow[] | null>(null);
  const svg = useRef<React.ComponentRef<typeof Svg>>(null);

  const share = async () => {
    if (rows) return;
    if (!canSharePictures()) {
      showToast({ variant: 'info', title: t('standings.shareNeedsUpdate') });
      return;
    }
    try {
      const data = await qc.fetchQuery({ queryKey: standingsKey(roomId), queryFn: () => roomService.getStandings(roomId) });
      const list = (data ?? []).filter((r) => r.games > 0 || r.wins > 0);
      if (!list.length) {
        showToast({ variant: 'info', title: t('standings.empty') });
        return;
      }
      setRows(list.slice(0, MAX_ROWS));
    } catch {
      showToast({ variant: 'error', title: t('standings.shareFailed') });
    }
  };

  useEffect(() => {
    if (!rows) return;
    // Give the off-screen drawing a moment to lay out before taking the picture.
    const id = setTimeout(() => {
      const node = svg.current as unknown as { toDataURL?: (cb: (b64: string) => void, o?: object) => void } | null;
      if (!node?.toDataURL) {
        setRows(null);
        return;
      }
      node.toDataURL(
        (b64) => {
          sharePng(b64, `standings-${Date.now()}.png`, t('standings.shareTitle'))
            .catch(() => showToast({ variant: 'error', title: t('standings.shareFailed') }))
            .finally(() => setRows(null));
        },
      );
    }, 150);
    return () => clearTimeout(id);
  }, [rows, t]);

  const games = rows ? Math.max(...rows.map((r) => r.games)) : 0;
  const L = layout(rows?.length ?? 0);
  const th = currentAppTheme();
  // Fine dust like the app's page (brighter towards the glow at the bottom).
  const dust = React.useMemo(() => {
    const r = rng(41);
    return Array.from({ length: Math.round((200 * L.H) / 600) }, () => {
      const y = r() * L.H;
      return { x: r() * W, y, r: 0.35 + r() * 0.8, o: 0.1 + 0.36 * r() * (0.35 + (0.65 * y) / L.H) };
    });
  }, [L.H]);
  const element = rows ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: -6000, top: 0, opacity: 0 }}>
      <Svg ref={svg} width={(W * SCALE) / PX} height={(L.H * SCALE) / PX} viewBox={`0 0 ${W} ${L.H}`}>
        <Defs>
          <SvgGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={mixHex(th.hero[1], '#000000', 0.35)} />
            <Stop offset="0.55" stopColor={mixHex(th.hero[0], '#000000', 0.25)} />
            <Stop offset="1" stopColor={mixHex(mixHex(th.hero[2], '#000000', 0.45), mixHex(th.hero[0], '#000000', 0.25), 0.6)} />
          </SvgGradient>
          <RadialGradient id="horizon" cx={W / 2} cy={L.H + L.H * 0.17} r={L.H * 0.72} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={th.primaryLight} stopOpacity={0.4} />
            <Stop offset="1" stopColor={th.primaryLight} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="vig" cx="0.5" cy="0.45" r="0.75">
            <Stop offset="0.55" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.45} />
          </RadialGradient>
          <SvgGradient id="head" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={th.hero[0]} />
            <Stop offset="0.5" stopColor={th.hero[1]} />
            <Stop offset="1" stopColor={th.hero[2]} />
          </SvgGradient>
          <SvgGradient id="card" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={mixHex(mixHex(th.hero[2], th.primaryLight, 0.22), '#000000', 0.08)} />
            <Stop offset="0.5" stopColor={th.hero[1]} />
            <Stop offset="1" stopColor={mixHex(th.hero[0], '#000000', 0.15)} />
          </SvgGradient>
          <SvgGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FDE68A" stopOpacity={0.18} />
            <Stop offset="0.6" stopColor="#FDE68A" stopOpacity={0} />
          </SvgGradient>
          <SvgGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.33" stopColor="#B87400" />
            <Stop offset="0.66" stopColor="#FFE27A" />
            <Stop offset="1" stopColor="#8A5A00" />
          </SvgGradient>
          <SvgGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF6C8" />
            <Stop offset="0.55" stopColor="#F5B700" />
            <Stop offset="1" stopColor="#C98200" />
          </SvgGradient>
        </Defs>
        {/* The app's page: theme gradient, horizon glow, fine dust, vignette. */}
        <Rect x={0} y={0} width={W} height={L.H} fill="url(#bg)" />
        <Rect x={0} y={0} width={W} height={L.H} fill="url(#horizon)" />
        <G>
          {dust.map((d, k) => (
            <Circle key={k} cx={d.x} cy={d.y} r={d.r} fill="#FFFFFF" opacity={d.o} />
          ))}
        </G>
        <Rect x={0} y={0} width={W} height={L.H} fill="url(#vig)" />
        <Rect x={5} y={5} width={W - 10} height={L.H - 10} rx={22} fill="none" stroke="url(#gold)" strokeWidth={2.5} />
        {/* Header band in the theme's header colours with the gold line under it. */}
        <Rect x={18} y={L.head + 14} width={W - 36} height={124} rx={20} fill="url(#head)" />
        <Rect x={18} y={L.head + 14} width={W - 36} height={124} rx={20} fill="url(#sheen)" />
        <Rect x={18.75} y={L.head + 14.75} width={W - 37.5} height={122.5} rx={19.25} fill="none" stroke="url(#gold)" strokeWidth={1.5} />
        <Path d={crownPath(W / 2, L.head + 40, 26)} fill="url(#goldText)" stroke="#8A5A00" strokeWidth={0.8} />
        <SvgText x={W / 2} y={L.head + 56} fill="#FDE68A" fontSize={10} fontWeight="700" letterSpacing={3} textAnchor="middle">
          HOUSIE TAMBOLA KING
        </SvgText>
        <SvgText x={W / 2} y={L.head + 88} fill="url(#goldText)" fontSize={28} fontWeight="900" letterSpacing={2} textAnchor="middle">
          {t('standings.shareTitle').toUpperCase()}
        </SvgText>
        <SvgText x={W / 2} y={L.head + 111} fill="#FFFFFF" fontSize={16} fontWeight="700" textAnchor="middle">
          {clip(title, 30)}
        </SvgText>
        <SvgText x={W / 2} y={L.head + 129} fill="rgba(255,255,255,0.75)" fontSize={11.5} textAnchor="middle">
          {subtitle ?? t('standings.games', { count: games })}
        </SvgText>
        {rows.map((r, i) => {
          const y = L.rows + i * ROW;
          const ring = RANK[i];
          const net = Number(r.net);
          const h = ROW - 8;
          return (
            <React.Fragment key={r.userId}>
              {/* Each row = the app's card: bright left → dark right, gold glow on top, gold edge. */}
              <Rect x={18} y={y} width={W - 36} height={h} rx={14} fill="url(#card)" />
              <Rect x={18} y={y} width={W - 36} height={h} rx={14} fill="url(#sheen)" />
              <Rect x={18.75} y={y + 0.75} width={W - 37.5} height={h - 1.5} rx={13.25} fill="none" stroke="url(#gold)" strokeWidth={i === 0 ? 2 : 1.2} opacity={i === 0 ? 1 : 0.8} />
              <Circle cx={44} cy={y + h / 2} r={15} fill={ring ? ring[1] : th.primary} stroke={ring ? ring[0] : th.primaryLight} strokeWidth={2} />
              {i === 0 ? <Path d={crownPath(44, y + h / 2 - 15, 16)} fill="url(#goldText)" stroke="#8A5A00" strokeWidth={0.6} /> : null}
              <SvgText x={44} y={y + h / 2 + 5} fill={ring ? '#3B1D00' : '#FFFFFF'} fontSize={14} fontWeight="900" textAnchor="middle">
                {String(i + 1)}
              </SvgText>
              <SvgText x={70} y={y + 21} fill="#FFFFFF" fontSize={15} fontWeight="700">
                {clip(r.name, free ? 26 : 18)}
              </SvgText>
              <SvgText x={70} y={y + 38} fill="rgba(255,255,255,0.78)" fontSize={11}>
                {`${t('standings.shareWins', { count: r.wins })} · ${t('standings.games', { count: r.games })}`}
              </SvgText>
              {free ? null : (
                <SvgText x={W - 32} y={y + h / 2 + 6} fill={net > 0 ? '#4ADE80' : net < 0 ? '#FCA5A5' : '#E2E8F0'} fontSize={17} fontWeight="900" textAnchor="end">
                  {signedRupees(net)}
                </SvgText>
              )}
            </React.Fragment>
          );
        })}
        <SvgText x={W / 2} y={L.H - 28} fill="url(#goldText)" fontSize={11.5} fontWeight="700" textAnchor="middle">
          {t('standings.shareFooter')}
        </SvgText>
      </Svg>
    </View>
  ) : null;

  return { share, element, busy: rows !== null };
}
