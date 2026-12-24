import React from 'react';
import { useReveal } from '@/hooks/useReveal';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@/state/settingsStore';
import {
  HINT_COLORS,
  TICKET_SHAPES,
  PALETTE,
  PaletteKey,
  STRIKE_COLORS,
  TICKET_THEMES,
  toPalette,
  toHint,
  type HintColorKey,
} from '@/theme/ticketThemes';
import { fonts, radius, spacing, useThemeColors } from '@/theme';
import { TicketView } from './TicketView';
import { T } from './ui';
import { StrikeMark } from './StrikeMark';
import { PremiumLabel } from './PremiumLabel';
import { useLookAccess } from '@/services/lookAccess';
import { StoreLink } from './StoreLink';
import { TICKET_SETS, TICKET_SET_KEYS, isTicketSet } from '@/theme/premiumTickets';

/** A valid 5-per-row / 5-per-column-group sample for the preview. */
const SAMPLE = [4, 0, 21, 0, 45, 0, 63, 0, 85, 0, 12, 0, 33, 0, 57, 0, 71, 88, 7, 18, 0, 39, 48, 0, 66, 0, 0];
const SAMPLE_STRUCK = new Set([4, 33, 57, 18, 66]);
const SAMPLE_HINTED = new Set([21, 71]);

function Swatches<K extends string>({
  label,
  keys,
  value,
  onPick,
  render,
}: {
  label: string;
  keys: K[];
  value: K;
  onPick: (k: K) => void;
  render: (k: K, selected: boolean) => React.ReactNode;
}) {
  const { t } = useTranslation();
  const colorName = (k: K) => t('ticketStyle.colors.' + String(k));
  return (
    <View style={{ gap: 8 }}>
      <T variant="smallBold" muted style={styles.label}>
        {label}
      </T>
      <View style={styles.swatches}>
        {keys.map((k) => (
          <Pressable key={k} onPress={() => onPick(k)} accessibilityLabel={k} hitSlop={4} style={styles.swatch}>
            {render(k, k === value)}
            <T variant="tiny" muted numberOfLines={1} adjustsFontSizeToFit>
              {colorName(k)}
            </T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** A live preview, the ticket shape, and custom ticket / strike / hint colours. */
export function TicketStylePicker() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const ticketTheme = toPalette(
    useSettingsStore((s) => s.ticketTheme),
    'purple',
  );
  const strikeColor = toPalette(
    useSettingsStore((s) => s.strikeColor),
    'purple',
  );
  const hintColor = toHint(useSettingsStore((s) => s.hintColor));
  const set = useSettingsStore((s) => s.set);
  const shape = useSettingsStore((s) => s.ticketShape);

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={[styles.previewBox, { backgroundColor: colors.surfaceAlt }]}>
        <TicketView cells={SAMPLE} marked={SAMPLE_STRUCK} hinted={SAMPLE_HINTED} lastCalled={45} label="#1" compact />
        <T variant="tiny" muted center style={{ marginTop: spacing.sm }}>
          {t('ticketStyle.previewHint')}
        </T>
      </View>

      <TicketSets />

      <View style={{ gap: 8 }}>
        <T variant="smallBold" muted style={styles.label}>
          {t('ticketStyle.shape')}
        </T>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {TICKET_SHAPES.map((k) => {
            const selected = (shape ?? 'round') === k;
            // Same proportions as on the ticket (cells ~36px: semi box 11, box 4) at this 18px size.
            const corner = k === 'box' ? 2 : k === 'soft' ? 5 : 999;
            return (
              <Pressable
                key={k}
                onPress={() => set({ ticketShape: k })}
                style={[
                  styles.shapeOption,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.surfaceAlt : colors.surface,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {[0, 1, 2].map((i) => (
                    <View
                      key={i}
                      style={[
                        styles.shapeCell,
                        {
                          borderRadius: corner,
                          borderColor: selected ? colors.primary : colors.border,
                          backgroundColor: i === 1 ? colors.primary : 'transparent',
                        },
                      ]}
                    />
                  ))}
                </View>
                <T variant="tiny" color={selected ? colors.primary : colors.textMuted}>
                  {t(`ticketStyle.shapes.${k}`)}
                </T>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Swatches<PaletteKey>
        label={t('ticketStyle.background')}
        keys={[...PALETTE]}
        value={ticketTheme}
        onPick={(k) => set({ ticketTheme: k, ticketSet: null })}
        render={(k, selected) => (
          <View style={{ alignItems: 'center' }}>
            <LinearGradient
              colors={TICKET_THEMES[k].frame}
              style={[styles.themeSwatch, { borderColor: selected ? colors.gold : 'transparent' }]}
            >
              <View style={[styles.themeInner, { backgroundColor: TICKET_THEMES[k].paper }]}>
                {selected ? <Ionicons name="checkmark" size={16} color={TICKET_THEMES[k].ink} /> : null}
              </View>
            </LinearGradient>
          </View>
        )}
      />
      <Swatches<PaletteKey>
        label={t('ticketStyle.strike')}
        keys={[...PALETTE]}
        value={strikeColor}
        onPick={(k) => set({ strikeColor: k, ticketSet: null })}
        render={(k, selected) => (
          <LinearGradient colors={STRIKE_COLORS[k].disc} style={[styles.dot, selected && { borderColor: colors.text }]}>
            {selected ? (
              <Ionicons name="checkmark" size={18} color={STRIKE_COLORS[k].line} />
            ) : (
              <View style={[styles.dotLine, { backgroundColor: STRIKE_COLORS[k].line }]} />
            )}
          </LinearGradient>
        )}
      />
      <Swatches<HintColorKey>
        label={t('ticketStyle.hint')}
        keys={['theme', ...PALETTE]}
        value={hintColor}
        onPick={(k) => set({ hintColor: k })}
        render={(k, selected) => (
          <View
            style={[
              styles.dot,
              { borderColor: k === 'theme' ? colors.primary : HINT_COLORS[k], borderWidth: 4, backgroundColor: selected ? (k === 'theme' ? colors.primary : HINT_COLORS[k]) : colors.surface },
            ]}
          >
            {selected ? <Ionicons name="checkmark" size={16} color="#fff" /> : k === 'theme' ? <Ionicons name="color-palette" size={14} color={colors.primaryText ?? colors.primary} /> : null}
          </View>
        )}
      />
    </View>
  );
}

/** Premium ticket sets (ticket + its own strike): admin preview until the store opens. Tap again to go back to the free colours. */
function TicketSets() {
  const { t } = useTranslation();
  const { can } = useLookAccess();
  const keys = TICKET_SET_KEYS.filter((k) => can('ticket', k));
  const revealed = useReveal(keys.length, true, 40);
  const current = useSettingsStore((s) => s.ticketSet);
  const set = useSettingsStore((s) => s.set);
  if (!keys.length) return <StoreLink empty />;
  return (
    <View style={{ gap: 8 }}>
      <PremiumLabel />
      <T variant="smallBold" muted style={styles.label}>
        {t('premium.ticketSets')}
      </T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.xs }}>
        {keys.slice(0, revealed).map((k) => {
          const ts = TICKET_SETS[k];
          const on = isTicketSet(current) && current === k;
          return (
            <Pressable key={k} onPress={() => set({ ticketSet: on ? null : k })} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ alignItems: 'center', width: 92 }}>
              <LinearGradient colors={on ? ['#FFF1A8', '#F5B700', '#B87400'] : ['rgba(0,0,0,0)', 'rgba(0,0,0,0)']} style={styles.setRing}>
                <LinearGradient colors={ts.theme.frame} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.setFrame}>
                  <View style={[styles.setPaper, { backgroundColor: ts.theme.paper }]}>
                    {[12, 47, 0, 83].map((n, i) => (
                      <View key={i} style={[styles.setCell, n ? { backgroundColor: ts.theme.cell, borderColor: ts.theme.cellBorder } : { backgroundColor: ts.theme.blankCell, borderColor: 'transparent' }]}>
                        {n ? <T style={[styles.setNum, { color: ts.theme.ink }]} maxFontSizeMultiplier={1}>{n}</T> : null}
                        {n === 47 ? (
                          <View style={StyleSheet.absoluteFill}>
                            <StrikeMark kind={ts.mark} colors={ts.markColors} />
                          </View>
                        ) : null}
                      </View>
                    ))}
                  </View>
                  {on ? (
                    <View style={styles.setTick}>
                      <Ionicons name="checkmark" size={12} color="#3B1D00" />
                    </View>
                  ) : null}
                </LinearGradient>
              </LinearGradient>
              <T style={[styles.setName, on && { fontFamily: fonts.bold }]} numberOfLines={1}>
                {t('premium.tickets.' + k)}
              </T>
            </Pressable>
          );
        })}
      </ScrollView>
      <StoreLink />
    </View>
  );
}

const styles = StyleSheet.create({
  setRing: { borderRadius: 14, padding: 2.5 },
  setFrame: { width: 86, height: 54, borderRadius: 12, padding: 4 },
  setPaper: { flex: 1, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: 3 },
  setCell: { width: 17, height: 17, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  setNum: { fontFamily: fonts.bold, fontSize: 8, includeFontPadding: false },
  setTick: { position: 'absolute', right: -3, top: -3, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  setName: { textAlign: 'center', marginTop: 5, fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 15 },
  shapeOption: { flex: 1, alignItems: 'center', gap: 6, borderWidth: 2, borderRadius: radius.md, paddingVertical: 10 },
  shapeCell: { width: 18, height: 18, borderWidth: 1.5 },
  label: { textTransform: 'uppercase', letterSpacing: 0.6 },
  previewBox: { borderRadius: radius.lg, padding: spacing.md },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, rowGap: 10 },
  swatch: { width: 46, alignItems: 'center', gap: 3 },
  themeSwatch: { width: 40, height: 40, borderRadius: 12, padding: 4, borderWidth: 2.5 },
  themeInner: { flex: 1, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  dot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotLine: { width: 18, height: 2.5, borderRadius: 2, transform: [{ rotate: '-40deg' }] },
});
