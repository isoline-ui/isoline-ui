import * as React from 'react';
import { View } from 'react-native';

import { SheetScrollView } from './sheet-frame.tsx';
import { BottomSheet } from './bottom-sheet.tsx';
import type { IconProps } from './icons.tsx';
import { Pressable } from './pressable.tsx';
import { Text } from './text.tsx';
import {
  type MaterialOptions,
  useIsolinePlatform,
  useRipple,
  useThemeColors,
} from '../provider.tsx';

export interface MenuSheetItem {
  id: string;
  icon: React.ComponentType<IconProps>;
  label: string;
  onPress: () => void;
  /** Overrides the icon colour, for a state like "starred". */
  color?: string;
  /** Filled icons read as "on" for toggles. */
  fill?: string;
}

export interface MenuSheetProps extends MaterialOptions {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** A line under the title saying what the actions would act on. */
  subject?: string;
  items: MenuSheetItem[];
  /** What takes something away: in the error colour, on a card of its own under the rest. */
  destructiveItems?: MenuSheetItem[];
  /** Write “Close” under the handle on iOS and web. Defaults to the theme's `sheetCloseButton`, else on. */
  closeButton?: boolean;
}

/**
 * A sheet of actions, each with its symbol and its name.
 *
 * The overflow half of a toolbar: what does not fit on the pill — or what an
 * icon on its own would not explain — is listed here instead, where there is
 * room for the word that says what it does. Rows are the same size and shape
 * as the pickers' (`SnoozeSheet`, `MoveSheet`), so an action list and a value
 * list do not read as two different kinds of sheet.
 */
export function MenuSheet({
  visible,
  onClose,
  title,
  subject,
  items,
  destructiveItems = [],
  closeButton,
  ...materialOptions
}: MenuSheetProps) {
  return (
    <BottomSheet
      {...materialOptions}
      visible={visible}
      onClose={onClose}
      closeButton={closeButton}
      maxHeight="85%"
    >
      <SheetScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">
        <View className="mb-2 gap-1 px-2">
          <Text variant="heading">{title}</Text>
          {subject ? (
            <Text variant="caption" numberOfLines={1}>
              {subject}
            </Text>
          ) : null}
        </View>

        <MenuSheetRows items={items} onClose={onClose} />
        {destructiveItems.length > 0 ? (
          <View style={{ paddingTop: 12 }}>
            <MenuSheetRows items={destructiveItems} onClose={onClose} destructive />
          </View>
        ) : null}
      </SheetScrollView>
    </BottomSheet>
  );
}

/** A menu sheet's rows on their own, for a sheet that shows more above its actions. */
export function MenuSheetRows({
  items,
  onClose,
  destructive = false,
}: {
  items: MenuSheetItem[];
  onClose: () => void;
  /** For rows that take something away: error ink, and a card on every platform. */
  destructive?: boolean;
}) {
  const ios = useIsolinePlatform() === 'ios';
  const colors = useThemeColors();
  const ripple = useRipple();

  return (
    <View
      className="gap-1"
      style={
        ios
          ? {
              borderRadius: 14,
              overflow: 'hidden',
              backgroundColor: colors.surfaceContainerLowest,
            }
          : destructive
            ? {
                borderRadius: 16,
                overflow: 'hidden',
                backgroundColor: colors.surfaceContainerLowest,
              }
            : undefined
      }
    >
      {items.map((item, index) => {
        const Icon = item.icon;

        return (
          <View key={item.id} className="overflow-hidden rounded-2xl">
            <Pressable
              onPress={() => {
                // Closed first, so the sheet is gone by the time an action
                // that leaves selection mode takes the toolbar with it.
                onClose();
                item.onPress();
              }}
              android_ripple={{ color: ripple.onNeutral }}
              style={
                ios
                  ? {
                      borderRadius: 0,
                      borderBottomWidth: index < items.length - 1 ? 1 : 0,
                      borderBottomColor: colors.outlineVariant,
                    }
                  : undefined
              }
              accessibilityRole="button"
              className="flex-row items-center gap-3 rounded-2xl px-4 py-4 active:bg-accent"
            >
              <Icon
                size={22}
                color={item.color ?? (destructive ? colors.error : colors.onSurfaceVariant)}
                {...(item.fill ? { fill: item.fill } : null)}
              />
              <Text
                className="flex-1 text-base font-medium"
                style={destructive ? { color: colors.error } : undefined}
              >
                {item.label}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
