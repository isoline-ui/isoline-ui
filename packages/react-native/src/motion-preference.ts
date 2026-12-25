/** A yes/no system setting that can change while the app runs. */
export interface SystemSetting {
  /** What was known when the app started. */
  initial: boolean;
  ask: () => Promise<boolean>;
  listen: (changed: (value: boolean) => void) => void;
}

/**
 * One answer for the whole app, asked for and followed once somebody wants to
 * know. A change that arrives before the first answer is the newer of the two.
 */
export function followSetting({ initial, ask, listen }: SystemSetting) {
  let value = initial;
  let following = false;
  let changed = false;
  const listeners = new Set<() => void>();
  const learn = (next: boolean) => {
    if (next === value) return;
    value = next;
    for (const listener of listeners) listener();
  };
  return {
    get: () => value,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (!following) {
        following = true;
        listen((next) => {
          changed = true;
          learn(next);
        });
        ask().then(
          (answer) => {
            if (!changed) learn(answer);
          },
          () => undefined,
        );
      }
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
