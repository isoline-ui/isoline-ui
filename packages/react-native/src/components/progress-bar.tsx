import * as React from 'react';
import { I18nManager, Platform, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { progressFraction } from '../progress.ts';
import { useThemeColors } from '../provider.tsx';
import { useReducedMotion } from '../reduced-motion.ts';

const GLIDE_MS = 300;

export interface ProgressBarProps {
  /** 0 to 1; anything beyond is clamped. */
  progress: number;
  /** What is progressing. A bar inside a row that already says it can go without. */
  accessibilityLabel?: string;
  height?: number;
  color?: string;
  trackColor?: string;
}

/**
 * A thin flat bar, for progress that is a detail: in a list row, under a
 * title, several on one screen. `WavyProgress` is for the one progress a
 * screen is about.
 *
 * The fill glides to a new value and never past it. Under reduced motion it is
 * simply there. A bar alone does not say how far something has come: put the
 * numbers next to it.
 */
export function ProgressBar({
  progress,
  accessibilityLabel,
  height = 6,
  color,
  trackColor,
}: ProgressBarProps) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const web = Platform.OS === 'web';
  const Fill = (web ? View : Animated.View) as typeof Animated.View;
  const target = progressFraction(progress);
  const shown = useSharedValue(target);
  React.useEffect(() => {
    shown.value = reduced
      ? target
      : withTiming(target, { duration: GLIDE_MS, easing: Easing.out(Easing.cubic) });
  }, [reduced, shown, target]);

  // The whole bar slides in from the reading edge, so its leading end stays round.
  const edge = I18nManager.isRTL ? 1 : -1;
  const glide = useAnimatedStyle(() => ({
    transform: [{ translateX: `${edge * (1 - shown.value) * 100}%` }],
  }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      // React Native Web reads the ARIA names only; native maps them to accessibilityValue.
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(target * 100)}
      style={{
        height,
        borderRadius: height / 2,
        overflow: 'hidden',
        backgroundColor: trackColor ?? colors.secondaryContainer,
      }}
    >
      <Fill
        style={[
          {
            width: '100%',
            height: '100%',
            borderRadius: height / 2,
            backgroundColor: color ?? colors.primary,
          },
          web
            ? ({
                transform: [{ translateX: `${edge * (1 - target) * 100}%` }],
                transitionProperty: 'transform',
                transitionDuration: reduced ? '0ms' : `${GLIDE_MS}ms`,
              } as ViewStyle)
            : glide,
        ]}
      />
    </View>
  );
}
