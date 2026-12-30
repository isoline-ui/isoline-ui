import * as React from 'react';
import { Platform, View, type ViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { vars } from 'nativewind';

import {
  resolveThemeColors,
  rippleColors,
  elevation,
  floatingShadow,
  type IsolineTheme,
  type ThemeColors,
  type RippleColors,
} from './theme.ts';

import { motionPhysics, type MotionPhysics, type MotionScheme } from './motion.ts';
export type { MotionPhysics, MotionScheme } from './motion.ts';
import type { MaterialOptions } from './material.ts';
export type { MaterialOptions } from './material.ts';
import { resolvePlatform, type IsolinePlatform } from './platform.ts';
export type { IsolinePlatform } from './platform.ts';
export { elevation };
export interface IsolineSurfaceProps extends ViewProps, MaterialOptions {}
export interface IsolineSurfaceGroupProps extends ViewProps {
  spacing?: number;
  gap?: number;
  animate?: boolean;
}
export type { ThemeColors, RippleColors };
export interface IsolineLabels {
  close: string;
  back: string;
  showPassword: string;
  hidePassword: string;
}
export interface IsolineHaptics {
  selectionHaptic: () => void;
  impactHaptic: (style: 'light' | 'medium') => void;
}

const noHaptics: IsolineHaptics = { selectionHaptic: () => {}, impactHaptic: () => {} };

interface UIContext {
  platform: IsolinePlatform;
  surfaceComponent?: React.ComponentType<IsolineSurfaceProps>;
  surfaceGroupComponent?: React.ComponentType<IsolineSurfaceGroupProps>;
  theme: IsolineTheme;
  colors: ThemeColors;
  ripple: RippleColors;
  labels: IsolineLabels;
  haptics: IsolineHaptics;
  motion: MotionPhysics;
}

const Context = React.createContext<UIContext | null>(null);
export interface IsolineProviderProps {
  /** Browser design preview; native devices always follow their OS. */
  platform?: IsolinePlatform;
  /** Supply MaterialSurface from @isoline-ui/native for native/browser glass. */
  surfaceComponent?: React.ComponentType<IsolineSurfaceProps>;
  surfaceGroupComponent?: React.ComponentType<IsolineSurfaceGroupProps>;
  theme: IsolineTheme;
  surface?: React.ComponentType<IsolineSurfaceProps>;
  labels?: Partial<IsolineLabels>;
  haptics?: Partial<IsolineHaptics>;
  /**
   * `expressive` (the default) springs, overshoots a little and gives under the
   * finger. `calm` moves without a bounce, and controls keep their size and
   * shape while pressed. A nested provider inherits it.
   */
  motion?: MotionScheme;
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Supplies component contracts and CSS roles together. Preferences, translation,
 * font loading and native haptic implementations remain in the consuming app.
 * A nested provider inherits labels/haptics/motion; its theme is explicit.
 */
export function IsolineProvider({
  theme,
  platform,
  surface,
  surfaceComponent,
  surfaceGroupComponent,
  labels,
  haptics,
  motion,
  children,
  className,
  style,
}: IsolineProviderProps) {
  const parent = React.useContext(Context);
  const value = React.useMemo<UIContext>(
    () => ({
      theme,
      platform: resolvePlatform(Platform.OS, platform, parent?.platform),
      surfaceComponent: surfaceComponent ?? surface ?? parent?.surfaceComponent,
      surfaceGroupComponent: surfaceGroupComponent ?? parent?.surfaceGroupComponent,
      colors: resolveThemeColors(theme),
      ripple: rippleColors(theme.scheme),
      labels: {
        close: 'Close',
        back: 'Back',
        showPassword: 'Show password',
        hidePassword: 'Hide password',
        ...parent?.labels,
        ...labels,
      },
      haptics: { ...noHaptics, ...parent?.haptics, ...haptics },
      motion: motion ? motionPhysics(motion) : (parent?.motion ?? motionPhysics('expressive')),
    }),
    [
      theme,
      platform,
      surface,
      surfaceComponent,
      surfaceGroupComponent,
      labels,
      haptics,
      motion,
      parent,
    ],
  );

  return (
    <Context.Provider value={value}>
      <View className={className} style={[{ flex: 1 }, vars(theme.tokens), style]}>
        {children}
      </View>
    </Context.Provider>
  );
}

function useUI() {
  const value = React.useContext(Context);
  if (!value) throw new Error('Isoline UI components must be inside IsolineProvider');
  return value;
}
export function useIsolineTheme() {
  return useUI().theme;
}
export function useThemeColors() {
  return useUI().colors;
}
export function useRipple() {
  return useUI().ripple;
}
/** The shadow for an app's own floating views, as Isoline's solid ones wear it. */
export function useFloatingShadow(): ViewStyle {
  return floatingShadow(useUI().theme, Platform.OS, Platform.Version);
}
export function useLabels() {
  return useUI().labels;
}
export function useHaptics() {
  return useUI().haptics;
}

/**
 * The motion the provider was given, for an app's own animated views. Outside a
 * provider it is Expressive's, as the motion hooks can be used on their own.
 */
export function useMotion(): MotionPhysics {
  return React.useContext(Context)?.motion ?? motionPhysics('expressive');
}

export function useIsolinePlatform() {
  return useUI().platform;
}
/** Surface adapter keeps optional Expo/native dependencies out of the UI package. */
export function Surface({
  material = 'auto',
  interactive,
  glassStyle,
  tintColor,
  fallbackColor,
  style,
  ...props
}: IsolineSurfaceProps) {
  const { surfaceComponent: Component, colors } = useUI();
  if (Component)
    return (
      <Component
        material={material}
        interactive={interactive}
        glassStyle={glassStyle}
        tintColor={tintColor}
        fallbackColor={fallbackColor}
        style={style}
        {...props}
      />
    );
  return (
    <View
      {...props}
      style={[{ backgroundColor: fallbackColor ?? colors.surfaceContainer }, style]}
    />
  );
}

export function useSurface() {
  return Surface;
}
/** Reapply CSS variables inside web modal portals, outside the provider DOM node. */
export function ThemeScope({ style, ...props }: ViewProps) {
  const { theme } = useUI();
  return <View {...props} style={[vars(theme.tokens), style]} />;
}

/** Native adapters can merge neighboring glass; solid/web adapters retain layout. */
export function SurfaceGroup({
  spacing,
  gap,
  animate = true,
  style,
  ...props
}: IsolineSurfaceGroupProps) {
  const { surfaceGroupComponent: Component } = useUI();
  return Component ? (
    <Component spacing={spacing} gap={gap} animate={animate} style={style} {...props} />
  ) : (
    <View {...props} style={[gap !== undefined && { gap }, style]} />
  );
}
