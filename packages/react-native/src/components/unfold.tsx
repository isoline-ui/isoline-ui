import * as React from 'react';
import { Platform, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useMotion } from '../provider.tsx';

/**
 * As high as what is in it, on a spring, and nothing where there is nothing. In
 * a bar that stands on its lower edge the bar grows upwards by it, and what is
 * under it stays where it is.
 */
export function Unfold({ children }: { children?: React.ReactNode }) {
  const { spatial } = useMotion();
  const [natural, setNatural] = React.useState(0);
  const open = children !== null && children !== undefined && children !== false;
  const height = useSharedValue(0);
  React.useEffect(() => {
    height.value = withSpring(open ? natural : 0, spatial.default);
  }, [height, natural, open, spatial]);
  const style = useAnimatedStyle(() => ({ height: Math.max(0, height.value) }));
  if (Platform.OS === 'web') return open ? <View>{children}</View> : null;
  return (
    <Animated.View style={[{ width: '100%', overflow: 'hidden' }, style]}>
      {open ? (
        <View
          style={{ position: 'absolute', left: 0, right: 0, top: 0 }}
          onLayout={(event) => setNatural(event.nativeEvent.layout.height)}
        >
          {children}
        </View>
      ) : null}
    </Animated.View>
  );
}
