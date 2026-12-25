import * as React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type LinearTransition } from 'react-native-reanimated';

import { cn } from '../utils.ts';

/**
 * Corner radii for one row of a connected group.
 *
 * M3 Expressive draws a group of rows as separate cards that still read as
 * one object: the group's outer corners stay large, and every corner facing a
 * neighbour tightens to the small step.
 */
export function groupRounding(index: number, count: number): string {
  if (count === 1) return 'rounded-3xl';
  if (index === 0) return 'rounded-t-3xl rounded-b-lg';
  if (index === count - 1) return 'rounded-t-lg rounded-b-3xl';
  return 'rounded-lg';
}

export interface ListGroupProps {
  /** One card per child. Falsy children are left out before corners are worked out. */
  children: React.ReactNode;
  /**
   * A Reanimated layout transition, for rows that change height in place: they
   * and the cards below slide instead of jumping. Give the rows stable keys.
   */
  layout?: LinearTransition;
  style?: StyleProp<ViewStyle>;
}

/**
 * A few rows drawn as one connected group of cards: no dividers and no
 * borders, the shape says they belong together.
 *
 * Takes the rows as children rather than as data so a screen can drop one on a
 * condition and still get the rounding right: a hidden row never leaves a
 * flattened corner behind. For a long list use a virtualized list with
 * `groupRounding` and `RowGap`.
 */
export function ListGroup({ children, layout, style }: ListGroupProps) {
  const rows = React.Children.toArray(children).filter(React.isValidElement);
  return (
    <View style={[{ gap: 3 }, style]}>
      {rows.map((row, index) => {
        const className = cn(
          'overflow-hidden bg-surfaceContainerLow',
          groupRounding(index, rows.length),
        );
        const key = row.key ?? index;
        return layout ? (
          <Animated.View key={key} layout={layout} className={className}>
            {row}
          </Animated.View>
        ) : (
          <View key={key} className={className}>
            {row}
          </View>
        );
      })}
    </View>
  );
}
