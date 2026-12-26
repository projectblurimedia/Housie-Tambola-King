import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts, useThemeColors, currentAppTheme } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** Relative luminance of a #RRGGBB colour (0 black … 1 white). */
function lum(hex: string): number {
  const m = /^#?([0-9a-f]{6})/i.exec(hex);
  if (!m) return 0.5;
  const v = parseInt(m[1], 16);
  const ch = (x: number) => {
    const c = x / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((v >> 16) & 255) + 0.7152 * ch((v >> 8) & 255) + 0.0722 * ch(v & 255);
}
const contrast = (a: string, b: string) => {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** The 1–90 board (10 per row) with called numbers lit up. */
export const CalledBoard = memo(function CalledBoard({
  called,
  last,
  cellSize = 30,
  cellWidth,
}: {
  called: ReadonlySet<number>;
  last?: number | null;
  cellSize?: number;
  /** Fixed cell width (Caller Mode's big board); otherwise cells stretch to fill the width. */
  cellWidth?: number;
}) {
  const { colors } = useThemeColors();
  // Called squares must stand out from the empty ones on every theme (owner, 2026-12-26: on Pure Black
  // they were a light fill with white text): too close to the empty squares → a bright silver fill;
  // the number is dark on a light fill, white on a dark one.
  const onFill = contrast(colors.primary, colors.surfaceAlt) < 2.2 ? '#E5E7EB' : colors.primary;
  const onText = lum(onFill) > 0.45 ? '#0B0B0F' : '#FFFFFF';
  return (
    <View style={styles.board}>
      {Array.from({ length: 9 }, (_, r) => (
        <View key={r} style={styles.row}>
          {Array.from({ length: 10 }, (_, c) => {
            const n = r * 10 + c + 1;
            const on = called.has(n);
            const isLast = n === last;
            return (
              <View
                key={n}
                style={[
                  styles.cell,
                  cellWidth ? { flex: 0, width: cellWidth } : null,
                  {
                    height: cellSize,
                    backgroundColor: isLast ? currentAppTheme().createCard[1] : on ? onFill : colors.surfaceAlt,
                    borderWidth: 1,
                    borderColor: isLast ? '#FDE68A' : on ? colors.primaryDark : colors.border,
                  },
                ]}
              >
                <Text
                  maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
                  style={{
                    fontFamily: on ? fonts.bold : fonts.medium,
                    fontSize: cellSize * 0.46,
                    lineHeight: Math.round(cellSize * 0.46 * 1.15),
                    includeFontPadding: false,
                    textAlignVertical: 'center',
                    textAlign: 'center',
                    color: isLast ? '#FFFFFF' : on ? onText : colors.textMuted,
                  }}
                >
                  {n}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
});

/** "Semi box": rounded rectangle corners. */
export const BOARD_CELL_RADIUS = 9;
export const BOARD_GAP = 3;

const styles = StyleSheet.create({
  board: { gap: BOARD_GAP },
  row: { flexDirection: 'row', gap: BOARD_GAP },
  cell: { flex: 1, borderRadius: BOARD_CELL_RADIUS, alignItems: 'center', justifyContent: 'center' },
});
