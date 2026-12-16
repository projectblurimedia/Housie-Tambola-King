import React, { useEffect, useRef, useState } from 'react';
import { PixelRatio, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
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

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * Housie standings as a picture to share (owner, 2026-12-07: after a game / series ends the header's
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
  const element = rows ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: -6000, top: 0, opacity: 0 }}>
      <Svg ref={svg} width={(W * SCALE) / PX} height={(L.H * SCALE) / PX} viewBox={`0 0 ${W} ${L.H}`}>
        <Defs>
          <SvgGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#1E1B4B" />
            <Stop offset="0.55" stopColor="#111827" />
            <Stop offset="1" stopColor="#030712" />
          </SvgGradient>
          <SvgGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.5" stopColor="#F5B700" />
            <Stop offset="1" stopColor="#B45309" />
          </SvgGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={L.H} fill="url(#bg)" />
        <Rect x={5} y={5} width={W - 10} height={L.H - 10} rx={22} fill="none" stroke="url(#gold)" strokeWidth={2.5} />
        <Rect x={11} y={11} width={W - 22} height={L.H - 22} rx={18} fill="none" stroke="rgba(245,183,0,0.25)" strokeWidth={1} />
        <SvgText x={W / 2} y={L.head + 36} fill="#FDE68A" fontSize={11} fontWeight="700" letterSpacing={3} textAnchor="middle">
          HOUSIE TAMBOLA KING
        </SvgText>
        <SvgText x={W / 2} y={L.head + 74} fill="url(#gold)" fontSize={30} fontWeight="900" letterSpacing={2} textAnchor="middle">
          {t('standings.shareTitle').toUpperCase()}
        </SvgText>
        <SvgText x={W / 2} y={L.head + 102} fill="#FFFFFF" fontSize={17} fontWeight="700" textAnchor="middle">
          {clip(title, 30)}
        </SvgText>
        <SvgText x={W / 2} y={L.head + 124} fill="rgba(255,255,255,0.7)" fontSize={12} textAnchor="middle">
          {subtitle ?? t('standings.games', { count: games })}
        </SvgText>
        {rows.map((r, i) => {
          const y = L.rows + i * ROW;
          const ring = RANK[i];
          const net = Number(r.net);
          return (
            <React.Fragment key={r.userId}>
              <Rect x={18} y={y} width={W - 36} height={ROW - 8} rx={14} fill={i === 0 ? 'rgba(245,183,0,0.18)' : 'rgba(255,255,255,0.07)'} stroke={i === 0 ? '#F5B700' : 'rgba(255,255,255,0.14)'} strokeWidth={1} />
              <Circle cx={44} cy={y + (ROW - 8) / 2} r={15} fill={ring ? ring[1] : '#4338CA'} stroke={ring ? ring[0] : '#818CF8'} strokeWidth={2} />
              <SvgText x={44} y={y + (ROW - 8) / 2 + 5} fill={ring ? '#3B1D00' : '#FFFFFF'} fontSize={14} fontWeight="900" textAnchor="middle">
                {String(i + 1)}
              </SvgText>
              <SvgText x={70} y={y + 21} fill="#FFFFFF" fontSize={15} fontWeight="700">
                {clip(r.name, free ? 26 : 18)}
              </SvgText>
              <SvgText x={70} y={y + 38} fill="rgba(255,255,255,0.65)" fontSize={11}>
                {`${t('standings.shareWins', { count: r.wins })} · ${t('standings.games', { count: r.games })}`}
              </SvgText>
              {free ? null : (
                <SvgText x={W - 32} y={y + (ROW - 8) / 2 + 6} fill={net > 0 ? '#4ADE80' : net < 0 ? '#F87171' : '#CBD5E1'} fontSize={17} fontWeight="900" textAnchor="end">
                  {signedRupees(net)}
                </SvgText>
              )}
            </React.Fragment>
          );
        })}
        <SvgText x={W / 2} y={L.H - 28} fill="rgba(253,230,138,0.85)" fontSize={11} fontWeight="700" textAnchor="middle">
          {t('standings.shareFooter')}
        </SvgText>
      </Svg>
    </View>
  ) : null;

  return { share, element, busy: rows !== null };
}
