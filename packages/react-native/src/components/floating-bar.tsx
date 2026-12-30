import * as React from 'react';
import {
  I18nManager,
  Platform,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import {
  Surface,
  type MaterialOptions,
  useFloatingShadow,
  useHaptics,
  useIsolinePlatform,
  useIsolineTheme,
  useMotion,
  useRipple,
  useThemeColors,
} from '../provider.tsx';
import type { IconProps } from './icons.tsx';
import { Pressable } from './pressable.tsx';
import { useSquish } from './squish.ts';
import { Text } from './text.tsx';
import { ToolTip } from './tool-tip.tsx';
import { Unfold } from './unfold.tsx';

/** The bar's height without options, for what scrolls under it to clear it. */
export const FLOATING_BAR_HEIGHT = 60;
/** The widest it gets: a phone's width, so on a tablet its items stay together. */
export const FLOATING_BAR_MAX_WIDTH = 480;

const PADDING = 6;
const ITEM_HEIGHT = FLOATING_BAR_HEIGHT - PADDING * 2;
/** The widest the soft pill gets, where few items share the bar. */
const PILL_MAX = 88;
/** Between a tip and the bar: its point reaches into it. */
const TIP_GAP = 4;
/** How long a name stays once the finger is off it. */
const NAME_STAYS_MS = 900;

export interface FloatingBarItem {
  id: string;
  /** Drawn in the bar's ink. While `active` it also gets `fill`, to draw itself solid. */
  icon: React.ComponentType<IconProps>;
  /** Its name for screen readers, shown over it while it is held, hovered or focused. */
  label: string;
  onPress: () => void;
  /** Takes the place of showing the name when held. */
  onLongPress?: () => void;
  /** The page or tool in use: on the soft pill. At most one. */
  active?: boolean;
  /** The one that adds or starts something: a filled disc. At most one. */
  prominent?: boolean;
  /** How much waits there. Zero and below draw nothing. */
  badge?: number;
  /** For an item that opens something: whether it is open. */
  expanded?: boolean;
  disabled?: boolean;
}

export interface FloatingBarTip {
  /** The `id` of the item it points at. */
  item: string;
  /** One short sentence. */
  text: string;
  /** Adds a ✕. Hiding the tip, and not showing it again, is the app's. */
  onClose?: () => void;
}

export interface FloatingBarProps extends MaterialOptions {
  /** Three to five; each needs room for a finger. */
  items: readonly FloatingBarItem[];
  /** `tab` where one of the items is always in use: pages, or the tools of a canvas. */
  role?: 'button' | 'tab';
  /** Options of the item in use, in the same box over the icons: the bar grows upwards. */
  above?: React.ReactNode;
  /** A sentence over the bar about one of its items. */
  tip?: FloatingBarTip | null;
  /** The colour role of the prominent item and the badges. */
  accent?: 'primary' | 'tertiary';
  accessibilityLabel?: string;
  /** Of the bar itself, with its options and without its tip. */
  onLayout?: ViewProps['onLayout'];
  style?: StyleProp<ViewStyle>;
}

/**
 * A bar floating at the bottom of a screen: one pill of plain icons, evenly
 * spaced. The one in use stands on a soft pill that slides along when another
 * is picked, and an icon says its name while it is held. For a bar with written
 * labels use `TabBar`; for buttons of different widths, `Toolbar`.
 *
 * Its place, the safe area and hiding on scroll are the screen's. Place it by
 * its lower edge: options and a tip make it grow upwards.
 */
export function FloatingBar({
  items,
  role = 'button',
  above,
  tip,
  accent = 'primary',
  accessibilityLabel,
  onLayout,
  style,
  material = 'auto',
  glassStyle,
  tintColor,
  fallbackColor,
  interactive = true,
}: FloatingBarProps) {
  const colors = useThemeColors();
  const [width, setWidth] = React.useState(0);
  const slot = items.length > 0 ? width / items.length : 0;
  const active = items.findIndex((item) => item.active);
  const name = useShownName();
  const named = items.findIndex((item) => item.id === name.shown);
  const tipped = tip ? items.findIndex((item) => item.id === tip.item) : -1;
  const middle = (index: number) => (index + 0.5) / items.length;
  const roving = useRovingFocus(items);

  return (
    <View
      pointerEvents="box-none"
      style={[{ width: '100%', maxWidth: FLOATING_BAR_MAX_WIDTH, alignSelf: 'center' }, style]}
    >
      {/* In the layout rather than laid over: Android gives no touches to a ✕
          outside its parent. */}
      {tip && tipped >= 0 ? (
        <View
          // Out of sight behind a name, but keeping its room, so nothing jumps.
          pointerEvents={named >= 0 ? 'none' : 'box-none'}
          style={{
            paddingHorizontal: PADDING,
            paddingBottom: TIP_GAP,
            opacity: named >= 0 ? 0 : 1,
          }}
        >
          <ToolTip text={tip.text} at={middle(tipped)} onClose={tip.onClose} />
        </View>
      ) : null}
      <Shell
        onLayout={onLayout}
        above={above}
        material={material}
        glassStyle={glassStyle}
        tintColor={tintColor}
        fallbackColor={fallbackColor}
        interactive={interactive}
      >
        <View
          accessibilityRole={role === 'tab' ? 'tablist' : 'toolbar'}
          accessibilityLabel={accessibilityLabel}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
        >
          {active >= 0 && slot > 0 && !items[active]?.prominent ? (
            <ActivePill index={active} slot={slot} color={colors.primaryContainer} />
          ) : null}
          {items.map((item) => (
            <BarItem
              key={item.id}
              item={item}
              role={item.prominent ? 'button' : role}
              accent={accent}
              name={name}
              focus={roving(item)}
            />
          ))}
        </View>
      </Shell>
      {named >= 0 ? (
        // Screen readers have it as the item's own label.
        <View
          key={name.shown}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={{
            position: 'absolute',
            left: PADDING,
            right: PADDING,
            bottom: FLOATING_BAR_HEIGHT + TIP_GAP,
          }}
        >
          <ToolTip text={items[named]?.label ?? ''} at={middle(named)} />
        </View>
      ) : null}
    </View>
  );
}

/** Glass on iOS; elsewhere a surface that its shadow holds off the page, without an outline. */
function Shell({
  above,
  children,
  onLayout,
  material,
  fallbackColor,
  ...glass
}: MaterialOptions & {
  above?: React.ReactNode;
  children: React.ReactNode;
  onLayout?: ViewProps['onLayout'];
}) {
  const ios = useIsolinePlatform() === 'ios';
  const colors = useThemeColors();
  const { scheme } = useIsolineTheme();
  const shadow = useFloatingShadow();
  // White on a tinted page; in the dark a step lighter than the cards under it.
  const ground =
    fallbackColor ??
    (scheme === 'light' ? colors.surfaceContainerLowest : colors.surfaceContainerHigh);
  const shape = { width: '100%', borderRadius: FLOATING_BAR_HEIGHT / 2 } as const;
  const content = (
    <>
      <Unfold>{above}</Unfold>
      <View
        style={{
          height: FLOATING_BAR_HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: PADDING,
        }}
      >
        {children}
      </View>
    </>
  );
  return ios && material !== 'solid' ? (
    <Surface
      {...glass}
      material={material}
      fallbackColor={ground}
      onLayout={onLayout}
      style={shape}
    >
      {content}
    </Surface>
  ) : (
    <View onLayout={onLayout} style={[shape, shadow, { backgroundColor: ground }]}>
      {content}
    </View>
  );
}

/** The soft pill under the one in use, moving there on a spring. */
function ActivePill({ index, slot, color }: { index: number; slot: number; color: string }) {
  const { spatial } = useMotion();
  const web = Platform.OS === 'web';
  const width = Math.min(slot, PILL_MAX);
  const x = (I18nManager.isRTL ? -1 : 1) * (index * slot + (slot - width) / 2);
  const place = useSharedValue(x);
  React.useEffect(() => {
    place.value = withSpring(x, spatial.default);
  }, [place, spatial, x]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateX: place.value }] }));
  const Pill = (web ? View : Animated.View) as typeof Animated.View;
  return (
    <Pill
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          start: 0,
          width,
          height: ITEM_HEIGHT,
          borderRadius: ITEM_HEIGHT / 2,
          backgroundColor: color,
        },
        web ? { transform: [{ translateX: x }] } : motion,
      ]}
    />
  );
}

function BarItem({
  item,
  role,
  accent,
  name,
  focus,
}: {
  item: FloatingBarItem;
  role: 'button' | 'tab';
  accent: 'primary' | 'tertiary';
  name: ReturnType<typeof useShownName>;
  focus: ReturnType<ReturnType<typeof useRovingFocus>>;
}) {
  const colors = useThemeColors();
  const ripple = useRipple();
  const { selectionHaptic, impactHaptic } = useHaptics();
  const squish = useSquish();
  const web = Platform.OS === 'web';
  const Box = (web ? View : Animated.View) as typeof Animated.View;
  const { icon: Icon, active = false, badge = 0, prominent = false, disabled = false } = item;
  const fill = accent === 'tertiary' ? colors.tertiary : colors.primary;
  const onFill = accent === 'tertiary' ? colors.onTertiary : colors.onPrimary;
  const ink = prominent ? onFill : active ? colors.onPrimaryContainer : colors.onSurfaceVariant;
  const press = () => {
    if (prominent) impactHaptic('light');
    // Picking the tab one is on already changes nothing to feel.
    else if (role !== 'tab' || !active) selectionHaptic();
    // Picked, it needs no name, and what it unfolds stands where the name would.
    name.hide(item.id);
    item.onPress();
  };
  return (
    <Box style={[{ flex: 1 }, web ? undefined : squish.style]}>
      <Pressable
        disabled={disabled}
        onPress={press}
        onPressIn={squish.handlers.onPressIn}
        onPressOut={() => {
          squish.handlers.onPressOut();
          name.letGo(item.id);
        }}
        onLongPress={
          item.onLongPress ??
          (() => {
            selectionHaptic();
            name.hold(item.id);
          })
        }
        {...(web ? { ...focus(press, role), ...name.pointer(item.id) } : null)}
        android_ripple={{
          color: prominent ? ripple.onTonal : ripple.onNeutral,
          borderless: true,
          radius: ITEM_HEIGHT / 2,
        }}
        accessibilityRole={role}
        accessibilityLabel={badge > 0 ? `${item.label}, ${badge}` : item.label}
        accessibilityState={{
          disabled,
          ...(role === 'tab' || item.active !== undefined ? { selected: active } : null),
          ...(item.expanded === undefined ? null : { expanded: item.expanded }),
        }}
        style={{
          height: ITEM_HEIGHT,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: ITEM_HEIGHT / 2,
          opacity: disabled ? 0.4 : 1,
        }}
      >
        <View
          style={
            prominent
              ? {
                  width: ITEM_HEIGHT,
                  height: ITEM_HEIGHT,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: ITEM_HEIGHT / 2,
                  backgroundColor: fill,
                }
              : undefined
          }
        >
          <Icon size={26} color={ink} {...(active ? { fill: ink } : null)} />
          {badge > 0 ? (
            <View
              style={{
                position: 'absolute',
                bottom: -6,
                end: -8,
                height: 18,
                minWidth: 18,
                paddingHorizontal: 4,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 9,
                backgroundColor: fill,
              }}
            >
              <Text
                maxFontSizeMultiplier={1.1}
                style={{ fontSize: 11, lineHeight: 14, fontWeight: '700', color: onFill }}
              >
                {badge > 99 ? '99+' : badge}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    </Box>
  );
}

/** Whose name shows: the one held and for a moment after; in a browser, hovered or focused. */
function useShownName() {
  const [shown, setShown] = React.useState<string | null>(null);
  const hiding = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(hiding.current), []);
  const held = React.useRef(false);
  const show = (id: string, byHold = false) => {
    clearTimeout(hiding.current);
    held.current = byHold;
    setShown(id);
  };
  const hide = (id: string) => setShown((now) => (now === id ? null : now));
  return {
    shown,
    hide,
    hold: (id: string) => show(id, true),
    letGo: (id: string) => {
      if (shown !== id || !held.current) return;
      clearTimeout(hiding.current);
      hiding.current = setTimeout(() => hide(id), NAME_STAYS_MS);
    },
    pointer: (id: string) => ({
      onHoverIn: () => show(id),
      onHoverOut: () => hide(id),
      // A click focuses too, but only the keyboard needs telling where it is.
      onFocus: (event: unknown) => {
        if (focusIsVisible(event)) show(id);
      },
      onBlur: () => hide(id),
    }),
  };
}

/** The browser's own answer; React Native's event type does not know the element. */
function focusIsVisible(event: unknown): boolean {
  const { target } = event as { target?: { matches?: (selector: string) => boolean } };
  return target?.matches?.(':focus-visible') ?? false;
}

type PressableRef = React.ComponentRef<typeof Pressable>;
type KeyDown = NonNullable<React.ComponentProps<typeof Pressable>['onKeyDown']>;

/**
 * In a browser the bar is one stop for Tab, and the arrow keys, Home and End move
 * between its items. They only move: Enter and Space pick one, so passing over a
 * page does not open it.
 */
function useRovingFocus(items: readonly FloatingBarItem[]) {
  const refs = React.useRef<Record<string, PressableRef | null>>({});
  const [last, setLast] = React.useState<string | null>(null);
  const enabled = items.filter((item) => !item.disabled);
  const stop =
    enabled.find((item) => item.id === last) ??
    enabled.find((item) => item.active) ??
    enabled[0];
  return (item: FloatingBarItem) => (press: () => void, role: 'button' | 'tab') => ({
    ref: (node: PressableRef | null) => {
      refs.current[item.id] = node;
    },
    tabIndex: item.id === stop?.id ? (0 as const) : (-1 as const),
    onKeyDown: (event: Parameters<KeyDown>[0]) => {
      const { key } = event.nativeEvent;
      if (key === ' ' && role === 'tab') {
        event.preventDefault();
        press();
        return;
      }
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
      event.preventDefault();
      const at = enabled.findIndex((other) => other.id === item.id);
      const step = (key === 'ArrowRight' ? 1 : -1) * (I18nManager.isRTL ? -1 : 1);
      const next =
        key === 'Home'
          ? enabled[0]
          : key === 'End'
            ? enabled[enabled.length - 1]
            : enabled[(at + step + enabled.length) % enabled.length];
      if (!next) return;
      setLast(next.id);
      refs.current[next.id]?.focus();
    },
  });
}
