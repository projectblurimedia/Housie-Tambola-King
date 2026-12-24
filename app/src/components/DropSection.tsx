import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { T } from './ui';
import { GlassSheen } from './GlassSheen';
import { withTap } from '@/services/sounds';
import { fonts, radius, spacing, useThemeColors } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * A Profile section as a dropdown (owner, 2026-12-24): a glossy header card (icon in the theme colours,
 * title, a short line of what is inside, a turning chevron). Tapping it slides the content open / shut:
 * the height grows to the measured content height while the content fades and drops into place.
 * The content mounts on the first open and stays, so its own open parts (e.g. the voice list) keep state.
 */
export function DropSection({
  icon,
  tint,
  title,
  subtitle,
  children,
}: {
  icon: IconName;
  tint: readonly [string, string];
  title: string;
  subtitle?: string;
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
      duration: open ? 340 : 260,
      easing: open ? Easing.bezier(0.2, 0.8, 0.2, 1) : Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: false,
    }).start();
  }, [open, anim]);

  const height = anim.interpolate({ inputRange: [0, 1], outputRange: [0, h] });
  const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const drop = anim.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] });
  const fade = anim.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0.4, 1] });

  return (
    <View style={{ marginTop: spacing.md }}>
      <Pressable
        onPress={withTap(() => {
          setMounted(true);
          setOpen((o) => !o);
        })}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [pressed && { transform: [{ scale: 0.985 }] }]}
      >
        <View style={[styles.head, { borderColor: open ? 'rgba(253,230,138,0.55)' : colors.border }]}>
          <GlassSheen radius={radius.lg} />
          <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
            <View style={styles.iconGloss} pointerEvents="none" />
            <Ionicons name={icon} size={22} color="#fff" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {title}
            </T>
            {subtitle ? (
              <T variant="tiny" muted numberOfLines={1}>
                {subtitle}
              </T>
            ) : null}
          </View>
          <Animated.View style={[styles.chev, { transform: [{ rotate }] }]}>
            <Ionicons name="chevron-down" size={18} color={open ? '#FDE68A' : colors.textMuted} />
          </Animated.View>
        </View>
      </Pressable>
      <Animated.View style={{ height, overflow: 'hidden', opacity: fade }} pointerEvents={open ? 'auto' : 'none'}>
        <View style={styles.measure} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
          <Animated.View style={{ transform: [{ translateY: drop }] }}>{mounted ? children : null}</Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { minHeight: 68, borderRadius: radius.lg, borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' },
  icon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  iconGloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%', backgroundColor: 'rgba(255,255,255,0.18)' },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21 },
  chev: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  measure: { position: 'absolute', left: 0, right: 0, top: 0, paddingTop: spacing.sm },
});
