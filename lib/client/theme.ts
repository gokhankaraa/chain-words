export type Theme = "system" | "light" | "dark";

export const THEME_KEY = "kz:theme";
export const THEME_EVENT = "kz:theme";

/** <head> içinde, React'ten önce çalışır: koyu tema sınıfı ilk boyamadan önce uygulanır. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export function readTheme(): Theme {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export const systemDark = () => matchMedia("(prefers-color-scheme: dark)").matches;

/** Seçili temayı <html> sınıfına yansıtır (kaydetmeden). */
export function syncThemeClass(theme: Theme = readTheme()) {
  const dark = theme === "dark" || (theme === "system" && systemDark());
  document.documentElement.classList.toggle("dark", dark);
}

export function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {}
  syncThemeClass(theme);
  window.dispatchEvent(new Event(THEME_EVENT));
}
