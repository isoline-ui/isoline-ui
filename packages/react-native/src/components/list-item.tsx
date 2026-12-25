import * as React from 'react';
import { View, type ViewProps } from 'react-native';
import { Pressable } from './pressable.tsx';
import { Text } from './text.tsx';
import { useRipple, useThemeColors } from '../provider.tsx';

export interface ListItemProps extends ViewProps {
  title: string;
  description?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  /** Under the words, in line with them: a progress bar, a row of chips. */
  below?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  selected?: boolean;
}
/** The least room the words keep; what is wider than the rest goes under them. */
const WORDS_WIDTH = 96;

/** A static row can contain trailing actions. An actionable row must not nest controls. */
export function ListItem({
  title,
  description,
  leading,
  trailing,
  below,
  onPress,
  disabled,
  selected,
  style,
  accessibilityLabel,
  ...props
}: ListItemProps) {
  const colors = useThemeColors();
  const ripple = useRipple();
  const content = (
    <>
      {leading}
      {/* With large text a wide control wraps under the words instead of squeezing them. */}
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 12,
          rowGap: 8,
        }}
      >
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: WORDS_WIDTH, gap: 4 }}>
          <Text>{title}</Text>
          {description ? <Text variant="caption">{description}</Text> : null}
          {below ? <View style={{ marginTop: 4 }}>{below}</View> : null}
        </View>
        {trailing}
      </View>
    </>
  );
  const appearance = [
    {
      minHeight: 56,
      padding: 12,
      gap: 12,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      borderRadius: 12,
      opacity: disabled ? 0.4 : 1,
      backgroundColor: selected ? colors.secondaryContainer : 'transparent',
    },
    style,
  ];
  return onPress ? (
    <Pressable
      {...props}
      style={appearance}
      android_ripple={{ color: ripple.onNeutral }}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, description].filter(Boolean).join(', ')}
      accessibilityState={{ disabled, selected }}
    >
      {content}
    </Pressable>
  ) : (
    <View {...props} style={appearance} accessibilityLabel={accessibilityLabel}>
      {content}
    </View>
  );
}
