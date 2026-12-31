import { GoldLine, HeaderStars, StarBox, StarScope } from '@/components/HeaderStars';
import { PageBackground } from '@/components/PageBackground';
import { AdTag } from './AdTag';
import { withTap } from '@/services/sounds';
/**
 * Small shared building blocks. Anything used on 2+ screens lives here or in its own file
 * in components/ — screens only compose.
 */
import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSheen } from './GlassSheen';
import { PullToRefresh } from './PullToRefresh';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { actionEdge, actionInk, actionStops, currentAppTheme, fonts, mixHex, goldGradient, heroGradient, primaryButtonStops, radius, spacing, typography, useHasThemeOverride, useThemeColors } from '@/theme';
import { ShineSweep } from '@/screens/party/parts/Premium';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

// ─── Text ─────────────────────────────────────────────────────────────────────
type Variant = keyof typeof typography;

export function T({
  variant = 'body',
  muted,
  color,
  center,
  style,
  children,
  numberOfLines,
  onPress,
  maxFontSizeMultiplier,
  adjustsFontSizeToFit,
}: {
  variant?: Variant;
  muted?: boolean;
  color?: string;
  center?: boolean;
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
  numberOfLines?: number;
  /** Tappable text (e.g. a link inside a sentence). */
  onPress?: () => void;
  /** 1 = never grows with the phone's font size (text inside a fixed-size shape). */
  maxFontSizeMultiplier?: number;
  /** Shrink to fit its box (use with numberOfLines). */
  adjustsFontSizeToFit?: boolean;
}) {
  const { colors } = useThemeColors();
  return (
    <Text
      numberOfLines={numberOfLines}
      onPress={onPress}
      // Text never grows with the phone's font setting (even if the global swap could not run).
      allowFontScaling={false}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      suppressHighlighting
      style={[typography[variant], { color: color ?? (muted ? colors.textMuted : colors.text) }, center && { textAlign: 'center' }, style]}
    >
      {children}
    </Text>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
/**
 * Every screen. With a `title` it gets the purple gradient header, which also sits behind
 * the status bar — the status bar text is always white (App.tsx), so the area under it is
 * always the gradient. Without a title, a gradient strip still covers the status bar.
 */
export function Screen({
  children,
  scroll,
  title,
  right,
  onBack,
  padded = true,
  refreshControl,
  pullRefresh,
  style,
  headerColors,
  backgroundColors,
  sideWidth,
  footer,
  scrollRef,
  onScroll,
  overlay,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  /** The page's ScrollView (scroll pages), e.g. for a "more below" button. */
  scrollRef?: React.RefObject<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>;
  onScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  /** Drawn over the page (positioned by itself), e.g. a floating button. */
  overlay?: React.ReactNode;
  /** Fixed under the content, above the phone's bottom edge (e.g. an ad banner). */
  footer?: React.ReactNode;
  title?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  padded?: boolean;
  refreshControl?: React.ReactElement;
  /** Our own pull-to-refresh (like Housie Join Room) round the page's ScrollView. */
  pullRefresh?: { refreshing: boolean; onRefresh: () => void };
  style?: StyleProp<ViewStyle>;
  /** A different header gradient (e.g. a party game's own colours). */
  headerColors?: readonly [string, string, ...string[]];
  /** A gradient page background (party games). */
  backgroundColors?: readonly [string, string, ...string[]];
  /** Width of each header side (default 92) — wider when the right side has three buttons. */
  sideWidth?: number;
}) {
  const { colors } = useThemeColors();
  const themed = useHasThemeOverride();
  const insets = useSafeAreaInsets();
  const inner = padded ? { paddingHorizontal: spacing.lg } : undefined;
  return (
    <View style={[{ flex: 1, backgroundColor: colors.background, paddingBottom: footer ? 0 : insets.bottom }, style]}>
      {backgroundColors ? <LinearGradient colors={backgroundColors} style={StyleSheet.absoluteFill} /> : themed ? null : <PageBackground />}
      {title !== undefined ? (
        <Header title={title} right={right} onBack={onBack} colors={headerColors} sideWidth={sideWidth} />
      ) : (
        <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: insets.top }} />
      )}
      {/* Edge-to-edge Android doesn't resize the window for the keyboard: pad on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        {scroll ? (
          pullRefresh ? (
            <PullToRefresh refreshing={pullRefresh.refreshing} onRefresh={pullRefresh.onRefresh}>
          <ScrollView
            ref={scrollRef as never}
            onScroll={onScroll}
            scrollEventThrottle={onScroll ? 100 : undefined}
            contentContainerStyle={[inner, { paddingTop: spacing.lg, paddingBottom: spacing.xxl }]}
            keyboardShouldPersistTaps="handled"
            refreshControl={refreshControl as never}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
            </PullToRefresh>
          ) : (
          <ScrollView
            ref={scrollRef as never}
            onScroll={onScroll}
            scrollEventThrottle={onScroll ? 100 : undefined}
            contentContainerStyle={[inner, { paddingTop: spacing.lg, paddingBottom: spacing.xxl }]}
            keyboardShouldPersistTaps="handled"
            refreshControl={refreshControl as never}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          )
        ) : (
          <View style={[{ flex: 1, paddingTop: spacing.lg }, inner]}>{children}</View>
        )}
      </KeyboardAvoidingView>
      {overlay}
      {footer}
    </View>
  );
}

/** Gradient header bar: back button, centered title (wraps to 2 lines if long), optional action. */
export function Header({
  title,
  right,
  onBack,
  colors,
  sideWidth,
}: {
  title?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  colors?: readonly [string, string, ...string[]];
  sideWidth?: number;
}) {
  const side = sideWidth ? { width: sideWidth } : null;
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={colors ?? heroGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + spacing.md }]}
    >
      <StarScope>
        {/* Twinkling stars in every empty spot — never on the back button, the title or the buttons. */}
        <HeaderStars top={insets.top} />
        <GoldLine />
        {/* Both sides the same width, so the title sits in the exact centre. */}
        <View style={[styles.headerSide, side]}>
          <StarBox>
            <BackButton onPress={onBack ?? (() => navigation.goBack())} />
          </StarBox>
        </View>
        <View style={styles.headerTitleBox}>
          <StarBox style={{ maxWidth: '100%' }}>
            <T variant="h2" color="#fff" style={styles.headerTitle} numberOfLines={1}>
              {title ?? ''}
            </T>
          </StarBox>
        </View>
        <View style={[styles.headerSide, side, { justifyContent: 'flex-end' }]}>{right ? <StarBox style={{ flexDirection: 'row', alignItems: 'center' }}>{right}</StarBox> : null}</View>
      </StarScope>
    </LinearGradient>
  );
}

// ─── Buttons ──────────────────────────────────────────────────────────────────
/**
 * An action button's fill (owner, 2026-12-31): the theme's Create Room gradient inside a 1.5 px frame
 * in the theme's colours, with a soft top gloss. Replaces the gold buttons everywhere.
 */
export function ActionFill({ radius: r = radius.lg, style, children, look }: { radius?: number; style?: StyleProp<ViewStyle>; children?: React.ReactNode; look?: ButtonLook }) {
  return (
    <LinearGradient colors={(look?.edge ?? actionEdge()) as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: r, padding: 1.5 }}>
      <LinearGradient colors={(look?.stops ?? actionStops()) as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: r - 1.5, overflow: 'hidden' }, style]}>
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={StyleSheet.absoluteFill} />
        {children}
      </LinearGradient>
    </LinearGradient>
  );
}
/**
 * A round − / + button (owner, 2026-12-31: the signs were invisible on the bright Create gradient):
 * a dark disc in the theme's own deep colours inside the theme's metal ring, with a bold white sign.
 */
export function StepSign({ dir, size }: { dir: -1 | 1; size: number }) {
  const th = currentAppTheme();
  return (
    <LinearGradient colors={actionEdge() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, padding: 1.5 }}>
      <LinearGradient colors={[mixHex(th.hero[2], '#FFFFFF', 0.12), th.hero[1], th.hero[0]]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.55 }} style={StyleSheet.absoluteFill} />
        <Ionicons name={dir < 0 ? 'remove' : 'add'} size={Math.round(size * 0.6)} color="#FFFFFF" style={{ textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } }} />
      </LinearGradient>
    </LinearGradient>
  );
}
/** Another theme's Create gradient for a gold button (a Store preview of that theme / pack). */
export type ButtonLook = { stops: readonly string[]; edge: readonly string[]; ink: string };
type ButtonVariant = 'primary' | 'secondary' | 'gold' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  style,
  small,
  ad,
  shine,
  look,
}: {
  look?: ButtonLook;
  /** Home Create card look: brighter gloss, a soft light orb and a light sweep (big Create buttons). */
  shine?: boolean;
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  /** Shows an "AD" tag: an ad plays after this action (Create / Join). */
  ad?: boolean;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const { colors } = useThemeColors();
  const isDisabled = disabled || loading;
  const fg = variant === 'secondary' || variant === 'ghost' ? (colors.primaryText ?? colors.primary) : variant === 'gold' ? look?.ink ?? actionInk() : variant === 'primary' ? currentAppTheme().buttonInk ?? colors.white : colors.white;
  const content = (
    <View style={[styles.buttonInner, small && styles.buttonSmall]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={small ? 16 : 20} color={fg} style={{ marginRight: 8 }} /> : null}
          <Text style={[small ? typography.smallBold : typography.h3, { color: fg }]}>{title}</Text>
          {ad ? <AdTag dark={(variant === 'gold' && actionInk() !== '#FFFFFF') || variant === 'secondary' || variant === 'ghost' || (variant === 'primary' && !!currentAppTheme().buttonInk)} /> : null}
        </>
      )}
    </View>
  );
  const base: ViewStyle = {
    borderRadius: radius.lg,
    overflow: 'hidden',
    opacity: isDisabled ? 0.55 : 1,
  };
  if (variant === 'gold') {
    return (
      <Pressable onPress={withTap(onPress)} disabled={isDisabled} style={({ pressed }) => [base, pressed && styles.pressed, style]}>
        {/* The I'm ready gold (owner, 2026-12-18: this background for every gold button) with a top gloss. */}
        <ActionFill look={look}>
          {shine ? (
            <>
              <View pointerEvents="none" style={styles.shineOrb} />
              <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.shineGloss} />
              <ShineSweep width={420} every={2600} />
              <View style={{ paddingVertical: 4 }}>{content}</View>
            </>
          ) : (
            content
          )}
        </ActionFill>
      </Pressable>
    );
  }
  if (variant === 'primary') {
    // The theme's own gradient with a soft gloss (a pack can give its own metal / wood sweep).
    return (
      <Pressable onPress={withTap(onPress)} disabled={isDisabled} style={({ pressed }) => [base, pressed && styles.pressed, style]}>
        <LinearGradient colors={primaryButtonStops() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.btnGloss} />
          {content}
        </LinearGradient>
      </Pressable>
    );
  }
  const bg =
    variant === 'danger'
        ? colors.error
        : variant === 'secondary'
          ? colors.surfaceAlt
          : 'transparent';
  return (
    <Pressable
      onPress={withTap(onPress)}
      disabled={isDisabled}
      style={({ pressed }) => [base, { backgroundColor: bg }, pressed && styles.pressed, style]}
    >
      {content}
    </Pressable>
  );
}

/**
 * The back button used everywhere (same as the school app, CampuSphere): a bold white chevron in a
 * round, softly see-through white button.
 */
export function BackButton({ onPress, accessibilityLabel = 'back' }: { onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable
      onPress={withTap(onPress)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7, transform: [{ scale: 0.94 }] }]}
    >
      <FontAwesome5 name="chevron-left" size={18} color="#fff" style={{ marginLeft: -2 }} />
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  color,
  size = 24,
  accessibilityLabel,
  style,
}: {
  icon: IconName;
  onPress?: () => void;
  color?: string;
  size?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useThemeColors();
  return (
    <Pressable
      onPress={withTap(onPress)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [color === '#fff' ? styles.roundIcon : styles.iconButton, pressed && { opacity: 0.6 }, style]}
    >
      <Ionicons name={icon} size={color === '#fff' ? Math.min(size, 21) : size} color={color ?? colors.text} />
    </Pressable>
  );
}

// ─── Containers ───────────────────────────────────────────────────────────────
export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: PressableProps['onPress'];
}) {
  const { colors } = useThemeColors();
  // Glass: a brighter top edge like light catching the pane.
  const cardStyle = [styles.card, { backgroundColor: 'transparent', borderColor: 'transparent' }, style];
  if (onPress) {
    return (
      <Pressable onPress={withTap(onPress)} style={({ pressed }) => [cardStyle, pressed && styles.pressed]}>
        <GlassSheen radius={radius.lg} />
        {children}
      </Pressable>
    );
  }
  return (
    <View style={cardStyle}>
      <GlassSheen radius={radius.lg} />
      {children}
    </View>
  );
}

export function Row({
  children,
  style,
  gap = spacing.sm,
  onLayout,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]} onLayout={onLayout}>
      {children}
    </View>
  );
}

export function Spacer({ h = spacing.md }: { h?: number }) {
  return <View style={{ height: h }} />;
}

// ─── Inputs ───────────────────────────────────────────────────────────────────
/**
 * Poppins has tall built-in font padding on Android, which pushes typed text and
 * placeholders below the middle of an input. Every TextInput in the app spreads this:
 * no font padding, no lineHeight, zero vertical padding, and a fixed height so the text
 * sits exactly in the vertical centre.
 */
export const centeredInput: TextStyle = {
  includeFontPadding: false,
  textAlignVertical: 'center',
  paddingTop: 0,
  paddingBottom: 0,
  lineHeight: undefined,
};

/** Brand-coloured on/off switch (purple track, gold thumb when on) — never the default green. */
export function Toggle({
  value,
  onValueChange,
  disabled,
  onDark,
  tint,
}: {
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
  /** Track colour when on (e.g. a party game's own colour); the thumb turns white. */
  tint?: string;
  /** On a coloured (primary) background: gold thumb on a light track so it stays visible. */
  onDark?: boolean;
}) {
  const { colors } = useThemeColors();
  return (
    <Switch
      value={value}
      onValueChange={withTap(onValueChange)}
      disabled={disabled}
      trackColor={{ false: colors.border, true: tint ?? (onDark ? 'rgba(255,255,255,0.55)' : colors.primaryLight) }}
      thumbColor={value ? (tint ? '#FFFFFF' : onDark ? '#FBBF24' : colors.primary) : '#f4f3f4'}
      ios_backgroundColor={colors.border}
    />
  );
}

/** Small selectable pill (multi-select options, speed choices…). */
export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useThemeColors();
  return (
    <Pressable
      onPress={withTap(onPress)}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? (colors.primaryText ?? colors.primary) : colors.border },
        pressed && { opacity: 0.8 },
      ]}
    >
      {active ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
      <Text style={[typography.smallBold, { color: active ? '#fff' : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

export function TextField({ label, error, style, ...props }: TextInputProps & { label?: string; error?: string }) {
  const { colors } = useThemeColors();
  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? (
        <T variant="smallBold" muted style={{ marginBottom: 6 }}>
          {label}
        </T>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        // Android autofill tints the field when text is pasted/filled — keep inputs as designed.
        importantForAutofill="no"
        autoComplete="off"
        style={[
          typography.bodyMedium,
          styles.input,
          centeredInput,
          { color: colors.text, backgroundColor: colors.surface, borderColor: error ? colors.error : colors.border },
          style,
        ]}
        {...props}
      />
      {error ? (
        <T variant="small" color={colors.error} style={{ marginTop: 4 }}>
          {error}
        </T>
      ) : null}
    </View>
  );
}

export function Segmented<V extends string | number>({
  options,
  value,
  onChange,
}: {
  /** dot: a small red dot after the label (something new in that tab). */
  options: { value: V; label: string; dot?: boolean }[];
  value: V;
  onChange: (v: V) => void;
}) {
  const { colors } = useThemeColors();
  const hasOverride = useHasThemeOverride();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.surfaceAlt }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={withTap(() => onChange(o.value))}
            style={[styles.segment, active && hasOverride && { backgroundColor: colors.primary }, active && !hasOverride && { overflow: 'hidden' }]}
          >
            {/* the chosen tab = the theme's Create Room gradient inside its metal edge (owner, 2027-01-01: Rose Gold's pale primary looked washed out) */}
            {active && !hasOverride ? (
              <LinearGradient pointerEvents="none" colors={actionEdge() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.sm, padding: 1.2 }]}>
                <LinearGradient colors={actionStops() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: radius.sm - 1.2 }} />
              </LinearGradient>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={[typography.smallBold, { color: active ? (hasOverride ? colors.white : actionInk()) : colors.text }]} numberOfLines={1}>
                {o.label}
              </Text>
              {o.dot ? <View style={styles.segDot} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * − value + (owner, 2026-12-03: "the Draw & Guess max players design everywhere, Housie too"): a pill
 * track with round glossy − / + buttons in the theme colour and the value in the middle. Works on
 * light and dark pages (party pages pass their palette through the theme).
 */
export function Stepper({
  value,
  min,
  max,
  onChange,
  step = 1,
  width = 56,
  display,
  small,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  step?: number;
  width?: number;
  /** Text shown instead of the number (e.g. "10s", "Off"). */
  display?: string;
  /** Smaller pill for compact setting rows. */
  small?: boolean;
}) {
  const { colors, isDark } = useThemeColors();
  const d = small ? 26 : 32;
  const btn = (dir: -1 | 1) => {
    const next = dir < 0 ? Math.max(min, value - step) : Math.min(max, value + step);
    const off = next === value;
    return (
      <Pressable
        disabled={off}
        onPress={withTap(() => onChange(next))}
        hitSlop={8}
        style={({ pressed }) => [{ width: d, height: d, borderRadius: d / 2, overflow: 'hidden', opacity: off ? 0.3 : 1 }, pressed && { transform: [{ scale: 0.9 }] }]}
      >
        {/* the theme's Create Room colours in a theme frame (owner, 2026-12-31: no gold) */}
        <StepSign dir={dir} size={d} />
      </Pressable>
    );
  };
  return (
    <View style={[styles.stepTrack, { padding: small ? 3 : 4, backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : colors.surfaceAlt, borderColor: isDark ? 'rgba(255,255,255,0.12)' : colors.border }]}>
      {btn(-1)}
      <T
        center
        style={[styles.stepValue, { width: small ? Math.max(40, width) : width, fontSize: small ? 14 : 19, lineHeight: small ? 19 : 25, color: isDark ? '#FDE68A' : colors.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
      >
        {display ?? String(value)}
      </T>
      {btn(1)}
    </View>
  );
}

// ─── States ───────────────────────────────────────────────────────────────────
export function Loading({ label }: { label?: string }) {
  const { colors } = useThemeColors();
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primaryText ?? colors.primary} />
      {label ? (
        <T muted style={{ marginTop: spacing.md }}>
          {label}
        </T>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon, title, action }: { icon: IconName; title: string; action?: React.ReactNode }) {
  const { colors } = useThemeColors();
  return (
    <View style={[styles.center, { paddingVertical: spacing.xxl }]}>
      <Ionicons name={icon} size={48} color={colors.primaryLight} />
      <T muted center style={{ marginTop: spacing.md, marginBottom: spacing.lg }}>
        {title}
      </T>
      {action}
    </View>
  );
}

export function Pill({
  label,
  color,
  textColor,
  style,
}: {
  label: string;
  color: string;
  textColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.pill, { backgroundColor: color }, style]}>
      <Text style={[typography.tiny, { color: textColor ?? '#fff', includeFontPadding: false }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stepTrack: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, borderWidth: 1 },
  stepBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stepGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '50%' },
  stepValue: { fontFamily: fonts.bold, paddingHorizontal: 4 },
  backBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' },
  roundIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' },
  headerSide: { width: 92, flexDirection: 'row', alignItems: 'center' },
  // Every screen header: a little taller, back · title · action centred on one line.
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.md + 4,
    borderBottomLeftRadius: radius.md,
    borderBottomRightRadius: radius.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  shineOrb: { position: 'absolute', width: 140, height: 140, borderRadius: 70, left: -40, bottom: -90, backgroundColor: 'rgba(255,255,255,0.14)' },
  shineGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 28 },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    minHeight: 52,
  },
  buttonSmall: { paddingVertical: 8, paddingHorizontal: spacing.md, minHeight: 36 },
  // No opacity change: on see-through glass it flashed darker for a moment.
  pressed: { transform: [{ scale: 0.98 }] },
  btnGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '55%' },
  goldEdge: { borderRadius: radius.lg, borderWidth: 1.5, borderColor: '#B45309' },
  iconButton: { padding: 4, minWidth: 40, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg },
  input: { borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 52, fontSize: 16 },
  segmented: { flexDirection: 'row', borderRadius: radius.md, padding: 4 },
  segment: { flex: 1, paddingVertical: 10, borderRadius: radius.sm, alignItems: 'center', paddingHorizontal: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  headerTitleBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { textAlign: 'center', textAlignVertical: 'center', includeFontPadding: false },
  segDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' },
});
