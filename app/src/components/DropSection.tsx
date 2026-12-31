import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { T } from './ui';
import { GlassSheen, InnerGlass } from './GlassSheen';
import { withTap } from '@/services/sounds';
import { fonts, radius, spacing, useThemeColors } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * A Profile section as a dropdown (owner, 2026-12-24): ONE card; its theme gradient fades in only while open. Its header
 * (glossy icon, title, a line of what is inside, a turning chevron) stays on top; tapping it opens the
 * items INSIDE the same card — the card grows to the measured content height while the items fade and
 * drop into place. Open, the header lights up gold with a gold line under it. Items inside draw as soft
 * glass panels (InnerGlass) instead of a second gradient card.
 */
export function DropSection({
  icon,
  tint,
  title,
  subtitle,
  right,
  hideRightOpen,
  compact,
  style,
  children,
}: {
  icon: IconName;
  tint: readonly [string, string];
  title: string;
  subtitle?: string;
  /** a small summary (pill) before the chevron */
  right?: React.ReactNode;
  /** fade the right summary out while open (it is shown inside) */
  hideRightOpen?: boolean;
  /** smaller header (Home cards) */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { colors } = useThemeColors();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [h, setH] = useState(0);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: open ? 1 : 0,
      duration: open ? 360 : 280,
      easing: open ? Easing.bezier(0.2, 0.8, 0.2, 1) : Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: false,
    }).start();
  }, [open, anim]);

  const height = anim.interpolate({ inputRange: [0, 1], outputRange: [0, h] });
  const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const drop = anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] });
  const fade = anim.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.35, 1] });

  return (
    <View style={[styles.box, { borderColor: colors.border }, style]}>
      {/* the same gradient card closed and open (owner, 2026-12-24: the background must not change) */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <GlassSheen radius={radius.lg} />
      </View>
      <Pressable
        onPress={withTap(() => {
          setMounted(true);
          setOpen((o) => !o);
        })}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.head, compact && styles.headCompact, pressed && { opacity: 0.85 }]}
      >
        <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.icon, compact && styles.iconCompact]}>
          <View style={styles.iconGloss} pointerEvents="none" />
          <Ionicons name={icon} size={compact ? 19 : 22} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T style={[styles.title, { color: open ? '#FDE68A' : colors.text }]} numberOfLines={1}>
            {title}
          </T>
          {subtitle ? (
            <T variant="tiny" muted numberOfLines={open ? 3 : 1}>
              {subtitle}
            </T>
          ) : null}
        </View>
        {right ? (
          hideRightOpen ? (
            <Animated.View pointerEvents={open ? 'none' : 'auto'} style={{ opacity: anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] }), transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.85] }) }] }}>
              {right}
            </Animated.View>
          ) : (
            right
          )
        ) : null}
        <Animated.View style={[styles.chev, open && styles.chevOpen, { transform: [{ rotate }] }]}>
          <Ionicons name="chevron-down" size={18} color={open ? '#3B1D00' : colors.textMuted} />
        </Animated.View>
      </Pressable>
      <Animated.View style={{ height, overflow: 'hidden', opacity: fade }} pointerEvents={open ? 'auto' : 'none'}>
        <View style={styles.measure} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
          <LinearGradient colors={['rgba(253,230,138,0)', 'rgba(253,230,138,0.7)', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.line} />
          <Animated.View style={{ transform: [{ translateY: drop }], gap: spacing.sm }}>
            <InnerGlass.Provider value>{mounted ? children : null}</InnerGlass.Provider>
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: spacing.md, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1 },
  head: { minHeight: 70, paddingHorizontal: 12, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 12 },
  headCompact: { minHeight: 70, paddingVertical: 12, gap: 10 },
  iconCompact: { width: 44, height: 44, borderRadius: 14 },
  icon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  iconGloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%', backgroundColor: 'rgba(255,255,255,0.18)' },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21 },
  chev: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  chevOpen: { backgroundColor: '#F5B700', borderColor: '#FFF1A8' },
  measure: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 10, paddingBottom: 12 },
  line: { height: 1, marginHorizontal: 6, marginBottom: spacing.sm + 2 },
});
