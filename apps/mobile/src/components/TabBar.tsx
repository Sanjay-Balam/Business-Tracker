import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/Text';
import { fonts, space } from '@/theme';
import { makeStyles, useColors } from '@/lib/theme';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const slide = LinearTransition.springify().damping(18).stiffness(180);

/** Floating espresso pill with a glossy top highlight. Used as the child of expo-router/ui's TabList. */
export function TabBar({ children, style, ...props }: ViewProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    // TabList passes its own row layout in `style`; ours goes last so the bar spans the full width.
    <View {...props} style={[style, styles.dock, { paddingBottom: Math.max(insets.bottom, space(3)) }]}>
      <View style={styles.shadow}>
        <View style={styles.bar}>
          {/* Gloss: a soft light band over the top half, plus a bright hairline along the top edge. */}
          <View pointerEvents="none" style={styles.gloss} />
          {children}
        </View>
      </View>
    </View>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'style'> & { label: string; icon: IoniconName; iconFocused: IoniconName };

/** One tab. TabTrigger (asChild) passes isFocused and the press handler. */
export function TabButton({ label, icon, iconFocused, isFocused, onPress, ...props }: TabButtonProps) {
  const styles = useStyles();
  const colors = useColors();
  return (
    // The animated wrapper resizes smoothly when the label appears, so the active chip slides between tabs.
    <Animated.View layout={slide} style={[styles.tab, isFocused && styles.tabActive]}>
      {isFocused && <View pointerEvents="none" style={styles.tabGloss} />}
      <Pressable
        {...props}
        onPress={(e) => {
          if (!isFocused) void Haptics.selectionAsync();
          onPress?.(e);
        }}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: !!isFocused }}
        hitSlop={6}
        style={[styles.press, isFocused && styles.pressActive]}
      >
        <Ionicons name={isFocused ? iconFocused : icon} size={21} color={isFocused ? colors.onSecondary : `${colors.textOnDark}9E`} />
        {isFocused && (
          <Animated.View entering={FadeIn.duration(180)}>
            <Text style={styles.label} numberOfLines={1}>
              {label}
            </Text>
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const BAR_HEIGHT = 64;

const useStyles = makeStyles((colors) => ({
  dock: {
    flexDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: colors.bg,
    paddingHorizontal: space(5),
    paddingTop: space(2),
  },
  shadow: {
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: colors.espresso,
    shadowColor: colors.espresso,
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.10)',
    borderTopColor: 'rgba(255,255,255,0.22)',
  },
  gloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: BAR_HEIGHT / 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  tab: { height: 48, minWidth: 48, borderRadius: 24, overflow: 'hidden' },
  tabActive: {
    backgroundColor: colors.caramel,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  press: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  pressActive: { paddingHorizontal: 18 },
  tabGloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: colors.onSecondary },
}));
