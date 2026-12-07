import { useCallback, useSyncExternalStore } from "react";
import { readTheme, setTheme, syncThemeClass, systemDark, THEME_EVENT, type Theme } from "./theme";

function subscribe(onChange: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (readTheme() === "system") syncThemeClass("system");
    onChange();
  };
  media.addEventListener("change", onSystem);
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onSystem);
  return () => {
    media.removeEventListener("change", onSystem);
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onSystem);
  };
}

/** "tema:koyu-mu" biçiminde tek bir anlık görüntü; useSyncExternalStore için ilkel değer. */
const snapshot = () => `${readTheme()}:${systemDark() ? "sd" : "sl"}`;
const serverSnapshot = () => "system:sl";

/** Seçili tema ve şu anki gerçek görünüm. Sunucuda ve ilk hidrasyonda "system/açık" döner. */
export function useTheme() {
  const value = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [choice, sys] = value.split(":") as [Theme, "sd" | "sl"];
  const dark = choice === "dark" || (choice === "system" && sys === "sd");
  const toggle = useCallback(() => setTheme(dark ? "light" : "dark"), [dark]);
  return { theme: choice, dark, setTheme, toggle };
}
