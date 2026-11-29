import React from 'react';
import { parse, SvgAst } from 'react-native-svg';
import type { PartyKind } from '@/services/partyService';
import { GAME_ART } from './gameArt';

/**
 * A party game's illustration. The SVG text is parsed once per game for the whole app (Home,
 * details page, rules) instead of on every screen open — parsing was what made the details
 * page's big logo appear late.
 */
type Ast = ReturnType<typeof parse>;
const cache: Partial<Record<PartyKind, Ast>> = {};
const astFor = (kind: PartyKind): Ast => (cache[kind] ??= parse(GAME_ART[kind]));

export function GameArtView({ kind, width, height }: { kind: PartyKind; width: number; height: number }) {
  return <SvgAst ast={astFor(kind)} override={{ width, height }} />;
}
