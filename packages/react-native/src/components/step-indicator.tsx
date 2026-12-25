import * as React from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { useThemeColors } from '../provider.tsx';
import { useReducedMotion } from '../reduced-motion.ts';

const DOT = 8;
const PILL = 22;
const STRETCH_MS = 180;

export interface StepIndicatorProps {
  /** The step on screen, counted from 0. */
  step: number;
  count: number;
  /** Says the position in words, such as “Step 2 of 4”: dots alone say nothing. */
  accessibilityLabel: string;
}

/**
 * Where someone is in a few steps, such as a welcome or a short form: a dot
 * per step, the current one a longer pill, those behind it filled. It only
 * shows the position; moving between steps belongs to the screen's buttons.
 */
export function StepIndicator({ step, count, accessibilityLabel }: StepIndicatorProps) {
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}
    >
      {Array.from({ length: count }, (_, index) => (
        <Dot key={index} current={index === step} reached={index <= step} />
      ))}
    </View>
  );
}

function Dot({ current, reached }: { current: boolean; reached: boolean }) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const web = Platform.OS === 'web';
  const Box = (web ? View : Animated.View) as typeof Animated.View;
  const width = current ? PILL : DOT;
  const stretch = useAnimatedStyle(() => ({
    width: reduced ? width : withTiming(width, { duration: STRETCH_MS }),
  }));
  return (
    <Box
      style={[
        {
          width,
          height: DOT,
          borderRadius: DOT / 2,
          backgroundColor: reached ? colors.primary : colors.outlineVariant,
        },
        web
          ? ({
              transitionProperty: 'width',
              transitionDuration: reduced ? '0ms' : `${STRETCH_MS}ms`,
            } as ViewStyle)
          : stretch,
      ]}
    />
  );
}
