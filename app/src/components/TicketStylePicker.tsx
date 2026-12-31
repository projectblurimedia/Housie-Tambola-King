import { askLook } from '@/state/lookConfirmStore';
import React, { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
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
import { GlassSheen } from './GlassSheen';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { playUiSound } from '@/services/sounds';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { LookGrid, LookTile, TierHeader, type LookSection, type Tier } from './LookGrid';
import { TICKET_SETS, TICKET_SET_KEYS, isTicketSet, type TicketSetKey } from '@/theme/premiumTickets';

/** A valid 5-per-row / 5-per-column-group sample for the preview. */
const SAMPLE = [4, 0, 21, 0, 45, 0, 63, 0, 85, 0, 12, 0, 33, 0, 57, 0, 71, 88, 7, 18, 0, 39, 48, 0, 66, 0, 0];
const SAMPLE_STRUCK = new Set([4, 33, 57, 18, 66]);
const SAMPLE_HINTED = new Set([21, 71]);

/** A row of colour choices in an exact 6-a-row grid (names never run out of the card). */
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
  const { width } = useWindowDimensions();
  const sw = Math.floor((width - spacing.lg * 2 - 22 - PANEL_PAD * 2 - 6 * 5) / 6);
  return (
    <Panel title={label}>
      <View style={styles.swatches}>
        {keys.map((k) => (
          <Pressable
            key={k}
            onPress={() => {
              playUiSound('tap');
              onPick(k);
            }}
            accessibilityLabel={k}
            hitSlop={3}
            style={[styles.swatch, { width: sw }]}
          >
            {render(k, k === value)}
            <T variant="tiny" muted={k !== value} color={k === value ? '#FDE68A' : undefined} numberOfLines={1} adjustsFontSizeToFit style={{ textAlign: 'center' }}>
              {t('ticketStyle.colors.' + String(k))}
            </T>
          </Pressable>
        ))}
      </View>
    </Panel>
  );
}

const PANEL_PAD = 14;

/** A glass card with a small caps title. */
function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={styles.panel}>
      <GlassSheen radius={18} />
      {title ? (
        <T variant="smallBold" color="#FDE68A" style={styles.label}>
          {title}
        </T>
      ) : null}
      {children}
    </View>
  );
}

/** A live preview, the ticket shape, and custom ticket / strike / hint colours. */
function FreeLooks() {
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
    <View style={{ gap: spacing.md }}>
      <Panel>
        <TicketView cells={SAMPLE} marked={SAMPLE_STRUCK} hinted={SAMPLE_HINTED} lastCalled={45} compact />
        <T variant="tiny" muted center style={{ marginTop: spacing.sm }}>
          {t('ticketStyle.previewHint')}
        </T>
      </Panel>

      <TierHeader tier="free" />

      <Panel title={t('ticketStyle.shape')}>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {TICKET_SHAPES.map((k) => {
            const selected = (shape ?? 'round') === k;
            // Same proportions as on the ticket (cells ~36px: semi box 11, box 4) at this 18px size.
            const corner = k === 'box' ? 2 : k === 'soft' ? 5 : 999;
            return (
              <Pressable
                key={k}
                onPress={() => {
                  playUiSound('tap');
                  set({ ticketShape: k });
                }}
                style={[styles.shapeOption, { borderColor: selected ? '#F5B700' : 'rgba(255,255,255,0.18)', backgroundColor: selected ? 'rgba(245,183,0,0.14)' : 'rgba(0,0,0,0.2)' }]}
              >
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {[0, 1, 2].map((i) => (
                    <View
                      key={i}
                      style={[
                        styles.shapeCell,
                        {
                          borderRadius: corner,
                          borderColor: selected ? (colors.primaryText ?? colors.primary) : colors.border,
                          backgroundColor: i === 1 ? colors.primary : 'transparent',
                        },
                      ]}
                    />
                  ))}
                </View>
                <T variant="tiny" color={selected ? '#FDE68A' : colors.textMuted}>
                  {t(`ticketStyle.shapes.${k}`)}
                </T>
              </Pressable>
            );
          })}
        </View>
      </Panel>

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
              { borderColor: k === 'theme' ? (colors.primaryText ?? colors.primary) : HINT_COLORS[k], borderWidth: 4, backgroundColor: selected ? (k === 'theme' ? colors.primary : HINT_COLORS[k]) : colors.surface },
            ]}
          >
            {selected ? <Ionicons name="checkmark" size={16} color="#fff" /> : k === 'theme' ? <Ionicons name="color-palette" size={14} color={colors.primaryText ?? colors.primary} /> : null}
          </View>
        )}
      />
    </View>
  );
}

/** A small ticket in this set's look with two numbers struck by its own mark (ultra: the approved ticket picture). */
const SetArt = React.memo(function SetArt({ k, w, h }: { k: TicketSetKey; w: number; h: number }) {
  const ts = TICKET_SETS[k];
  const u = ts.ultra != null ? ULTRA_ART[ts.ultra] : null;
  if (u) {
    // the real ultra ticket: its approved picture with live numbers and the pack's strike symbols
    const r = u.grid.H / u.grid.W;
    const iw = Math.min(w * 0.96, (h * 0.92) / (r * 1.12));
    return (
      <View style={{ width: iw }} pointerEvents="none">
        <TicketView cells={SAMPLE} marked={SAMPLE_STRUCK} compact look={{ set: k }} />
      </View>
    );
  }
  const fw = w * 0.9;
  const cell = Math.floor((fw - 16 - 4 * 3) / 5);
  const rows = [
    [12, 0, 47, 63, 0],
    [0, 28, 0, 71, 85],
  ];
  return (
    <LinearGradient colors={ts.theme.frame as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.setFrame, { width: fw }]}>
      <View style={[styles.setPaper, { backgroundColor: ts.theme.paper }]}>
        {rows.map((row, ri) => (
          <View key={ri} style={styles.setRow}>
            {row.map((n, i) => (
              <View key={i} style={[styles.setCell, { width: cell, height: cell }, n ? { backgroundColor: ts.theme.cell, borderColor: ts.theme.cellBorder } : { backgroundColor: ts.theme.blankCell, borderColor: 'transparent' }]}>
                {n ? (
                  <T style={[styles.setNum, { color: ts.theme.ink, fontSize: cell * 0.45 }]} maxFontSizeMultiplier={1}>
                    {n}
                  </T>
                ) : null}
                {n === 47 || n === 71 ? (
                  <View style={StyleSheet.absoluteFill}>
                    <StrikeMark kind={ts.mark} colors={ts.markColors} />
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        ))}
      </View>
    </LinearGradient>
  );
});

/**
 * Profile → Ticket style: a live preview, the free shape and colours, then the premium and ultra
 * ticket sets I own (ticket + its own strike).
 */
export function TicketStylePicker() {
  const { t } = useTranslation();
  const { can } = useLookAccess();
  const realAdmin = useIsRealAdmin();
  const current = useSettingsStore((s) => s.ticketSet);
  const set = useSettingsStore((s) => s.set);
  const chosen = isTicketSet(current) ? current : null;
  const sections = useMemo<LookSection<TicketSetKey>[]>(() => {
    const owned = TICKET_SET_KEYS.filter((k) => can('ticket', k));
    return [
      { tier: 'free', items: [], content: <FreeLooks /> },
      { tier: 'premium', items: [] }, // Premium looks retired (owner, 2026-12-30): Ultra took their place
      { tier: 'ultra', items: owned.filter((k) => TICKET_SETS[k].ultra != null) },
    ];
  }, [can, realAdmin]);
  const renderTile = useCallback(
    (k: TicketSetKey, tier: Tier, w: number, h: number) => {
      const on = chosen === k;
      return (
        <LookTile
          width={w}
          picH={h}
          tier={tier}
          selected={on}
          name={t('premium.tickets.' + k)}
          onPress={() => {
            playUiSound('tap');
            askLook({ name: t('premium.tickets.' + k), stop: on, preview: <SetArt k={k} w={280} h={174} />, apply: () => set({ ticketSet: on ? null : k }) });
          }}
        >
          <SetArt k={k} w={w} h={h} />
        </LookTile>
      );
    },
    [chosen, set, t],
  );
  return <LookGrid sections={sections} cols={2} picRatio={0.62} renderTile={renderTile} extraData={chosen} selected={chosen} emptyStore={sections[1].items.length + sections[2].items.length === 0} />;
}

const styles = StyleSheet.create({
  setFrame: { borderRadius: 10, padding: 5 },
  setPaper: { borderRadius: 6, padding: 3, gap: 3 },
  setRow: { flexDirection: 'row', gap: 3, justifyContent: 'center' },
  setCell: { borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  setNum: { fontFamily: fonts.bold, includeFontPadding: false },
  panel: { borderRadius: 18, padding: PANEL_PAD, gap: 10, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(253,230,138,0.28)' },
  shapeOption: { flex: 1, alignItems: 'center', gap: 6, borderWidth: 2, borderRadius: radius.md, paddingVertical: 10 },
  shapeCell: { width: 18, height: 18, borderWidth: 1.5 },
  label: { textTransform: 'uppercase', letterSpacing: 0.6 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, rowGap: 10 },
  swatch: { alignItems: 'center', gap: 3 },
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
