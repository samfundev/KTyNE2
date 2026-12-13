import { ChevronDown, Search } from "lucide-react";
import {
  KeyboardEvent,
  memo,
  MouseEvent,
  Ref,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import useOutsideClickTracker from "../Hooks/useOutsideClickTracker";
import OptionPopup from "./OptionPopup";
import {
  getBestMatchIndex,
  ModInfo,
  parseAlternativeManualName,
  setPreferredManualUrl,
  useModList,
  getAlternateManualList,
  getFilteredMods,
  getManualUrl,
  getModSymbol,
} from "../Utils/ModSearchUtils";
import { OpenManual } from "../Utils/Types";
import { isCbsRestricted } from "../Utils/CbsUtils";
import { useSetting } from "../Utils/Settings";

const newRepoTab: ModInfo = {
  modName: "New Repo Tab",
  manualUrl: "https://ktane.timwi.de/",
};
const maxListSize = 100;

const getModInfoFromEvent = (e: MouseEvent): ModInfo | null => {
  if (!e || !e.target) return null;
  const htmlTarget = e.target as HTMLElement;
  const modName = htmlTarget.dataset.modName;
  const manualUrl = htmlTarget.dataset.manualUrl;
  return modName && manualUrl ? { modName, manualUrl } : null;
};

const ModSearch = ({
  handleOpenMod,
  handleReplaceMod,
  setIframeCovered,
  openManuals,
}: {
  handleOpenMod: (modName: string, manualUrl: string, preview?: boolean) => void;
  handleReplaceMod: (modName: string, manualUrl: string) => void;
  setIframeCovered: (bool: boolean) => void;
  openManuals: OpenManual[];
}) => {
  const modList = useModList();
  // Re-render the list when the manual language changes (it changes which manuals are offered)
  const manualLanguage = useSetting("manualLanguage");
  const [query, setQuery] = useState<string>("");
  const [isOpen, _setIsOpen] = useState<boolean>(false);
  const setIsOpen = useCallback(
    (status: boolean) => {
      _setIsOpen(status);
      setIframeCovered(status);
    },
    [setIframeCovered]
  );
  const [bestMatchIndex, setBestMatchIndex] = useState<number>(0);
  const [altManualSelection, setAltManualSelection] = useState<string | null>(
    null
  );

  const inputRef = useRef<HTMLInputElement>(null);

  const filteredMods = getFilteredMods(modList, query);

  const modSearchComponentRef = useRef<HTMLDivElement>(null);
  useOutsideClickTracker(isOpen, setIsOpen, modSearchComponentRef);

  const handleSearchInput = (newQuery: string) => {
    const newFilteredMods = getFilteredMods(modList, newQuery) || [];
    setQuery(newQuery);
    setBestMatchIndex(getBestMatchIndex(newFilteredMods, newQuery));
  };

  const resetModSearch = useCallback(() => {
    setQuery("");
    setIsOpen(false);
    setBestMatchIndex(0);
    setTimeout(() => {
      // tiny timeout prevent shortcut key inputs from becoming query
      inputRef.current?.focus();
    }, 10);
  }, [setIsOpen]);

  // Opens a manual as a regular tab (e.g. on double-click or Enter).
  // If the module is already open with a different manual, that tab switches to this manual.
  const openMod = useCallback(
    (modInfo: ModInfo) => {
      inputRef.current?.blur();
      const alreadyOpen = openManuals.find(
        (manual) => manual.modName === modInfo.modName
      );
      if (alreadyOpen && alreadyOpen.manualUrl !== modInfo.manualUrl) {
        handleReplaceMod(modInfo.modName, modInfo.manualUrl);
      } else {
        // Shows it if it's already open (and keeps an open preview tab open)
        handleOpenMod(modInfo.modName, modInfo.manualUrl);
      }
      resetModSearch();
    },
    [handleOpenMod, handleReplaceMod, openManuals, resetModSearch]
  );

  // Opens a manual as a preview tab, which the next previewed manual replaces (like VS Code's single-click).
  // The list stays open, so that other results can be previewed too.
  const previewMod = useCallback(
    (modInfo: ModInfo) => {
      handleOpenMod(modInfo.modName, modInfo.manualUrl, true);
      inputRef.current?.focus();
    },
    [handleOpenMod]
  );

  const handleSearchListItemClick = useCallback(
    (e: MouseEvent) => {
      const modInfo = getModInfoFromEvent(e);
      if (modInfo) previewMod(modInfo);
    },
    [previewMod]
  );

  const handleSearchListItemDoubleClick = useCallback(
    (e: MouseEvent) => {
      const modInfo = getModInfoFromEvent(e);
      if (modInfo) openMod(modInfo);
    },
    [openMod]
  );

  // Keydown pressed while list opened
  const handleKeyPress = (e: KeyboardEvent | KeyboardEvent<HTMLDivElement>) => {
    if (!e.target) return;
    switch (e.key) {
      case "Escape": {
        resetModSearch();
        break;
      }
      case "Enter": {
        const modName = filteredMods[bestMatchIndex];
        const manualUrl = getManualUrl(modName);
        if (modName && manualUrl) openMod({ modName, manualUrl });
        break;
      }
      case "ArrowDown": {
        if (
          bestMatchIndex + 1 < (filteredMods?.length || 0) &&
          bestMatchIndex + 1 < maxListSize
        )
          setBestMatchIndex(bestMatchIndex + 1);
        break;
      }
      case "ArrowUp": {
        if (bestMatchIndex > 0) setBestMatchIndex(bestMatchIndex - 1);
        break;
      }
    }
  };

  const bestMatchRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    bestMatchRef.current?.scrollIntoView({
      block: "end", // Must be end to prevent screen scrolling
    });
  }, [bestMatchIndex]);

  return (
    <div
      className="relative flex flex-col shrink m-2 overflow-hidden"
      onKeyDown={handleKeyPress}
      ref={modSearchComponentRef}
    >
      <label
        htmlFor="mod-list-select"
        className="absolute left-0 ml-0.5 mt-1 cursor-pointer"
      >
        <Search size="20" />
      </label>
      <input
        type="text"
        name="mod-list-select"
        id="mod-list-select"
        className="bg-white dark:bg-(--color-dark-field) pl-5 border-2 border-black dark:border-gray-500 rounded-md max-w-[85%] pt-[0.2rem]"
        value={query}
        onChange={(e) => {
          setIsOpen(e.target.value.length > 0);
          handleSearchInput(e.target.value);
        }}
        placeholder="Open New Manual"
        autoComplete="off"
        ref={inputRef}
      />
      {isOpen && (
        <div className="flex flex-col flex-1 bg-gray-200 dark:bg-(--color-dark-field) mt-1 p-2 border-2 border-black dark:border-gray-500 rounded-md overflow-hidden">
          <p className="text-gray-400 overflow-hidden">Select a Manual</p>
          <ul className="flex-1 overflow-scroll no-scrollbar">
            {filteredMods && filteredMods.length > 0 ? (
              filteredMods
                .slice(0, maxListSize)
                .map((modName, i) => (
                  <SearchListItem
                    key={modName}
                    modName={modName}
                    onClick={handleSearchListItemClick}
                    onDoubleClick={handleSearchListItemDoubleClick}
                    bestMatchRef={i === bestMatchIndex ? bestMatchRef : null}
                    setAltManualSelection={setAltManualSelection}
                    manualLanguage={manualLanguage}
                  />
                ))
            ) : (
              <SearchListItem
                key={0}
                modName={"New Repo Tab"}
                onClick={() => previewMod(newRepoTab)}
                onDoubleClick={() => openMod(newRepoTab)}
              />
            )}
          </ul>
        </div>
      )}
      {altManualSelection && altManualSelection != "" && (
        <OptionPopup
          isOpen={altManualSelection != "" && altManualSelection != ""}
          popupMessage={`Alternate Manuals for ${altManualSelection}`}
          closeCallback={() => {
            setAltManualSelection(null);
          }}
          options={getAlternateManualList(altManualSelection).map(
            (altManual) => {
              const currentDefault = getManualUrl(altManualSelection);
              return {
                text:
                  parseAlternativeManualName(altManual) +
                  (isCbsRestricted(altManual) ? " (not allowed in CBS)" : ""),
                // Opens it, and makes it the default for this module
                callback: () => {
                  if (altManual !== currentDefault)
                    setPreferredManualUrl(altManualSelection, altManual);
                  openMod({ modName: altManualSelection, manualUrl: altManual });
                },
                className:
                  altManual === currentDefault ? "!text-green-500" : "",
              };
            }
          )}
          optionShortcuts={false}
          listStyle
        />
      )}
    </div>
  );
};

const SearchListItem = memo(
  ({
    modName,
    onClick,
    onDoubleClick,
    setAltManualSelection,
    bestMatchRef,
  }: {
    /** Only used so the item re-renders when the setting changes */
    manualLanguage?: string;
    modName: string;
    onClick: (e: MouseEvent) => void;
    onDoubleClick: (e: MouseEvent) => void;
    setAltManualSelection?: (val: string) => void;
    bestMatchRef?: Ref<HTMLLIElement>;
  }) => {
    const manualList: string[] = getAlternateManualList(modName);
    const symbol = useSetting("showSymbols") ? getModSymbol(modName) : undefined;

    return (
      <li
        className="cursor-pointer border-b-1 border-gray-400"
        ref={bestMatchRef ? bestMatchRef : null}
      >
        <div
          className={`flex justify-between hover:bg-gray-400 dark:hover:bg-gray-600 ${
            bestMatchRef ? "bg-blue-300 dark:bg-blue-900" : ""
          }`}
        >
          <div
            onClick={onClick}
            onDoubleClick={onDoubleClick}
            data-mod-name={modName}
            data-manual-url={getManualUrl(modName)}
            className="grow"
          >
            {modName}
          </div>
          {symbol && (
            <span
              className="shrink-0 self-center ml-1 px-1 rounded text-xs bg-gray-300 text-gray-700 dark:bg-gray-700 dark:text-gray-300 pointer-events-none"
              title="Periodic table symbol"
            >
              {symbol}
            </span>
          )}
          {manualList.length > 1 && (
            <ChevronDown
              onClick={() => {
                if (setAltManualSelection) setAltManualSelection(modName);
              }}
              className="hover:text-white shrink-0"
            />
          )}
        </div>
      </li>
    );
  }
);

export default ModSearch;
