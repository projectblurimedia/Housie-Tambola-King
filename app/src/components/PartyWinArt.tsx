import React from 'react';
import { View } from 'react-native';
import { CardBack, SpyCard, spyAspect } from '@/components/PremiumCards';
import { BoardShot, BoardShotPart } from '@/data/boardShots';
import { CARD_RATIO, RushCard } from '@/screens/party/parts/RushCards';
import { LudoLookThumb } from '@/screens/party/parts/LudoArt';
import { PACK_BIZ_FROM, PACK_DRAW_FROM, PACK_LUDO_FROM, PACK_RUSH_FROM, THEME_PACKS } from '@/theme/themePacks';

/** A pack index from a theme key ("pk_<id>"), or null for an ordinary theme. */
export function packIndexOfTheme(theme?: string | null): number | null {
  if (!theme || !theme.startsWith('pk_')) return null;
  const i = THEME_PACKS.findIndex((p) => `pk_${p.id}` === theme);
  return i >= 0 ? i : null;
}

/** A pack index from an ultra card number. */
export function packIndexOfUltra(u: number): number | null {
  const i = THEME_PACKS.findIndex((p) => p.ultra === u);
  return i >= 0 ? i : null;
}

/**
 * The party game itself on the winner card (owner, 2026-12-28), in place of the Housie ticket: the
 * winner's own theme's cards / board for that game (the free look for an ordinary theme), fitted in w × h.
 */
export const PartyWinArt = React.memo(function PartyWinArt({ kind, pack, w, h }: { kind: string; pack: number | null; w: number; h: number }) {
  const key = pack != null ? `pk_${THEME_PACKS[pack].id}` : 'none';
  const fan = (n: number, cardW: number, cardH: number, draw: (i: number) => React.ReactNode) => {
    const step = cardW * 0.62;
    const total = cardW + step * (n - 1);
    return (
      <View style={{ width: total, height: cardH + 10 }}>
        {Array.from({ length: n }, (_, i) => (
          <View key={i} style={{ position: 'absolute', left: i * step, top: Math.abs(i - (n - 1) / 2) * 4, transform: [{ rotate: `${(i - (n - 1) / 2) * 9}deg` }] }}>
            {draw(i)}
          </View>
        ))}
      </View>
    );
  };
  let body: React.ReactNode = null;
  if (kind === 'rush') {
    const cards = [7, 28, 41, 53];
    const cw = Math.min((h - 14) / CARD_RATIO, w / (1 + 0.62 * 3) - 2);
    body = fan(4, cw, cw * CARD_RATIO, (i) => <RushCard card={cards[i]} w={cw} deck={pack != null ? PACK_RUSH_FROM + pack : 0} />);
  } else if (kind === 'show') {
    const cw = Math.min(((h - 14) * 81) / 117, w / (1 + 0.62 * 2) - 2);
    body = fan(3, cw, (cw * 117) / 81, () => <CardBack kind={key} width={cw} />);
  } else if (kind === 'spy') {
    // three secret cards fanned (the front one says WINNER), filling the space
    const a = spyAspect(key);
    const cw = Math.min((h - 12) / a, w / (1 + 0.62 * 2) - 2);
    body = fan(3, cw, cw * a, (i) => <SpyCard kind={key} width={cw} word={i === 1 ? 'WINNER' : '???'} />);
  } else if (kind === 'ludo') {
    body = <LudoLookThumb index={pack != null ? PACK_LUDO_FROM + pack : 0} size={Math.min(w, h)} />;
  } else if (kind === 'biz') {
    body = <BoardShot kind="biz" look={pack != null ? PACK_BIZ_FROM + pack : 0} size={Math.min(w, h)} />;
  } else if (kind === 'draw') {
    const lk = pack != null ? PACK_DRAW_FROM + pack : 0;
    if (w > h * 1.1) {
      // sideways: the board (with its drawing) on the left, the top bar and the colours / tools tray on the right
      const bs = h;
      const rw = Math.min(w - bs - 6, h * 1.3);
      body = (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <BoardShotPart kind="draw" look={lk} x={4} y={204} pw={392} ph={376} cw={bs} ch={bs} radius={10} />
          <View style={{ gap: 6 }}>
            <BoardShotPart kind="draw" look={lk} x={6} y={0} pw={388} ph={198} cw={rw} ch={(h - 6) * 0.6} radius={10} />
            <BoardShotPart kind="draw" look={lk} x={6} y={582} pw={388} ph={122} cw={rw} ch={(h - 6) * 0.4} radius={10} />
          </View>
        </View>
      );
    } else {
      const bw = Math.min(w, h / 1.77);
      body = <BoardShot kind="draw" look={lk} w={bw} h={bw * 1.77} />;
    }
  }
  return (
    <View pointerEvents="none" style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      {body}
    </View>
  );
});
