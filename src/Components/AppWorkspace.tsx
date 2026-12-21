import {
  ChevronsDownUp,
  ChevronsUpDown,
  Maximize2,
  Minimize2,
  PictureInPicture2,
  SquareArrowDownLeft,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ReactNode,
  RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import ContextMenu, { ContextMenuItem } from "./ContextMenu";
import {
  Separator,
  TabCloseButton,
  TabNode,
  TabRenderProps,
  Workspace,
  WorkspaceChangedMeta,
  WorkspaceClassNames,
  WorkspaceImperativeHandle,
  useParentTabset,
  useParentTabState,
  useParentTabsetState,
  useParentWorkspace,
} from "react-resizable-panels";
import { KTyNETabData, ManualTabData } from "../Utils/Types";
import {
  isManualTab,
  KTyNETabsetNode,
  KTyNEWorkspaceModel,
  MANUALS_TABSET_ID,
  pinManual,
  renameTab,
  zoomManual,
  getZoomKeyChange,
  closeTabs,
  getTabsToClose,
} from "../Utils/WorkspaceUtils";
import Notepad from "./Notepad";
import { useResolvedTheme } from "../Hooks/useTheme";
import { useSetting } from "../Utils/Settings";
import { TOOLS } from "../Utils/Tools";

// Defined outside of the component so tabsets don't re-render for them (see the Workspace docs)
const classNames: WorkspaceClassNames = {
  split: "ws-split",
  tabset: "ws-tabset",
  header: "ws-header",
  tabList: "ws-tab-list",
  tab: "ws-tab",
  toolbar: "ws-toolbar",
  tabPanels: "ws-tab-panels",
  tabContent: "ws-tab-content",
  dropIndicator: "ws-drop-indicator",
  dragPreview: "ws-drag-preview",
  floatingTabset: "ws-floating-tabset",
};

const Tab = ({
  tab,
  tabProps,
}: {
  tab: TabNode<KTyNETabData>;
  tabProps: TabRenderProps;
}) => {
  const workspace = useParentWorkspace<KTyNETabData>();
  const isPreview = isManualTab(tab) && !!tab.data.preview;
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [editing, setEditing] = useState(false);
  const closeMenu = useCallback(() => setMenu(null), []);

  const model = menu && workspace?.getModel();
  const menuItems: ContextMenuItem[] = [
    { label: "Rename", onSelect: () => setEditing(true) },
    {
      label: "Close",
      disabled: !!tab.disableClose,
      onSelect: () => workspace?.closeTab(tab.id),
    },
    {
      label: "Close other tabs",
      disabled: !model || getTabsToClose(model, tab.id, "others").length === 0,
      onSelect: () => workspace && closeTabs(workspace, tab.id, "others"),
    },
    {
      label: "Close tabs to the right",
      disabled: !model || getTabsToClose(model, tab.id, "right").length === 0,
      onSelect: () => workspace && closeTabs(workspace, tab.id, "right"),
    },
  ];

  return (
    <div
      {...tabProps}
      data-preview={isPreview || undefined}
      title={
        isPreview
          ? `${tab.title} (preview, double-click to keep open)`
          : tab.title
      }
      onPointerDown={(event) => {
        // Middle-click closes the tab (in onAuxClick) rather than dragging it
        if (event.button === 1) event.preventDefault();
        else if (!editing) tabProps.onPointerDown?.(event);
      }}
      onAuxClick={(event) => {
        if (event.button === 1 && !tab.disableClose)
          workspace?.closeTab(tab.id);
      }}
      onDoubleClick={() => {
        if (isPreview && workspace) pinManual(workspace, tab.id);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenu({ x: event.clientX, y: event.clientY });
      }}
    >
      {editing ? (
        <TabTitleInput
          title={tab.title ?? ""}
          onDone={(newTitle) => {
            setEditing(false);
            if (workspace && newTitle !== null)
              renameTab(workspace, tab.id, newTitle);
          }}
        />
      ) : (
        <span className="ws-tab-title">{tab.title}</span>
      )}
      <TabCloseButton className="ws-tab-close">
        <X size={14} />
      </TabCloseButton>
      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menuItems}
          onClose={closeMenu}
        />
      )}
    </div>
  );
};

/** Edits a tab's title in place: Enter (or clicking away) saves it, Escape cancels. */
const TabTitleInput = ({
  title,
  onDone,
}: {
  title: string;
  /** Called with the new title, or null if editing was cancelled. */
  onDone: (newTitle: string | null) => void;
}) => {
  const [value, setValue] = useState(title);
  const done = useRef(false);
  const finish = (newTitle: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(newTitle);
  };

  return (
    <input
      className="ws-tab-title-input"
      aria-label="Tab name"
      autoFocus
      value={value}
      size={Math.max(4, value.length)}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => finish(value)}
      // Keep the tab's own handlers (dragging, keyboard navigation) from seeing these
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") finish(value);
        else if (event.key === "Escape") finish(null);
      }}
    />
  );
};

const ToolbarButton = ({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    className="ws-toolbar-button"
    title={title}
    aria-label={title}
    onClick={onClick}
  >
    {children}
  </button>
);

const TabsetToolbar = ({ tabset }: { tabset: KTyNETabsetNode }) => {
  const workspace = useParentWorkspace<KTyNETabData>();
  const parentTabset = useParentTabset();
  const state = useParentTabsetState();
  if (!workspace || !parentTabset || !state) return null;

  const selectedTabId = state.selectedTabId;
  const holdsManuals =
    tabset.id === MANUALS_TABSET_ID || tabset.tabs.some(isManualTab);

  const dock = () => {
    // Manuals go back into the main manuals tabset; anything else docks on the right
    const model = workspace.getModel();
    const manualsTabsetIsDocked =
      tabset.id !== MANUALS_TABSET_ID &&
      !model.floating?.some((floating) => floating.id === MANUALS_TABSET_ID);
    if (holdsManuals && manualsTabsetIsDocked) {
      workspace.moveTabset(tabset.id, {
        tabsetId: MANUALS_TABSET_ID,
        region: "center",
      });
    } else {
      workspace.moveTabset(tabset.id, { edge: "right" });
    }
  };

  const selectedTab = tabset.tabs.find((tab) => tab.id === selectedTabId);

  return (
    <>
      {selectedTab && isManualTab(selectedTab) && (
        <ManualZoomControls
          tabId={selectedTab.id}
          zoom={selectedTab.data.zoom ?? 1}
        />
      )}
      {state.isFloating ? (
        <ToolbarButton title="Dock" onClick={dock}>
          <SquareArrowDownLeft size={16} />
        </ToolbarButton>
      ) : (
        selectedTabId && (
          <ToolbarButton
            title="Float tab"
            onClick={() => workspace.floatTab(selectedTabId)}
          >
            <PictureInPicture2 size={16} />
          </ToolbarButton>
        )
      )}
      {state.isCollapsible && (
        <ToolbarButton
          title={state.isCollapsed ? "Expand" : "Collapse"}
          onClick={() =>
            state.isCollapsed ? parentTabset.expand() : parentTabset.collapse()
          }
        >
          {state.isCollapsed ? (
            <ChevronsUpDown size={16} />
          ) : (
            <ChevronsDownUp size={16} />
          )}
        </ToolbarButton>
      )}
      {/* Maximizing re-parents the tabset's content, which reloads manuals' iframes (losing their state) */}
      {!state.isRoot && !state.isFloating && !holdsManuals && (
        <ToolbarButton
          title={state.isMaximized ? "Restore" : "Maximize"}
          onClick={() =>
            state.isMaximized ? parentTabset.restore() : parentTabset.maximize()
          }
        >
          {state.isMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </ToolbarButton>
      )}
    </>
  );
};

/** Zoom buttons for the selected manual; Ctrl+scroll over the tab bar zooms it too. */
const ManualZoomControls = ({ tabId, zoom }: { tabId: string; zoom: number }) => {
  const workspace = useParentWorkspace<KTyNETabData>();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const header = ref.current?.closest(".ws-header");
    if (!header || !workspace) return;
    const handleWheel = (event: Event) => {
      const wheel = event as WheelEvent;
      if (!wheel.ctrlKey || wheel.deltaY === 0) return;
      // Instead of zooming the whole page
      wheel.preventDefault();
      zoomManual(workspace, tabId, wheel.deltaY < 0 ? "in" : "out");
    };
    header.addEventListener("wheel", handleWheel, { passive: false });
    return () => header.removeEventListener("wheel", handleWheel);
  }, [tabId, workspace]);

  if (!workspace) return null;
  return (
    <span ref={ref} className="flex items-center">
      <ToolbarButton
        title="Zoom out (Ctrl+-)"
        onClick={() => zoomManual(workspace, tabId, "out")}
      >
        <ZoomOut size={16} />
      </ToolbarButton>
      {zoom !== 1 && (
        <button
          type="button"
          className="ws-toolbar-button text-xs"
          title="Reset zoom (Ctrl+0)"
          onClick={() => zoomManual(workspace, tabId, "reset")}
        >
          {Math.round(zoom * 100)}%
        </button>
      )}
      <ToolbarButton
        title="Zoom in (Ctrl+=)"
        onClick={() => zoomManual(workspace, tabId, "in")}
      >
        <ZoomIn size={16} />
      </ToolbarButton>
    </span>
  );
};

const renderTab = (tab: TabNode<KTyNETabData>, props: TabRenderProps) => (
  <Tab tab={tab} tabProps={props} />
);

/**
 * Reaches into a manual's page, which is only possible when KTyNE is on the same site as the
 * manuals (hosted on the repository); otherwise there's no document.
 */
const getManualDocument = (frame: HTMLIFrameElement | null) => {
  try {
    return frame?.contentDocument ?? null;
  } catch {
    return null;
  }
};

/**
 * Shows the manual in dark mode with KTyNE's dark theme, the way the manual's own dark mode
 * option does (without changing that option, which is kept for the light theme).
 */
const applyManualTheme = (manual: Document, theme: "light" | "dark") => {
  const dark =
    theme === "dark" || localStorage.getItem("ktane-dark-mode") === "true";
  manual.body?.classList.toggle("dark", dark);
  manual
    .querySelectorAll(".darkable")
    .forEach((element) => element.classList.toggle("dark", dark));
  // (An element from the manual's page isn't an instance of this page's HTMLInputElement)
  const option = manual.getElementById("dark-mode-enabled") as HTMLInputElement | null;
  if (option) option.checked = dark;
};

/** Manuals read their rule seed from the URL's hash, e.g. "…/Wires.html#42" (none for seed 1). */
const withRuleSeed = (manualUrl: string, ruleSeed: number) => {
  const url = manualUrl.split("#")[0];
  return ruleSeed === 1 ? url : `${url}#${ruleSeed}`;
};

/**
 * A manual's iframe, which only loads once its tab is first shown (so opening a mission's
 * manuals, or restoring a big workspace, doesn't load them all at once).
 */
const ManualFrame = ({
  tabId,
  title,
  data,
}: {
  tabId: string;
  title: string;
  data: ManualTabData;
}) => {
  const isVisible = useParentTabState()?.isVisible ?? true;
  const [hasBeenShown, setHasBeenShown] = useState(isVisible);
  if (isVisible && !hasBeenShown) setHasBeenShown(true);
  const workspace = useParentWorkspace<KTyNETabData>();
  const theme = useResolvedTheme();
  const ruleSeed = useSetting("ruleSeed");
  const frameRef = useRef<HTMLIFrameElement>(null);
  // Counts page loads, so the effects below reach into each newly loaded page
  const [loads, setLoads] = useState(0);

  useEffect(() => {
    const manual = loads > 0 ? getManualDocument(frameRef.current) : null;
    if (manual) applyManualTheme(manual, theme);
  }, [theme, loads]);

  // Ctrl+scroll and Ctrl+=/-/0 inside the manual zoom it, rather than the whole page
  useEffect(() => {
    const manual = loads > 0 ? getManualDocument(frameRef.current) : null;
    if (!manual || !workspace) return;
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey || event.deltaY === 0) return;
      event.preventDefault();
      zoomManual(workspace, tabId, event.deltaY < 0 ? "in" : "out");
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      const change = getZoomKeyChange(event);
      if (!change) return;
      event.preventDefault();
      zoomManual(workspace, tabId, change);
    };
    manual.addEventListener("wheel", handleWheel, { passive: false });
    manual.addEventListener("keydown", handleKeyDown);
    return () => {
      manual.removeEventListener("wheel", handleWheel);
      manual.removeEventListener("keydown", handleKeyDown);
    };
  }, [workspace, tabId, loads]);

  if (!hasBeenShown) return null;
  // Zoomed by scaling the iframe (sized to fill the tab once scaled), which works for manuals on other sites too
  const zoom = data.zoom ?? 1;
  return (
    <div className="relative w-full h-full overflow-hidden">
      <iframe
        ref={frameRef}
        // A new reloadKey (e.g. from "Reset all") or rule seed reloads the manual
        key={`${data.reloadKey}:${ruleSeed}`}
        src={withRuleSeed(data.manualUrl, ruleSeed)}
        title={title}
        className="block w-full h-full bg-white"
        onLoad={() => setLoads((count) => count + 1)}
        style={
          zoom === 1
            ? undefined
            : {
                width: `${100 / zoom}%`,
                height: `${100 / zoom}%`,
                transform: `scale(${zoom})`,
                transformOrigin: "0 0",
              }
        }
      />
    </div>
  );
};

const renderTabContent = (tab: TabNode<KTyNETabData>) => {
  if (isManualTab(tab)) return <ManualFrame tabId={tab.id} title={tab.title} data={tab.data} />;
  if (tab.data.kind === "tool") {
    const { Component, fullBleed } = TOOLS[tab.data.tool];
    if (fullBleed) return <Component />;
    // Tools are styled for a dark background (like the popups they used to be)
    return (
      <div className="h-full w-full overflow-auto dark:bg-jet dark:text-bg p-2">
        <Component />
      </div>
    );
  }
  return <Notepad tabId={tab.id} />;
};

const renderTabsetToolbar = (tabset: KTyNETabsetNode) => (
  <TabsetToolbar tabset={tabset} />
);

const renderEmptyTabset = (tabset: KTyNETabsetNode) =>
  tabset.id === MANUALS_TABSET_ID ? (
    <div className="h-full w-full bg-[url(/images/web-background.jpg)]" />
  ) : (
    <div className="h-full w-full flex items-center justify-center text-gray-500">
      Drag a tab here
    </div>
  );

const renderSeparator = () => <Separator className="ws-separator" />;

/**
 * Makes a tabset the active one (the one whose selected tab is marked), as if it had been focused.
 *
 * ℹ️ The workspace only notices interaction with a tabset's own elements: tab content is rendered
 * in a portal (so it keeps its state when tabs move), whose events don't reach the tabset's
 * handlers, and there's no method to set the active tabset. A focusin event (which doesn't move
 * focus) reaches the tabset's focus handler.
 */
const activateTabset = (tabset: Element | null | undefined) => {
  if (!tabset || tabset.hasAttribute("data-tabset-active")) return;
  tabset.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
};

/** Clicking or focusing a tab's content (including a manual, in an iframe) makes its tabset active. */
const useActivateTabsetOnContentInteraction = () => {
  useEffect(() => {
    const handleInteraction = (event: Event) => {
      const target = event.target as Element | null;
      if (target?.closest?.(".ws-tab-content"))
        activateTabset(target.closest(".ws-tabset"));
    };
    // Clicks in an iframe don't reach this page, but focus moving into it blurs the window
    const handleBlur = () =>
      setTimeout(() => {
        const focused = document.activeElement;
        if (focused instanceof HTMLIFrameElement)
          activateTabset(focused.closest(".ws-tabset"));
      });
    document.addEventListener("pointerdown", handleInteraction, true);
    document.addEventListener("focusin", handleInteraction, true);
    window.addEventListener("blur", handleBlur);
    return () => {
      document.removeEventListener("pointerdown", handleInteraction, true);
      document.removeEventListener("focusin", handleInteraction, true);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);
};

const AppWorkspace = ({
  workspaceRef,
  defaultModel,
  onModelChanged,
}: {
  workspaceRef: RefObject<WorkspaceImperativeHandle<KTyNETabData> | null>;
  defaultModel: KTyNEWorkspaceModel;
  onModelChanged: (
    model: KTyNEWorkspaceModel,
    meta: WorkspaceChangedMeta
  ) => void;
}) => {
  useActivateTabsetOnContentInteraction();
  return (
    <Workspace<KTyNETabData>
      // Full width (rather than flex-1) so the sidebar shrinks to its minimum width
      className="ws h-full w-full min-w-0"
      classNames={classNames}
      defaultModel={defaultModel}
      onModelChanged={onModelChanged}
      renderEmptyTabset={renderEmptyTabset}
      renderSeparator={renderSeparator}
      renderTab={renderTab}
      renderTabContent={renderTabContent}
      renderTabsetToolbar={renderTabsetToolbar}
      tabRemovalSelectionBehavior="recent"
      tabsetMinHeight="60px"
      tabsetMinWidth="120px"
      workspaceRef={workspaceRef}
    />
  );
};

export default AppWorkspace;
