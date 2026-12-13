type ToolId =
  | "alphabet"
  | "baseConverter"
  | "caesarCipher"
  | "grid"
  | "calculator"
  | "calculatorV2"
  | "timer"
  | "counter";

/** Fields every kind of tab has. */
type TabDataBase = {
  /** The user renamed the tab (so its title isn't reset to the default). */
  renamed?: boolean;
};

type ManualTabData = TabDataBase & {
  kind: "manual";
  manualUrl: string;
  /** Changing this remounts the manual's iframe (used by "Reset all" and "Replace"). */
  reloadKey: string;
  /** Preview tabs are replaced by the next manual previewed in the same tabset (like VS Code). */
  preview?: boolean;
  /** Used to sort the sidebar by open order. */
  openedAt: number;
  /** How much the manual is zoomed (1, or missing, is 100%). */
  zoom?: number;
};

/** Notepads can be opened any number of times (each is its own tab). */
type NotepadTabData = TabDataBase & {
  kind: "notepad";
};

/** Tools (other than notepads) have one tab each. */
type ToolTabData = TabDataBase & {
  kind: "tool";
  tool: ToolId;
};

type KTyNETabData = ManualTabData | NotepadTabData | ToolTabData;

/** A manual tab, as listed in the sidebar. */
type OpenManual = {
  modName: string;
  /** The tab's title (the module name, unless the tab was renamed). */
  title: string;
  manualUrl: string;
  tabId: string;
  preview: boolean;
  selected: boolean;
  openedAt: number;
};

export type {
  KTyNETabData,
  ManualTabData,
  NotepadTabData,
  OpenManual,
  ToolId,
  ToolTabData,
};
