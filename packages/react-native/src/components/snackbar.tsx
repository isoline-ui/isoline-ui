import * as React from 'react';
import { Platform, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { Text } from './text.tsx';
import { Pressable } from './pressable.tsx';
import { pushDismisses } from './snackbar-push.ts';
import {
  Surface,
  useIsolinePlatform,
  useMotion,
  useThemeColors,
  useFloatingShadow,
  useLabels,
  type MaterialOptions,
} from '../provider.tsx';
export interface SnackbarProps extends MaterialOptions {
  message: string;
  bottom?: number;
  actionLabel?: string;
  onAction?: () => void;
  /**
   * Lets a push down or to a side send it away; hiding it is the app's. Needs a
   * `GestureHandlerRootView` above it. Screen readers get it as an action.
   */
  onDismiss?: () => void;
}
/** The widest it gets on a tablet; below that it is as wide as its words. */
const MAX_WIDTH = 480;

/** Visibility, duration and undo state belong to the caller. Solid is the reading-safe default. */
export function Snackbar({
  message,
  bottom = 12,
  actionLabel,
  onAction,
  onDismiss,
  material = 'solid',
  glassStyle,
  tintColor,
  fallbackColor,
  interactive = false,
}: SnackbarProps) {
  const colors = useThemeColors();
  const shadow = useFloatingShadow();
  const labels = useLabels();
  const glass = useIsolinePlatform() === 'ios' && material !== 'solid';
  const web = Platform.OS === 'web';
  const calm = useMotion().scheme === 'calm';
  const Box = (glass ? Surface : web ? View : Animated.View) as typeof Animated.View;
  const acts = Boolean(onAction && actionLabel);
  const body = (
    <Box
      {...(glass
        ? { material, glassStyle, tintColor, fallbackColor, interactive }
        : !web
          ? {
              entering: calm ? FadeInDown.duration(200) : FadeInDown.springify().damping(20),
              exiting: FadeOutDown.duration(120),
            }
          : {})}
      accessibilityLiveRegion="polite"
      style={{
        maxWidth: '100%',
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        // Concentric with the action's own pill inside it.
        borderRadius: 28,
        paddingVertical: 6,
        paddingLeft: 20,
        paddingRight: acts ? 6 : 20,
        ...(!glass ? { ...shadow, backgroundColor: colors.inverseSurface } : {}),
      }}
    >
      <Text
        {...(onDismiss
          ? {
              accessibilityActions: [{ name: 'dismiss', label: labels.close }],
              onAccessibilityAction: (event) => {
                if (event.nativeEvent.actionName === 'dismiss') onDismiss();
              },
            }
          : null)}
        style={{
          flexShrink: 1,
          fontSize: 14,
          color: glass ? colors.onSurface : colors.inverseOnSurface,
        }}
      >
        {message}
      </Text>
      {onAction && actionLabel ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={{
            minHeight: 44,
            justifyContent: 'center',
            borderRadius: 22,
            paddingHorizontal: 16,
            flexShrink: 0,
            backgroundColor: colors.primaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: '700',
              color: colors.onPrimaryContainer,
            }}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </Box>
  );
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        paddingHorizontal: 16,
        bottom,
        alignItems: 'center',
      }}
    >
      {onDismiss ? (
        <Pushable onDismiss={onDismiss}>{body}</Pushable>
      ) : (
        <View style={HOLDER}>{body}</View>
      )}
    </View>
  );
}

const HOLDER = { maxWidth: MAX_WIDTH, flexShrink: 1 } as const;

function Pushable({
  onDismiss,
  children,
}: {
  onDismiss: () => void;
  children: React.ReactNode;
}) {
  const push = Gesture.Pan()
    .activeOffsetX([-12, 12])
    // Up is no way out, so it takes a push no finger makes to start one.
    .activeOffsetY([-1000, 12])
    .runOnJS(true)
    .onEnd((event) => {
      if (pushDismisses(event)) onDismiss();
    });
  return (
    <GestureDetector gesture={push}>
      <View collapsable={false} style={HOLDER}>
        {children}
      </View>
    </GestureDetector>
  );
}
