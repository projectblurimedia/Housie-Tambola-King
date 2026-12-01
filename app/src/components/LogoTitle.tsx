import React from 'react';
import { View } from 'react-native';
import { parse, SvgAst } from 'react-native-svg';
import { LOGO_105_RATIO, LOGO_105_SVG } from '@/components/logo105';

/** The owner's title logo (105): parsed once for the whole app (header + opening scene). */
const LOGO_AST = parse(LOGO_105_SVG);

export function Logo105({ height = 56 }: { height?: number }) {
  const width = height * LOGO_105_RATIO;
  return (
    <View style={{ width, height }} accessibilityRole="header" accessibilityLabel="Housie Tambola King">
      <SvgAst ast={LOGO_AST} override={{ width, height }} />
    </View>
  );
}
