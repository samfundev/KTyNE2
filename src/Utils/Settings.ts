import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const ALPHABET_ENCODINGS = [
  "decimal",
  "binary",
  "morse",
  "braille",
  "maritimeFlags",
  "semaphore",
  "pigpen",
  "sga",
  "lombax",
  "zoni",
] as const;
type AlphabetEncoding = (typeof ALPHABET_ENCODINGS)[number];

/** Every setting, with its default value. */
const SETTING_DEFAULTS = {
  pageCloseConfirmation: false,
  theme: "light" as Theme,
  /** The Edgework dialog shows one text field rather than the full form. */
  edgeworkSingleField: false,
  /** Warn before opening a manual that isn't allowed in the Challenge Bomb Site (off while the repository shows them). */
  cbsWarnings: false,
  /** Clicking a manual in the search list opens a new tab, rather than a preview tab the next one replaces. */
  alwaysOpenNewTab: false,
  /** The ways the Alphabet tool shows each letter (besides the letter itself). */
  alphabetEncodings: ["decimal"] as AlphabetEncoding[],
  /** The Alphabet tool numbers letters from 0 rather than 1. */
  alphabetIndexByZero: false,
  /** Show modules' periodic table symbols in the search list (off while the repository hides them). */
  showSymbols: false,
  /** The rule seed manuals are shown with (1 is the game's normal rules). */
  ruleSeed: 1,
  /** Only offer manuals in this language (or English, if a module has none); "" for every language. */
  manualLanguage: "",
  /** The Timer tool's timers are also shown in the menu bar. */
  timerInMenuBar: false,
  /** The Counter tool's counters are also shown in the menu bar. */
  counterInMenuBar: false,
};

type Settings = typeof SETTING_DEFAULTS;
type SettingId = keyof Settings;

const storageKey = (id: SettingId) => `KTyNE:setting-${id}`;

/** The repository's default display options (its `display` setting), used until they're changed there. */
const REPO_DEFAULT_DISPLAY = ["author", "type", "difficulty", "description", "tags", "published", "twitch", "souvenir", "rule-seed", "restricted-manuals"];

const readRepoDisplay = (): string[] => {
  try {
    const display = JSON.parse(localStorage.getItem("display") ?? "null");
    if (Array.isArray(display)) return display;
  } catch {
    // Use the default for a corrupt value, like the repository does
  }
  return REPO_DEFAULT_DISPLAY;
};

/** Rule seeds are whole numbers from 1 (the repository's seed field doesn't go above 2³¹ − 1). */
const isValidRuleSeed = (seed: number) =>
  Number.isInteger(seed) && seed >= 1 && seed <= 2 ** 31 - 1;

/** Turns one of the repository's display options on or off. */
const setRepoDisplayOption = (option: string, on: boolean) => {
  const display = readRepoDisplay().filter((shown) => shown !== option);
  if (on) display.push(option);
  localStorage.setItem("display", JSON.stringify(display));
};

type RepoSetting<T> = { key: string; read: () => T; write: (value: T) => void };

/** Settings shared with the repository (KTyNE is hosted on the same site, so they're in the same storage). */
const REPO_SETTINGS: { [K in SettingId]?: RepoSetting<Settings[K]> } = {
  // The repository's "theme" is "dark", or missing for its light theme
  theme: {
    key: "theme",
    read: () => (localStorage.getItem("theme") === "dark" ? "dark" : "light"),
    write: (value) =>
      value === "dark"
        ? localStorage.setItem("theme", "dark")
        : localStorage.removeItem("theme"),
  },
  // The repository keeps its rule seed as a number (and treats anything else as 1)
  ruleSeed: {
    key: "ruleseed",
    read: () => {
      const seed = Number(localStorage.getItem("ruleseed"));
      return isValidRuleSeed(seed) ? seed : 1;
    },
    write: (value) => localStorage.setItem("ruleseed", String(value)),
  },
  // Hiding "CBS-restricted manuals" on the repository means you're avoiding them, so warn about them
  cbsWarnings: {
    key: "display",
    read: () => !readRepoDisplay().includes("restricted-manuals"),
    write: (value) => setRepoDisplayOption("restricted-manuals", !value),
  },
  // The repository's display option for periodic table symbols
  showSymbols: {
    key: "display",
    read: () => readRepoDisplay().includes("symbol"),
    write: (value) => setRepoDisplayOption("symbol", value),
  },
};

const readSetting = <K extends SettingId>(id: K): Settings[K] => {
  const repoSetting = REPO_SETTINGS[id] as RepoSetting<Settings[K]> | undefined;
  if (repoSetting) return repoSetting.read();
  try {
    const raw = localStorage.getItem(storageKey(id));
    if (raw !== null) {
      const value = JSON.parse(raw);
      if (typeof value === typeof SETTING_DEFAULTS[id]) return value;
    }
  } catch {
    // Fall back to the default for a corrupt value
  }
  return SETTING_DEFAULTS[id];
};

const cache = new Map<SettingId, unknown>();
const listeners = new Set<() => void>();

const getSetting = <K extends SettingId>(id: K): Settings[K] => {
  if (!cache.has(id)) cache.set(id, readSetting(id));
  return cache.get(id) as Settings[K];
};

const setSetting = <K extends SettingId>(id: K, value: Settings[K]) => {
  const repoSetting = REPO_SETTINGS[id] as RepoSetting<Settings[K]> | undefined;
  if (repoSetting) repoSetting.write(value);
  else localStorage.setItem(storageKey(id), JSON.stringify(value));
  cache.set(id, value);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// Settings changed in another tab
window.addEventListener("storage", (event) => {
  const repoKeys = Object.values(REPO_SETTINGS).map((setting) => setting.key);
  if (
    event.key !== null &&
    !event.key.startsWith("KTyNE:setting-") &&
    !repoKeys.includes(event.key)
  )
    return;
  cache.clear();
  listeners.forEach((listener) => listener());
});

/** A setting's value, which re-renders the component when it changes. */
const useSetting = <K extends SettingId>(id: K): Settings[K] =>
  useSyncExternalStore(subscribe, () => getSetting(id));

export { ALPHABET_ENCODINGS, getSetting, setSetting, useSetting, isValidRuleSeed };
export type { AlphabetEncoding, SettingId, Settings, Theme };
