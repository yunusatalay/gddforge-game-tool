import { useLayoutEffect, useRef } from "react";

/**
 * A ref that always holds the value from the last render, for callbacks and
 * timers that must not restart when the value changes.
 */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
