import { useSyncExternalStore } from "react";
import { getSetting } from "./Settings";
import fullModListRaw from "../fullList(May 19 2025).json";

type ModInfo = {
  modName: string;
  manualUrl: string;
};

const MOD_LIST_URL = "https://ktane.timwi.de/json/raw";
const MOD_LIST_CACHE_KEY = "KTyNE:modList";

type RawModule = {
  ModuleID: string;
  Name: string;
  FileName?: string;
  Sheets?: string[];
  /** The module's symbol on the repository's periodic table (e.g. "Btrs") */
  Symbol?: string;
  /** What the repository sorts the module by, if it's not the default (see getDefaultSortKey) */
  SortKey?: string;
};

type ModListCache = {
  fetchedAt: number;
  /** Module name -> its HTML manual URLs (the first is the default) */
  manuals: Record<string, string[]>;
  /** Module ID (as used by missions) -> module name */
  moduleIds: Record<string, string>;
  /** Module name -> its periodic table symbol (missing from lists cached by older versions) */
  symbols?: Record<string, string>;
  /** Module name -> its manuals' file name, where that's different (missing from lists cached by older versions) */
  fileNames?: Record<string, string>;
  /** Module name -> its sort key, where it's not the default (missing from lists cached by older versions) */
  sortKeys?: Record<string, string>;
};

/** The repository's sort key for a module without one, e.g. "BUTTON" for "The Button" (matches its main page). */
const getDefaultSortKey = (modName: string) =>
  modName.replace(/^The |[^-a-zA-Z0-9 ]/gi, "").toUpperCase();

/** Builds the manual list from the repository's raw JSON (the same URLs the repository links to). */
const parseRawModList = (raw: { KtaneModules: RawModule[] }): ModListCache => {
  const manuals: Record<string, string[]> = {};
  const moduleIds: Record<string, string> = {};
  const symbols: Record<string, string> = {};
  const fileNames: Record<string, string> = {};
  const sortKeys: Record<string, string> = {};
  for (const module of raw.KtaneModules) {
    const fileName = module.FileName || module.Name;
    // Each sheet is "<suffix>|<file type>|..." e.g. " translated (Français — Piles)|html|1"
    const urls = (module.Sheets ?? [])
      .map((sheet) => sheet.split("|"))
      .filter(([, type]) => type === "html")
      .map(
        ([suffix]) =>
          `https://ktane.timwi.de/HTML/${encodeURIComponent(fileName + suffix)}.html`
      );
    if (urls.length === 0) continue;
    manuals[module.Name] = urls;
    moduleIds[module.ModuleID] = module.Name;
    if (module.Symbol) symbols[module.Name] = module.Symbol;
    if (fileName !== module.Name) fileNames[module.Name] = fileName;
    if (module.SortKey && module.SortKey !== getDefaultSortKey(module.Name))
      sortKeys[module.Name] = module.SortKey;
  }
  return { fetchedAt: Date.now(), manuals, moduleIds, symbols, fileNames, sortKeys };
};

const loadCachedModList = (): ModListCache | null => {
  try {
    const cached = JSON.parse(localStorage.getItem(MOD_LIST_CACHE_KEY) ?? "null");
    if (cached?.manuals && cached?.moduleIds) return cached;
  } catch {
    // Ignore a corrupt cache
  }
  return null;
};

// Until the latest list loads, use the last fetched list (or the bundled one)
const cachedModList = loadCachedModList();
let fullModList: Map<string, string[]> = new Map(
  Object.entries(cachedModList?.manuals ?? fullModListRaw)
);
let moduleIdToName: Map<string, string> | null = cachedModList
  ? new Map(Object.entries(cachedModList.moduleIds))
  : null;
let modSymbols = new Map(Object.entries(cachedModList?.symbols ?? {}));
let modFileNames = new Map(Object.entries(cachedModList?.fileNames ?? {}));
let modSortKeys = new Map(Object.entries(cachedModList?.sortKeys ?? {}));

const getSortKey = (modName: string) =>
  (modSortKeys.get(modName) ?? getDefaultSortKey(modName)).toLowerCase();

/** Sorts module names like the repository does (by sort key, so "The Button" is under B). */
export const sortModNames = (modNames: string[]) =>
  modNames
    .map((modName) => ({ modName, key: getSortKey(modName) }))
    .sort((a, b) =>
      a.key < b.key ? -1 : a.key > b.key ? 1 : a.modName < b.modName ? -1 : a.modName > b.modName ? 1 : 0
    )
    .map(({ modName }) => modName);

let sortedModNames = sortModNames(Array.from(fullModList.keys()));
const modListListeners = new Set<() => void>();

let modListRequest: Promise<void> | null = null;
/** Fetches the latest manuals from the repository (once per page load). */
const refreshModList = () => {
  modListRequest ??= fetch(MOD_LIST_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((raw) => {
      const modList = parseRawModList(raw);
      fullModList = new Map(Object.entries(modList.manuals));
      moduleIdToName = new Map(Object.entries(modList.moduleIds));
      modSymbols = new Map(Object.entries(modList.symbols ?? {}));
      modFileNames = new Map(Object.entries(modList.fileNames ?? {}));
      modSortKeys = new Map(Object.entries(modList.sortKeys ?? {}));
      sortedModNames = sortModNames(Array.from(fullModList.keys()));
      modListListeners.forEach((listener) => listener());
      try {
        localStorage.setItem(MOD_LIST_CACHE_KEY, JSON.stringify(modList));
      } catch (error) {
        console.warn("Couldn't cache the mod list", error);
      }
    })
    .catch((error) => {
      console.warn("Couldn't fetch the latest mod list", error);
      // Allow a later retry
      modListRequest = null;
    });
  return modListRequest;
};

const subscribeToModList = (listener: () => void) => {
  modListListeners.add(listener);
  return () => modListListeners.delete(listener);
};

/** The sorted names of every module with a manual; updates when the latest list loads. */
const useModList = () =>
  useSyncExternalStore(subscribeToModList, () => sortedModNames);

/** Maps a module ID (as used by missions) to its name, fetching the mod list if needed. */
const getModuleIdToName = async (): Promise<Map<string, string>> => {
  if (!moduleIdToName) await refreshModList();
  if (!moduleIdToName) throw new Error("Couldn't load the mod list");
  return moduleIdToName;
};

/** The repository's own setting: module name -> its preferred manual's sheet, e.g. "optimized (Timwi) (HTML)". */
const PREFERRED_MANUALS_KEY = "preferredManuals";
const MANUAL_URL_PREFIX = "https://ktane.timwi.de/HTML/";

const readPreferredManuals = (): Record<string, string> => {
  try {
    const value = JSON.parse(localStorage.getItem(PREFERRED_MANUALS_KEY) ?? "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {
    // Ignore a corrupt value, like the repository does
  }
  return {};
};

/**
 * The repository's name for a module's manual, without the module name, e.g. "(HTML)" for the
 * original or "optimized (Timwi) (HTML)" (what the repository stores as a preferred manual).
 */
const getManualSheetName = (modName: string, manualUrl: string) => {
  if (!manualUrl.startsWith(MANUAL_URL_PREFIX)) return undefined;
  let fileName;
  try {
    fileName = decodeURIComponent(manualUrl.slice(MANUAL_URL_PREFIX.length));
  } catch {
    return undefined;
  }
  const prefix = modFileNames.get(modName) ?? modName;
  if (!fileName.startsWith(prefix) || !fileName.endsWith(".html")) return undefined;
  const suffix = fileName.slice(prefix.length, -".html".length);
  return `${suffix} (HTML)`.trimStart();
};

/** The module's manual as the repository picks it when there's no preferred manual: its original manual. */
const getRepoDefaultUrl = (modName: string, manuals: string[]) =>
  manuals.find((url) => getManualSheetName(modName, url) === "(HTML)") ?? manuals[0];

/** The module's preferred manual from the repository's settings, if it's an HTML manual that still exists. */
const getPreferredManualUrl = (modName: string): string | undefined => {
  const sheet = readPreferredManuals()[modName];
  if (!sheet) return undefined;
  return fullModList
    .get(modName)
    ?.find((url) => getManualSheetName(modName, url) === sheet);
};

/** Makes the manual the module's preferred manual, shared with the repository's own setting. */
const setPreferredManualUrl = (modName: string, manualUrl: string) => {
  const sheet = getManualSheetName(modName, manualUrl);
  if (!sheet) return;
  const preferredManuals = readPreferredManuals();
  const manuals = fullModList.get(modName) ?? [];
  // The repository removes preferences for its default manual, so do the same
  if (manuals.length > 0 && getRepoDefaultUrl(modName, manuals) === manualUrl)
    delete preferredManuals[modName];
  else preferredManuals[modName] = sheet;
  localStorage.setItem(PREFERRED_MANUALS_KEY, JSON.stringify(preferredManuals));
};

// Earlier versions kept their own default manuals (as URLs); move them into the repository's setting
const migrateDefaultManuals = () => {
  const OLD_KEY = "KTyNE:defaultManuals";
  const oldDefaults = localStorage.getItem(OLD_KEY);
  if (oldDefaults === null) return;
  try {
    const preferredManuals = readPreferredManuals();
    for (const [modName, url] of Object.entries(
      JSON.parse(oldDefaults) as Record<string, string>
    )) {
      const sheet = getManualSheetName(modName, url);
      if (sheet && !(modName in preferredManuals)) preferredManuals[modName] = sheet;
    }
    localStorage.setItem(PREFERRED_MANUALS_KEY, JSON.stringify(preferredManuals));
  } catch {
    // Drop a corrupt list
  }
  localStorage.removeItem(OLD_KEY);
};
migrateDefaultManuals();

/** Manuals that aren't translations (the originals) are treated as English. */
const ENGLISH = "English";

/** The language of a repository manual, from its sheet name, e.g. "… translated (Français — Piles) …". */
const getManualLanguage = (manualUrl: string) => {
  let fileName = manualUrl;
  try {
    fileName = decodeURIComponent(manualUrl);
  } catch {
    // Use the URL as it is
  }
  const match = fileName.match(/ translated(?: full)? \(([^—)]+?)(?: —|\))/);
  return match ? match[1].trim() : ENGLISH;
};

/** The languages manuals are available in, most common first (English first). */
const getManualLanguages = () => {
  const counts = new Map<string, number>();
  for (const manuals of fullModList.values())
    for (const manual of manuals) {
      const language = getManualLanguage(manual);
      counts.set(language, (counts.get(language) ?? 0) + 1);
    }
  counts.delete(ENGLISH);
  return [ENGLISH, ...[...counts].sort((a, b) => b[1] - a[1]).map(([language]) => language)];
};

/**
 * The manuals for a module. With a manual language setting, only those in that language
 * (or in English, if there aren't any).
 */
const getAlternateManualList = (modName: string) =>
  getManualsInLanguage(fullModList.get(modName) || []);

const getManualsInLanguage = (manuals: string[]) => {
  const language = getSetting("manualLanguage");
  if (!language) return manuals;
  const inLanguage = manuals.filter(
    (manual) => getManualLanguage(manual) === language
  );
  if (inLanguage.length > 0) return inLanguage;
  const inEnglish = manuals.filter(
    (manual) => getManualLanguage(manual) === ENGLISH
  );
  return inEnglish.length > 0 ? inEnglish : manuals;
};

/**
 * The manual to open for a module: its preferred manual (shared with the repository), else one in
 * the manual language setting's language, else the repository's default.
 */
const getManualUrl = (modName: string): string => {
  const preferred = getPreferredManualUrl(modName);
  if (preferred) return preferred;

  const manuals = fullModList.get(modName);
  if (manuals && manuals.length > 0)
    return getSetting("manualLanguage")
      ? getManualsInLanguage(manuals)[0]
      : getRepoDefaultUrl(modName, manuals);

  return "https://ktane.timwi.de/";
};

const parseAlternativeManualName = (text: string) => {
  if (!text.includes(MANUAL_URL_PREFIX)) return text;
  return decodeURIComponent(text).replace(MANUAL_URL_PREFIX, "").replace(".html", "");
};

/** The module's symbol on the repository's periodic table, if it has one. */
const getModSymbol = (modName: string) => modSymbols.get(modName);

/** The query is a module's periodic table symbol (e.g. "Btrs"), ignoring case. */
const matchesSymbol = (modName: string, query: string) =>
  query !== "" && getModSymbol(modName)?.toLowerCase() === query;

const getBestMatchIndex = (list: string[], queryTerm: string) => {
  const lowerCaseList = list.map((item) =>
    item.toLowerCase().replace("’", "'")
  );
  const query = queryTerm.toLowerCase().trim();

  if (lowerCaseList.includes(query)) return lowerCaseList.indexOf(query);
  const symbolMatch = list.findIndex((item) => matchesSymbol(item, query));
  if (symbolMatch !== -1) return symbolMatch;
  const startsWithQuery = lowerCaseList.find((item) => item.startsWith(query));
  if (startsWithQuery) return lowerCaseList.indexOf(startsWithQuery);
  return 0;
};

const getFilteredMods = (
  list: string[],
  queryTerm: string,
  sorted: boolean = false
) => {
  let finalList;
  if (list.length < 2) return list;
  if (queryTerm === "") finalList = [...list];
  else
    finalList = list.filter(
      (mod) =>
        mod.toLowerCase().includes(queryTerm.toLowerCase()) ||
        mod.toLowerCase().replace("’", "'").includes(queryTerm.toLowerCase()) ||
        mod.replace("❖", "nonverbal simon").includes(queryTerm.toLowerCase()) ||
        mod.replace("×", "x").includes(queryTerm.toLowerCase()) ||
        mod
          .replace("ƎNA Cipher", "ena cipher")
          .includes(queryTerm.toLowerCase()) ||
        matchesSymbol(mod, queryTerm.toLowerCase().trim())
    );
  return sorted ? sortModNames(finalList) : finalList;
};

export {
  setPreferredManualUrl,
  getManualUrl,
  parseAlternativeManualName,
  getBestMatchIndex,
  getManualLanguages,
  getModSymbol,
  getModuleIdToName,
  refreshModList,
  useModList,
  getAlternateManualList,
  getFilteredMods,
};
export type { ModInfo };
