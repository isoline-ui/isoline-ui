/** How far (dp) or how fast (dp a second) a finger pushes a snackbar before it is gone. */
const AWAY = 40;
const FLICK = 600;

/** Whether a push that ended like this sends it away: down or to either side, never up. */
export function pushDismisses(push: {
  translationX: number;
  translationY: number;
  velocityX: number;
  velocityY: number;
}): boolean {
  const far = Math.max(Math.abs(push.translationX), push.translationY);
  const fast = Math.max(Math.abs(push.velocityX), push.velocityY);
  return far > AWAY || fast > FLICK;
}
