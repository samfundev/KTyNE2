import {
  normalizeWorkspaceModel,
  TabNode,
  TabsetNode,
  WorkspaceImperativeHandle,
  WorkspaceModel,
  WorkspaceModelInput,
  WorkspaceNode,
} from "react-resizable-panels";
import { KTyNETabData, ManualTabData, OpenManual, ToolId } from "./Types";
import { isToolId, TOOLS } from "./Tools";

type KTyNEWorkspaceModel = WorkspaceModel<KTyNETabData>;
type KTyNETabNode = TabNode<KTyNETabData>;
type KTyNETabsetNode = TabsetNode<KTyNETabData>;

const WORKSPACE_STORAGE_KEY = "KTyNE:workspace";
/** Saved by versions before the workspace layout; migrated on first load. */
const LEGACY_OPEN_MANUALS_STORAGE_KEY = "KTyNE:openManuals";

/** The tabset manuals open in by default. It's kept (showing a placeholder) when it has no tabs. */
const MANUALS_TABSET_ID = "manuals";
const MANUAL_TAB_PREFIX = "manual:";

const manualTabId = (modName: string) => `${MANUAL_TAB_PREFIX}${modName}`;
/** The module name of a manual tab (its title may have been renamed). */
const manualTabModName = (tabId: string) =>
  tabId.slice(MANUAL_TAB_PREFIX.length);

const isManualTab = (
  tab: KTyNETabNode
): tab is TabNode<ManualTabData> & { title: string } =>
  tab.data.kind === "manual";

const createManualTab = (
  modName: string,
  manualUrl: string,
  preview: boolean
): TabNode<ManualTabData> => ({
  id: manualTabId(modName),
  title: modName,
  data: {
    kind: "manual",
    manualUrl,
    reloadKey: crypto.randomUUID(),
    preview: preview || undefined,
    openedAt: Date.now(),
  },
});

const NOTEPAD_TITLE_PREFIX = "Notes ";

const createNotepadTab = (title: string): TabNode<KTyNETabData> => ({
  id: `notepad:${crypto.randomUUID()}`,
  title,
  data: { kind: "notepad" },
});

const toolTabId = (tool: ToolId) => `tool:${tool}`;
/** All tabsets: those in the layout (in order), followed by floating tabsets. */
const getTabsets = (model: KTyNEWorkspaceModel): KTyNETabsetNode[] => {
  const tabsets: KTyNETabsetNode[] = [];
  const visit = (node: WorkspaceNode<KTyNETabData>) => {
    if (node.type === "tabset") tabsets.push(node);
    else node.children.forEach(visit);
  };
  visit(model.root);
  return tabsets.concat(model.floating ?? []);
};

/** The main manuals tabset can't be collapsed (it's where manuals open); every other docked tabset can. */
const shouldBeCollapsible = (tabsetId: string) => tabsetId !== MANUALS_TABSET_ID;

/** Docked tabsets whose collapsibility needs fixing (e.g. ones created by dragging a tab to a new spot). */
const getNonCollapsibleTabsetIds = (model: KTyNEWorkspaceModel) => {
  const ids: string[] = [];
  const visit = (node: WorkspaceNode<KTyNETabData>) => {
    if (node.type !== "tabset") node.children.forEach(visit);
    else if (!node.collapsible && shouldBeCollapsible(node.id)) ids.push(node.id);
  };
  visit(model.root);
  return ids;
};

/** Makes every docked tabset collapsible (floating tabsets always are), except the main manuals tabset. */
const makeTabsetsCollapsible = (
  model: KTyNEWorkspaceModel
): KTyNEWorkspaceModel => {
  const visit = (
    node: WorkspaceNode<KTyNETabData>
  ): WorkspaceNode<KTyNETabData> =>
    node.type === "tabset"
      ? shouldBeCollapsible(node.id)
        ? { ...node, collapsible: true }
        : { ...node, collapsible: false, collapsed: false }
      : { ...node, children: node.children.map(visit) };
  return { ...model, root: visit(model.root) };
};

const findTab = (model: KTyNEWorkspaceModel, tabId: string) => {
  for (const tabset of getTabsets(model)) {
    const tab = tabset.tabs.find((tab) => tab.id === tabId);
    if (tab) return { tab, tabset };
  }
  return undefined;
};

const getManualTabs = (model: KTyNEWorkspaceModel) =>
  getTabsets(model).flatMap((tabset) => tabset.tabs.filter(isManualTab));

const getOpenManuals = (model: KTyNEWorkspaceModel): OpenManual[] =>
  getTabsets(model).flatMap((tabset) =>
    tabset.tabs.filter(isManualTab).map((tab) => ({
      modName: manualTabModName(tab.id),
      title: tab.title,
      manualUrl: tab.data.manualUrl,
      tabId: tab.id,
      preview: !!tab.data.preview,
      selected: tabset.selectedId === tab.id,
      openedAt: tab.data.openedAt,
    }))
  );

/**
 * The tabset a newly opened manual goes into: the active tabset if it holds manuals
 * (like VS Code's active editor group), otherwise the main manuals tabset.
 */
const pickManualTabset = (
  model: KTyNEWorkspaceModel,
  activeTabsetId: string | undefined
): KTyNETabsetNode => {
  const tabsets = getTabsets(model);
  const holdsManuals = (tabset: KTyNETabsetNode) =>
    tabset.id === MANUALS_TABSET_ID || tabset.tabs.some(isManualTab);

  const active = tabsets.find((tabset) => tabset.id === activeTabsetId);
  if (active && holdsManuals(active)) return active;

  return tabsets.find(holdsManuals) ?? tabsets[0];
};

const loadLegacyManualTabs = (): TabNode<ManualTabData>[] => {
  try {
    const raw = localStorage.getItem(LEGACY_OPEN_MANUALS_STORAGE_KEY);
    if (!raw) return [];
    const legacy = JSON.parse(raw) as Record<string, { manualUrl?: unknown }>;
    return Object.entries(legacy)
      .filter(([, value]) => typeof value?.manualUrl === "string")
      .map(([modName, value], i) => {
        const tab = createManualTab(modName, value.manualUrl as string, false);
        tab.data.openedAt += i; // keep the old open order
        return tab;
      });
  } catch {
    return [];
  }
};

const createDefaultModel = (
  manualTabs: TabNode<KTyNETabData>[]
): WorkspaceModelInput<KTyNETabData> => ({
  version: 1,
  root: {
    type: "split",
    orientation: "horizontal",
    children: [
      {
        type: "tabset",
        id: MANUALS_TABSET_ID,
        size: 55,
        minWidth: "300px",
        keepWhenEmpty: true,
        selectedId: manualTabs[0]?.id,
        tabs: manualTabs,
      },
      {
        type: "split",
        orientation: "vertical",
        size: 45,
        children: [
          {
            type: "split",
            orientation: "horizontal",
            size: 75,
            children: [
              {
                type: "tabset",
                id: "notes-top-left",
                tabs: [createNotepadTab("Notes 1")],
              },
              {
                type: "tabset",
                id: "notes-top-right",
                tabs: [createNotepadTab("Notes 2")],
              },
            ],
          },
          {
            type: "tabset",
            id: "notes-bottom",
            size: 25,
            tabs: [createNotepadTab("Notes 3"), createNotepadTab("Notes 4")],
          },
        ],
      },
    ],
  },
});

/** Drops tabs whose saved data isn't valid (e.g. hand-edited or from a newer version). */
const validateTab = (tab: KTyNETabNode): KTyNETabNode | null => {
  const data = tab.data as Partial<KTyNETabData> | undefined;
  if (data?.kind === "manual" && typeof data.manualUrl === "string") {
    return {
      ...tab,
      title: tab.title ?? manualTabModName(tab.id),
      data: {
        kind: "manual",
        renamed: data.renamed || undefined,
        manualUrl: data.manualUrl,
        reloadKey: data.reloadKey || crypto.randomUUID(),
        preview: data.preview || undefined,
        openedAt: typeof data.openedAt === "number" ? data.openedAt : 0,
        zoom: isValidZoom(data.zoom) && data.zoom !== 1 ? data.zoom : undefined,
      },
    };
  }
  if (data?.kind === "notepad") {
    // Notepads used to be fixed (and couldn't be closed)
    return {
      ...tab,
      disableClose: undefined,
      data: { kind: "notepad", renamed: data.renamed || undefined },
    };
  }
  if (data?.kind === "tool" && isToolId(data.tool)) {
    return { ...tab, title: data.renamed ? tab.title : TOOLS[data.tool].title };
  }
  return null;
};

const loadWorkspaceModel = (): KTyNEWorkspaceModel => {
  try {
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (raw) {
      const model = normalizeWorkspaceModel<KTyNETabData>(JSON.parse(raw), {
        mapTab: validateTab,
      });
      if (model) return makeTabsetsCollapsible(model);
    }
  } catch (error) {
    console.warn("Couldn't restore the saved workspace", error);
  }

  return makeTabsetsCollapsible(
    normalizeWorkspaceModel<KTyNETabData>(
      createDefaultModel(loadLegacyManualTabs())
    )!
  );
};

const saveWorkspaceModel = (model: KTyNEWorkspaceModel) => {
  // The legacy key is left alone (it's only read when there's no saved workspace),
  // so going back to an older version doesn't lose its open manuals
  localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(model));
};

type KTyNEWorkspaceHandle = WorkspaceImperativeHandle<KTyNETabData>;

const MOD_LIMIT = 250;

/** Turns a preview tab into a regular tab, so the next previewed manual doesn't replace it. */
const pinManual = (workspace: KTyNEWorkspaceHandle, tabId: string) => {
  const tab = findTab(workspace.getModel(), tabId)?.tab;
  if (tab && isManualTab(tab) && tab.data.preview) {
    workspace.updateTab(tabId, { data: { ...tab.data, preview: undefined } });
  }
};

const ZOOM_LEVELS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];

const isValidZoom = (zoom: unknown): zoom is number =>
  typeof zoom === "number" &&
  zoom >= ZOOM_LEVELS[0] &&
  zoom <= ZOOM_LEVELS[ZOOM_LEVELS.length - 1];

/** The zoom change for a Ctrl+=/-/0 key press (like a browser's), if it is one. */
const getZoomKeyChange = (event: KeyboardEvent) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return undefined;
  if (event.key === "=" || event.key === "+") return "in";
  if (event.key === "-") return "out";
  if (event.key === "0") return "reset";
  return undefined;
};

/** Zooms a manual in or out a step, or back to 100% ("reset"). */
const zoomManual = (
  workspace: KTyNEWorkspaceHandle,
  tabId: string,
  change: "in" | "out" | "reset"
) => {
  const tab = findTab(workspace.getModel(), tabId)?.tab;
  if (!tab || !isManualTab(tab)) return;
  const current = tab.data.zoom ?? 1;
  let zoom = 1;
  if (change === "in")
    zoom = ZOOM_LEVELS.find((level) => level > current + 0.001) ?? current;
  else if (change === "out")
    zoom =
      [...ZOOM_LEVELS].reverse().find((level) => level < current - 0.001) ??
      current;
  if (zoom === current) return;
  workspace.updateTab(tabId, {
    data: { ...tab.data, zoom: zoom === 1 ? undefined : zoom },
  });
};

/** The manual selected in the active tabset, if there is one. */
const getActiveManualTabId = (workspace: KTyNEWorkspaceHandle) => {
  const activeId = workspace.getActiveTabsetId();
  const tabset = getTabsets(workspace.getModel()).find(
    (tabset) => tabset.id === activeId
  );
  const selected = tabset?.tabs.find((tab) => tab.id === tabset.selectedId);
  return selected && isManualTab(selected) ? selected.id : undefined;
};

/** Selects a tab, expanding its tabset if it's collapsed. */
const showTab = (workspace: KTyNEWorkspaceHandle, tabId: string) => {
  const found = findTab(workspace.getModel(), tabId);
  if (!found) return;
  if (found.tabset.collapsed) workspace.expandTabset(found.tabset.id);
  workspace.selectTab(tabId);
};

/**
 * Opens a manual, or shows it if it's already open.
 *
 * Like VS Code, a preview tab (`preview: true`) replaces the preview tab already in its tabset
 * (if there is one); opening a manual that's being previewed without `preview` keeps it open.
 */
const openManual = (
  workspace: KTyNEWorkspaceHandle,
  modName: string,
  manualUrl: string,
  preview: boolean
) => {
  const model = workspace.getModel();
  const tabId = manualTabId(modName);

  if (findTab(model, tabId)) {
    if (!preview) pinManual(workspace, tabId);
    showTab(workspace, tabId);
    return;
  }

  const tabset = pickManualTabset(model, workspace.getActiveTabsetId());
  const tab = createManualTab(modName, manualUrl, preview);

  const previewTab = preview
    ? tabset.tabs.find((tab) => isManualTab(tab) && tab.data.preview)
    : undefined;
  if (previewTab) {
    // Add the new tab before closing the old one, so the tabset isn't removed for being empty
    workspace.addTab(tab, {
      tabsetId: tabset.id,
      index: tabset.tabs.indexOf(previewTab) + 1,
    });
    workspace.closeTab(previewTab.id);
  } else {
    const manualTabs = getManualTabs(model);
    if (manualTabs.length >= MOD_LIMIT) {
      const oldest = manualTabs.reduce((a, b) =>
        a.data.openedAt <= b.data.openedAt ? a : b
      );
      workspace.closeTab(oldest.id);
      console.warn(`Mod limit reached. Closing oldest mod (${oldest.title})`);
    }
    workspace.addTab(tab, { tabsetId: tabset.id });
  }
  if (tabset.collapsed) workspace.expandTabset(tabset.id);
};

/** Reloads an open manual with a (possibly different) manual URL. */
const replaceManual = (
  workspace: KTyNEWorkspaceHandle,
  modName: string,
  manualUrl: string
) => {
  const tabId = manualTabId(modName);
  const tab = findTab(workspace.getModel(), tabId)?.tab;
  if (!tab || !isManualTab(tab)) {
    openManual(workspace, modName, manualUrl, false);
    return;
  }
  workspace.updateTab(tabId, {
    data: {
      ...tab.data,
      manualUrl,
      reloadKey: crypto.randomUUID(),
      preview: undefined,
    },
  });
  showTab(workspace, tabId);
};

const closeAllManuals = (workspace: KTyNEWorkspaceHandle) => {
  getManualTabs(workspace.getModel()).forEach((tab) =>
    workspace.closeTab(tab.id)
  );
};

/** Opens several manuals at once (e.g. a mission's), selecting the first. */
const openManualList = (
  workspace: KTyNEWorkspaceHandle,
  manuals: { modName: string; manualUrl: string }[],
  closeOthers: boolean
) => {
  if (closeOthers) closeAllManuals(workspace);
  // Past the limit, each manual would close one opened just before it
  const toOpen = manuals.slice(0, MOD_LIMIT);
  toOpen.forEach(({ modName, manualUrl }) =>
    openManual(workspace, modName, manualUrl, false)
  );
  if (toOpen.length > 0) showTab(workspace, manualTabId(toOpen[0].modName));
};

const reloadAllManuals = (workspace: KTyNEWorkspaceHandle) => {
  getManualTabs(workspace.getModel()).forEach((tab) =>
    workspace.updateTab(tab.id, {
      data: { ...tab.data, reloadKey: crypto.randomUUID() },
    })
  );
};

/**
 * Preview tabs the user moved to another tabset (or floated), which should be kept open
 * (as in VS Code, where dragging a preview tab keeps it).
 */
const getMovedPreviewTabIds = (
  previous: KTyNEWorkspaceModel,
  next: KTyNEWorkspaceModel
) =>
  getTabsets(next).flatMap((tabset) =>
    tabset.tabs
      .filter((tab) => isManualTab(tab) && tab.data.preview)
      .filter((tab) => {
        const before = findTab(previous, tab.id);
        return before && before.tabset.id !== tabset.id;
      })
      .map((tab) => tab.id)
  );

/** A tabset in the layout (not floating) to add a tab to before moving it elsewhere. */
const getDockedTabset = (workspace: KTyNEWorkspaceHandle) => {
  const model = workspace.getModel();
  const floatingIds = new Set(model.floating?.map((tabset) => tabset.id));
  const docked = getTabsets(model).filter((tabset) => !floatingIds.has(tabset.id));
  const activeId = workspace.getActiveTabsetId();
  return docked.find((tabset) => tabset.id === activeId) ?? docked[0];
};

/**
 * The other tabs in a tab's tabset that can be closed: all of them ("others"),
 * or those after it ("right").
 */
const getTabsToClose = (
  model: KTyNEWorkspaceModel,
  tabId: string,
  which: "others" | "right"
) => {
  const found = findTab(model, tabId);
  if (!found) return [];
  const tabs = found.tabset.tabs;
  const index = tabs.indexOf(found.tab);
  return tabs.filter(
    (tab, i) =>
      !tab.disableClose && (which === "others" ? i !== index : i > index)
  );
};

const closeTabs = (
  workspace: KTyNEWorkspaceHandle,
  tabId: string,
  which: "others" | "right"
) =>
  getTabsToClose(workspace.getModel(), tabId, which).forEach((tab) =>
    workspace.closeTab(tab.id)
  );

/** The title a tab has when it hasn't been renamed. */
const getDefaultTitle = (tab: KTyNETabNode) => {
  if (isManualTab(tab)) return manualTabModName(tab.id);
  if (tab.data.kind === "tool") return TOOLS[tab.data.tool].title;
  return undefined;
};

/** Renames a tab; an empty title restores its default title (if it has one). */
const renameTab = (
  workspace: KTyNEWorkspaceHandle,
  tabId: string,
  newTitle: string
) => {
  const tab = findTab(workspace.getModel(), tabId)?.tab;
  if (!tab) return;
  const title = newTitle.trim();
  const defaultTitle = getDefaultTitle(tab);
  if (!title || title === defaultTitle) {
    if (defaultTitle)
      workspace.updateTab(tabId, {
        title: defaultTitle,
        data: { ...tab.data, renamed: undefined },
      });
    return;
  }
  workspace.updateTab(tabId, { title, data: { ...tab.data, renamed: true } });
};

/**
 * Opens a tool in a tabset
 */
const openTool = (workspace: KTyNEWorkspaceHandle, tool: ToolId) => {
  let tabId = toolTabId(tool);
  let suffix = 0; 
  while (findTab(workspace.getModel(), tabId)) {
    suffix += 1;
    tabId = toolTabId(tool) + "_" + suffix;
  }

  const { title } = TOOLS[tool];
  const tab: KTyNETabNode = { id: tabId, title, data: { kind: "tool", tool } };
  const tabset = pickToolTabset(workspace);
  if (tabset) {
    workspace.addTab(tab, { tabsetId: tabset.id });
    if (tabset.collapsed) workspace.expandTabset(tabset.id);
  } else {
    // Every tabset has manuals, so give the tool its own tabset on the right
    workspace.addTab(tab, {
      tabsetId: getDockedTabset(workspace).id,
      select: false,
    });
    workspace.moveTab(tab.id, { edge: "right" });
  }
};

/**
 * The tabset a new tool goes into, keeping tools apart from manuals: the active tabset if it has no
 * manuals, otherwise one with tools, then one with notepads, then any other without manuals.
 */
const pickToolTabset = (workspace: KTyNEWorkspaceHandle) => {
  const tabsets = getTabsets(workspace.getModel()).filter(
    (tabset) =>
      tabset.id !== MANUALS_TABSET_ID && !tabset.tabs.some(isManualTab)
  );
  const activeId = workspace.getActiveTabsetId();
  return (
    tabsets.find((tabset) => tabset.id === activeId) ??
    tabsets.find((tabset) => tabset.tabs.some((tab) => tab.data.kind === "tool")) ??
    tabsets.find((tabset) =>
      tabset.tabs.some((tab) => tab.data.kind === "notepad")
    ) ??
    tabsets[0]
  );
};

/**
 * Opens a new notepad beside the other notepads
 * (in the active tabset if it has notepads), or on the right if there aren't any.
 */
const openNotepad = (workspace: KTyNEWorkspaceHandle) => {
  const model = workspace.getModel();
  const tabsets = getTabsets(model);
  const notepadTabs = tabsets.flatMap((tabset) =>
    tabset.tabs.filter((tab) => tab.data.kind === "notepad")
  );

  // Number it after the lowest number that isn't taken
  const titles = new Set(notepadTabs.map((tab) => tab.title));
  let number = 1;
  while (titles.has(`${NOTEPAD_TITLE_PREFIX}${number}`)) number++;
  const tab = createNotepadTab(`${NOTEPAD_TITLE_PREFIX}${number}`);

  const holdsNotepads = (tabset: KTyNETabsetNode) =>
    tabset.tabs.some((tab) => tab.data.kind === "notepad");
  const activeId = workspace.getActiveTabsetId();
  const active = tabsets.find((tabset) => tabset.id === activeId);
  const tabset = active && holdsNotepads(active) ? active : tabsets.find(holdsNotepads);

  if (tabset) {
    workspace.addTab(tab, { tabsetId: tabset.id });
    if (tabset.collapsed) workspace.expandTabset(tabset.id);
  } else {
    workspace.addTab(tab, {
      tabsetId: getDockedTabset(workspace).id,
      select: false,
    });
    workspace.moveTab(tab.id, { edge: "right" });
  }
};

export {
  closeAllManuals,
  getMovedPreviewTabIds,
  getNonCollapsibleTabsetIds,
  openManual,
  openManualList,
  openNotepad,
  openTool,
  pinManual,
  reloadAllManuals,
  renameTab,
  replaceManual,
  showTab,
  closeTabs,
  getTabsToClose,
  zoomManual,
  getZoomKeyChange,
  getActiveManualTabId,
};
export type { KTyNEWorkspaceHandle };

export {
  createManualTab,
  findTab,
  getManualTabs,
  getTabsets,
  getOpenManuals,
  isManualTab,
  loadWorkspaceModel,
  manualTabId,
  MANUALS_TABSET_ID,
  pickManualTabset,
  saveWorkspaceModel,
};
export type { KTyNETabNode, KTyNETabsetNode, KTyNEWorkspaceModel };
