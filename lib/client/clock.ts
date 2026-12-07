import { useCallback, useSyncExternalStore } from "react";

/**
 * Belirli aralıklarla güncellenen "şimdi" (ms). Sunucu ön-render'ında ve hidrasyonda null döner;
 * böylece Date.now() render sırasında sunucuda hiç çağrılmaz.
 */
export function useNow(stepMs: number): number | null {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const timer = setInterval(onChange, Math.max(50, Math.floor(stepMs / 2)));
      const onVisible = () => document.visibilityState === "visible" && onChange();
      document.addEventListener("visibilitychange", onVisible);
      return () => {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", onVisible);
      };
    },
    [stepMs],
  );
  const snapshot = useCallback(() => Math.floor(Date.now() / stepMs) * stepMs, [stepMs]);
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
