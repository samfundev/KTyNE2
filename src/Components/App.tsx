import Sidebar from "./Sidebar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Header from "./Header";
import { useWorkspaceRef, WorkspaceChangedMeta } from "react-resizable-panels";
import { KTyNETabData, ToolId } from "../Utils/Types";
import { NOTES_TOOL, TOOLS } from "../Utils/Tools";
import { getManualUrl, refreshModList } from "../Utils/ModSearchUtils";
import { MissionManuals } from "../Utils/MissionUtils";
import { Settings } from "lucide-react";
import CustomDialog, { CustomDialogTitle } from "./CustomDialog";
import SettingsPopup from "./SettingsPopup";
import AppWorkspace from "./AppWorkspace";
import { getSetting } from "../Utils/Settings";
import useTheme from "../Hooks/useTheme";
import { getManualFileName, isCbsRestricted } from "../Utils/CbsUtils";
import CbsWarningDialog from "./CbsWarningDialog";
import { removeClosedNotes } from "../Utils/NoteStorage";
import {
  closeAllManuals,
  getMovedPreviewTabIds,
  getNonCollapsibleTabsetIds,
  getOpenManuals,
  KTyNEWorkspaceModel,
  loadWorkspaceModel,
  openManual,
  openManualList,
  openNotepad,
  openTool,
  pinManual,
  reloadAllManuals,
  replaceManual,
  saveWorkspaceModel,
  showTab,
  zoomManual,
  getZoomKeyChange,
  findTab,
  getTabsets,
  isManualTab,
  manualTabId,
  getActiveManualTabId,
} from "../Utils/WorkspaceUtils";

function App() {
  const workspaceRef = useWorkspaceRef<KTyNETabData>();
  // The whole workspace (open manuals, notepads, and their layout) is restored from localStorage
  const [defaultModel] = useState(loadWorkspaceModel);
  const [model, setModel] = useState<KTyNEWorkspaceModel>(defaultModel);
  const modelRef = useRef(model);
  const [iframeCovered, setIframeCovered] = useState<boolean>(false);

  const handleModelChanged = useCallback(
    (newModel: KTyNEWorkspaceModel, meta: WorkspaceChangedMeta) => {
      const previous = modelRef.current;
      modelRef.current = newModel;
      setModel(newModel);
      saveWorkspaceModel(newModel);
      removeClosedNotes(
        new Set(
          getTabsets(newModel).flatMap((tabset) =>
            tabset.tabs
              .filter((tab) => tab.data.kind === "notepad")
              .map((tab) => tab.id)
          )
        )
      );

      // Tabsets created by dragging a tab to a new spot aren't collapsible by default
      const nonCollapsibleIds = getNonCollapsibleTabsetIds(newModel);
      if (nonCollapsibleIds.length > 0) {
        // Don't change the model while the workspace is reporting a change
        queueMicrotask(() =>
          nonCollapsibleIds.forEach((id) =>
            workspaceRef.current?.updateTabset(id, { collapsible: true })
          )
        );
      }

      if (meta.isUserInteraction) {
        const movedPreviewTabIds = getMovedPreviewTabIds(previous, newModel);
        if (movedPreviewTabIds.length > 0) {
          // Don't change the model while the workspace is reporting a change
          queueMicrotask(() => {
            const workspace = workspaceRef.current;
            if (workspace)
              movedPreviewTabIds.forEach((id) => pinManual(workspace, id));
          });
        }
      }
    },
    [workspaceRef]
  );

  useTheme();

  // Save a new workspace right away, so its notepads keep their ids (and text) after a reload
  useEffect(() => saveWorkspaceModel(defaultModel), [defaultModel]);

  // Load the latest manuals from the repository
  useEffect(() => {
    refreshModList();
  }, []);

  // Confirmation before page close
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (
        getSetting("pageCloseConfirmation")
      ) {
        event.preventDefault();
        // Next 2 lines are for legacy methods (Better browser support)
        event.returnValue = "";
        return "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const openManuals = useMemo(
    () => getOpenManuals(model).sort((a, b) => a.openedAt - b.openedAt),
    [model]
  );

  const [cbsWarning, setCbsWarning] = useState<{
    manualNames: string[];
    open: () => void;
  } | null>(null);

  /** Opens manuals, first asking about any that aren't allowed in the Challenge Bomb Site. */
  const checkCbs = useCallback(
    (manuals: { modName: string; manualUrl: string }[], open: () => void) => {
      const model = workspaceRef.current?.getModel();
      const restricted = manuals.filter((manual) => {
        if (!isCbsRestricted(manual.manualUrl)) return false;
        // Don't ask again for a manual that's already open
        const tab = model && findTab(model, manualTabId(manual.modName))?.tab;
        return !(
          tab &&
          isManualTab(tab) &&
          tab.data.manualUrl === manual.manualUrl
        );
      });
      if (restricted.length === 0 || !getSetting("cbsWarnings")) open();
      else
        setCbsWarning({
          manualNames: restricted.map(
            (manual) => getManualFileName(manual.manualUrl) ?? manual.modName
          ),
          open,
        });
    },
    [workspaceRef]
  );

  const handleOpenMod = useCallback(
    (modName: string, manualUrl: string, preview: boolean = false) => {
      const url = manualUrl || getManualUrl(modName);
      checkCbs([{ modName, manualUrl: url }], () => {
        const workspace = workspaceRef.current;
        if (workspace)
          openManual(
            workspace,
            modName,
            url,
            preview && !getSetting("alwaysOpenNewTab")
          );
      });
    },
    [workspaceRef, checkCbs]
  );

  const handleReplaceMod = useCallback(
    (modName: string, manualUrl: string) => {
      const url = manualUrl || getManualUrl(modName);
      checkCbs([{ modName, manualUrl: url }], () => {
        const workspace = workspaceRef.current;
        if (workspace) replaceManual(workspace, modName, url);
      });
    },
    [workspaceRef, checkCbs]
  );

  const handleModChange = useCallback(
    (tabId: string) => {
      if (workspaceRef.current) showTab(workspaceRef.current, tabId);
    },
    [workspaceRef]
  );

  const handleModClose = useCallback(
    (tabId: string) => workspaceRef.current?.closeTab(tabId),
    [workspaceRef]
  );

  const handleModPin = useCallback(
    (tabId: string) => {
      if (workspaceRef.current) pinManual(workspaceRef.current, tabId);
    },
    [workspaceRef]
  );

  const handleCloseAllManuals = useCallback(() => {
    if (workspaceRef.current) closeAllManuals(workspaceRef.current);
  }, [workspaceRef]);

  const handleResetAllManuals = useCallback(() => {
    if (workspaceRef.current) reloadAllManuals(workspaceRef.current);
  }, [workspaceRef]);

  const handleOpenManualList = useCallback(
    (manuals: MissionManuals["manuals"], closeOthers: boolean) => {
      checkCbs(manuals, () => {
        if (workspaceRef.current)
          openManualList(workspaceRef.current, manuals, closeOthers);
      });
    },
    [workspaceRef, checkCbs]
  );

  const handleOpenTool = useCallback(
    (tool: ToolId | "notes") => {
      const workspace = workspaceRef.current;
      if (!workspace) return;
      if (tool === "notes") openNotepad(workspace);
      else openTool(workspace, tool);
    },
    [workspaceRef]
  );

  // Ctrl+=/-/0 zoom the active manual (rather than the whole page)
  useEffect(() => {
    const handleZoomKey = (event: KeyboardEvent) => {
      const change = getZoomKeyChange(event);
      const workspace = workspaceRef.current;
      if (!change || !workspace) return;
      const tabId = getActiveManualTabId(workspace);
      if (!tabId) return;
      event.preventDefault();
      zoomManual(workspace, tabId, change);
    };
    window.addEventListener("keydown", handleZoomKey);
    return () => window.removeEventListener("keydown", handleZoomKey);
  }, [workspaceRef]);

  // Alt+key opens a tool (or shows it, if it's already open)
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (!event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === NOTES_TOOL.shortCutKey) {
        event.preventDefault();
        handleOpenTool("notes");
        return;
      }
      const tool = (Object.keys(TOOLS) as ToolId[]).find(
        (tool) => TOOLS[tool].shortCutKey === key
      );
      if (tool) {
        event.preventDefault();
        handleOpenTool(tool);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [handleOpenTool]);

  const [settingsDialog, setSettingsDialog] = useState(false);

  return (
    <div
      className="h-screen flex flex-col relative overflow-hidden no-scrollbar dark:text-gray-200"
      // Lets the mod search list close when a manual is clicked (iframes would otherwise swallow the click)
      data-iframes-covered={iframeCovered || undefined}
    >
      <Header openTool={handleOpenTool} openManuals={handleOpenManualList} />
      <Settings
        className="absolute fill-white top-1 right-1 opacity-15 hover:opacity-100 hover:cursor-pointer"
        onClick={() => setSettingsDialog(true)}
      />
      <CustomDialog
        open={settingsDialog}
        onClose={() => setSettingsDialog(false)}
      >
        <div>
          <CustomDialogTitle>Settings</CustomDialogTitle>
          <SettingsPopup />
        </div>
      </CustomDialog>
      {cbsWarning && (
        <CbsWarningDialog
          manualNames={cbsWarning.manualNames}
          onOpen={cbsWarning.open}
          onClose={() => setCbsWarning(null)}
        />
      )}
      <main className="flex-1 flex bg-(--color-bg) dark:bg-(--color-dark-surface) overflow-hidden">
        <Sidebar
          handleOpenMod={handleOpenMod}
          handleReplaceMod={handleReplaceMod}
          setIframeCovered={setIframeCovered}
          openManuals={openManuals}
          handleModChange={handleModChange}
          handleModClose={handleModClose}
          handleModPin={handleModPin}
          closeAllManuals={handleCloseAllManuals}
          resetAllManuals={handleResetAllManuals}
        />
        <AppWorkspace
          workspaceRef={workspaceRef}
          defaultModel={defaultModel}
          onModelChanged={handleModelChanged}
        />
      </main>
    </div>
  );
}

export default App;
