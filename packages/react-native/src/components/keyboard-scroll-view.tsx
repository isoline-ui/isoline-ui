import type * as React from 'react';
import { Platform, ScrollView, type ScrollViewProps } from 'react-native';
import Animated, { useAnimatedScrollHandler, type SharedValue } from 'react-native-reanimated';

import { KeyboardInsetView } from './keyboard-inset-view.tsx';

export interface KeyboardScrollViewProps extends ScrollViewProps {
  /**
   * Follows the vertical scroll position on the UI thread, for a header that
   * moves with the page. It takes the place of `onScroll`.
   */
  scrollOffset?: SharedValue<number>;
  ref?: React.ComponentProps<typeof ScrollView>['ref'];
}

/**
 * A screen's scroll view that keeps the focused field above the keyboard.
 *
 * iOS insets a scroll view natively. Edge-to-edge Android no longer shrinks
 * the window, so there the view sits in a `KeyboardInsetView`, and the system
 * scrolls the focused field into the smaller viewport.
 *
 * It assumes it reaches the bottom of the screen, and needs neither a
 * `KeyboardAvoidingView` nor a second `KeyboardInsetView` around it. A tap on
 * a button counts while the keyboard is open, instead of only closing it.
 */
export function KeyboardScrollView({
  scrollOffset,
  style,
  className,
  ref,
  ...props
}: KeyboardScrollViewProps) {
  const follow = useAnimatedScrollHandler((event) => {
    scrollOffset?.set(event.contentOffset.y);
  });
  const Scroll = (scrollOffset ? Animated.ScrollView : ScrollView) as typeof ScrollView;
  const shared: ScrollViewProps = {
    keyboardShouldPersistTaps: 'handled',
    ...props,
    ...(scrollOffset
      ? { onScroll: follow as unknown as ScrollViewProps['onScroll'], scrollEventThrottle: 16 }
      : {}),
  };
  if (Platform.OS === 'ios')
    return (
      <Scroll
        ref={ref}
        className={className}
        style={style}
        automaticallyAdjustKeyboardInsets
        {...shared}
      />
    );
  return (
    <KeyboardInsetView className={className} style={[{ flex: 1 }, style]}>
      <Scroll ref={ref} style={{ flex: 1 }} {...shared} />
    </KeyboardInsetView>
  );
}
