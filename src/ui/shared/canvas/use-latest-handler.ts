// The canvas's stable handlers.

import { useCallback, useEffect, useRef } from "react";

export function useLatestHandler<A extends unknown[], R>(
  handler: ((...args: A) => R) | undefined,
): ((...args: A) => R | undefined) | undefined {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  const stable = useCallback((...args: A) => latest.current?.(...args), []);
  return handler === undefined ? undefined : stable;
}
