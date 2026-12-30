import * as React from 'react';
import { I18nManager, Platform, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useLabels, useThemeColors } from '../provider.tsx';
import { IconButton } from './icon-button.tsx';
import { X } from './icons.tsx';
import { Text } from './text.tsx';
import { TIP_CORNER, TIP_POINT, tipLayout } from './tool-tip-layout.ts';

export interface ToolTipProps {
  /** One short sentence, or a name. */
  text: string;
  /** What it is about, as a share (0–1) of the row's width from its start. */
  at: number;
  /** Which side of what it is about it stands on; its point is on the other. */
  side?: 'above' | 'below';
  /** Adds a ✕, labelled by the provider's `close`. Hiding the tip is the app's. */
  onClose?: () => void;
}

/**
 * What a control is for, said beside it: a bubble in the inverse of the scheme,
 * so it is never taken for part of the page, with its point on the control. It
 * takes the width of the row it is about, and stands in the layout right above
 * or below that row. It does not cover the screen or take the focus.
 */
export function ToolTip({ text, at, side = 'above', onClose }: ToolTipProps) {
  const colors = useThemeColors();
  const labels = useLabels();
  const [room, setRoom] = React.useState(0);
  const [bubble, setBubble] = React.useState(0);
  const { offset, point } = tipLayout(at, bubble, room);
  const start = I18nManager.isRTL ? -1 : 1;
  const web = Platform.OS === 'web';
  const Box = (web ? View : Animated.View) as typeof Animated.View;
  const caret = (
    <View
      pointerEvents="none"
      style={{
        width: TIP_POINT,
        height: TIP_POINT,
        borderRadius: 2,
        marginTop: side === 'above' ? -TIP_POINT / 2 - 1 : 0,
        marginBottom: side === 'below' ? -TIP_POINT / 2 - 1 : 0,
        backgroundColor: colors.inverseSurface,
        transform: [{ translateX: start * (point - TIP_POINT / 2) }, { rotate: '45deg' }],
      }}
    />
  );
  return (
    <Box
      {...(web ? {} : { entering: FadeIn.duration(160), exiting: FadeOut.duration(120) })}
      pointerEvents="box-none"
      onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
      style={{ width: '100%' }}
    >
      {/* Seen once its place is known, so it never jumps there. */}
      <View
        pointerEvents="box-none"
        style={{ alignItems: 'flex-start', opacity: room > 0 && bubble > 0 ? 1 : 0 }}
      >
        {side === 'below' ? caret : null}
        <View
          onLayout={(event) => setBubble(event.nativeEvent.layout.width)}
          style={{
            maxWidth: '100%',
            flexDirection: 'row',
            alignItems: 'center',
            borderRadius: TIP_CORNER,
            backgroundColor: colors.inverseSurface,
            transform: [{ translateX: start * offset }],
          }}
        >
          <Text
            style={{
              flexShrink: 1,
              paddingVertical: 8,
              paddingStart: 16,
              paddingEnd: onClose ? 0 : 16,
              fontSize: 14,
              lineHeight: 20,
              fontWeight: '500',
              color: colors.inverseOnSurface,
            }}
          >
            {text}
          </Text>
          {onClose ? (
            <IconButton
              icon={X}
              iconSize={18}
              color={colors.inverseOnSurface}
              onPress={onClose}
              accessibilityLabel={labels.close}
            />
          ) : null}
        </View>
        {side === 'above' ? caret : null}
      </View>
    </Box>
  );
}
