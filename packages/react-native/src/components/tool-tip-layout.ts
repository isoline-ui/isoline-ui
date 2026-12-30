/** The bubble's corner, which its point keeps clear of. */
export const TIP_CORNER = 16;
/** The point is a square of this size on its corner, half of it under the bubble. */
export const TIP_POINT = 12;

/**
 * Where a bubble and its point stand along a row, from the row's start. The point
 * stays on what the tip is about; the bubble is centred on it as far as the row
 * has room, and flush with the row's end otherwise.
 */
export function tipLayout(at: number, bubble: number, room: number) {
  const share = Math.min(1, Math.max(0, at));
  const middle = share * room;
  const offset = Math.max(0, Math.min(room - bubble, middle - bubble / 2));
  // On the bubble's straight edge; in the middle of one too short to have any.
  const clear = Math.min(TIP_CORNER + TIP_POINT / 2, bubble / 2);
  const point = Math.max(offset + clear, Math.min(offset + bubble - clear, middle));
  return { offset, point };
}
