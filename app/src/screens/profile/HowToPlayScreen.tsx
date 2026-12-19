import { GlassSheen } from '@/components/GlassSheen';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Row, Screen, Spacer, T } from '@/components/ui';
import { TicketView } from '@/components/TicketView';
import { currentAppTheme, radius, spacing, useThemeColors } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

const DEMO = [4, 0, 21, 0, 45, 0, 63, 0, 85, 0, 12, 0, 33, 0, 57, 0, 71, 88, 7, 18, 0, 39, 48, 0, 66, 0, 0];
const TOP_LINE = new Set([4, 21, 45, 63, 85]);

/** The steps, in the order a game happens (texts in howToPlay.s<n>t / s<n>). */
const STEPS: { icon: keyof typeof Ionicons.glyphMap; colors: [string, string] }[] = [
  { icon: 'enter', colors: ['#C084FC', '#7E22CE'] },
  { icon: 'pricetags', colors: ['#FDE68A', '#D97706'] },
  { icon: 'list', colors: ['#93C5FD', '#2563EB'] },
  { icon: 'ticket', colors: ['#F9A8D4', '#DB2777'] },
  { icon: 'megaphone', colors: ['#FDBA74', '#EA580C'] },
  { icon: 'trophy', colors: ['#FDE68A', '#CA8A04'] },
  { icon: 'shield-checkmark', colors: ['#6EE7B7', '#059669'] },
  { icon: 'chatbubbles', colors: ['#67E8F9', '#0891B2'] },
];

/** How to play: a sample ticket, then the game step by step as a numbered timeline. */
export function HowToPlayScreen() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  // Steps in the app theme's own colours (owner, 2026-12-11), alternating its two card gradients.
  const th = currentAppTheme();
  const tint = (i: number): [string, string] => (i % 2 ? th.joinCard : th.createCard);
  return (
    <Screen scroll title={t('howToPlay.title')}>
      <T variant="small" muted center style={{ marginBottom: spacing.sm }}>
        {t('howToPlay.intro')}
      </T>
      <TicketView cells={DEMO} marked={TOP_LINE} label={t('prizes.line_1')} badge="✓" />
      <Spacer />
      {STEPS.map((step, i) => {
        const n = i + 1;
        const last = i === STEPS.length - 1;
        return (
          <Row key={n} gap={spacing.md} style={{ alignItems: 'stretch' }}>
            {/* Timeline: numbered gradient dot + line to the next step */}
            <View style={{ alignItems: 'center', width: 40 }}>
              <LinearGradient colors={tint(i)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dot}>
                <Ionicons name={step.icon} size={18} color="#fff" />
              </LinearGradient>
              {last ? null : <LinearGradient colors={[tint(i)[1], tint(i + 1)[0]]} style={styles.line} />}
            </View>
            {/* A frame in the theme's own gradient round every step card. */}
            <LinearGradient colors={tint(i)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.frame}>
            <View style={[styles.card, { backgroundColor: 'transparent' }]}>
              <GlassSheen radius={radius.lg} />
              <Row gap={6}>
                <View style={[styles.num, { backgroundColor: tint(i)[1] }]}>
                  <T variant="tiny" color="#fff" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {n}
                  </T>
                </View>
                <T variant="h3" style={{ flex: 1 }}>
                  {t(`howToPlay.s${n}t`)}
                </T>
              </Row>
              <T variant="small" muted style={{ marginTop: 4 }}>
                {t(`howToPlay.s${n}`)}
              </T>
            </View>
            </LinearGradient>
          </Row>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dot: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, marginVertical: 4, borderRadius: 1 },
  frame: { flex: 1, borderRadius: radius.lg + 2, padding: 2, marginBottom: spacing.md },
  card: { flex: 1, borderRadius: radius.lg, padding: spacing.md },
  num: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
