const STORAGE_KEY = "focus-desk-sessions";
const SETTINGS_KEY = "focus-desk-settings";
const THEME_KEY = "focus-desk-theme";

const DEFAULT_SETTINGS = {
  focusMinutes: 25,
  breakMinutes: 5,
  autoStartBreak: false,
  notifications: true,
};

function getSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    return { ...DEFAULT_SETTINGS, ...saved };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function getModeDurationSeconds(mode) {
  const settings = getSettings();
  const minutes = mode === "focus" ? settings.focusMinutes : settings.breakMinutes;
  return minutes * 60;
}

function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function logSession(type, durationSeconds, label) {
  const sessions = getSessions();
  const entry = {
    id: Date.now(),
    type,
    duration: durationSeconds,
    completedAt: new Date().toISOString(),
  };

  if (type === "focus" && label) {
    entry.label = label;
  }

  sessions.unshift(entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 50)));
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "");
  return theme;
}

function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "");
}
