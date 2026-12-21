import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import CustomDialog, {
  CustomDialogButton,
  CustomDialogTitle,
} from "./CustomDialog";
import {
  fetchMissions,
  formatTime,
  getMissionManuals,
  Mission,
  MissionManuals,
  searchMissions,
} from "../Utils/MissionUtils";

const MAX_RESULTS = 100;

const MissionsModal = ({
  open,
  onClose,
  openManuals,
}: {
  open: boolean;
  onClose: () => void;
  openManuals: (
    manuals: MissionManuals["manuals"],
    closeOthers: boolean
  ) => void;
}) => {
  const [missions, setMissions] = useState<Mission[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Mission | null>(null);
  const [selectedManuals, setSelectedManuals] = useState<MissionManuals | null>(
    null
  );
  const [closeOthers, setCloseOthers] = useState(true);
  const selectedRef = useRef<HTMLLIElement>(null);

  // Only download the (large) mission list once the dialog is first opened
  useEffect(() => {
    if (!open || missions) return;
    setLoadError(null);
    fetchMissions()
      .then(setMissions)
      .catch((error) => setLoadError(String(error)));
  }, [open, missions]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setSelectedManuals(null);
    getMissionManuals(selected)
      .then((manuals) => !cancelled && setSelectedManuals(manuals))
      .catch((error) => !cancelled && setLoadError(String(error)));
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const results = useMemo(
    () => (missions ? searchMissions(missions, query) : []),
    [missions, query]
  );
  const shownResults = results.slice(0, MAX_RESULTS);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const confirm = () => {
    if (!selectedManuals || selectedManuals.manuals.length === 0) return;
    openManuals(selectedManuals.manuals, closeOthers);
    onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (selected && shownResults.includes(selected)) confirm();
      else if (shownResults[0]) setSelected(shownResults[0]);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (shownResults.length === 0) return;
      const index = selected ? shownResults.indexOf(selected) : -1;
      const next =
        event.key === "ArrowDown"
          ? Math.min(index + 1, shownResults.length - 1)
          : Math.max(index - 1, 0);
      setSelected(shownResults[next]);
    }
  };

  const manualCount = selectedManuals?.manuals.length ?? 0;

  return (
    <CustomDialog open={open} onClose={onClose}>
      <CustomDialogTitle>Missions</CustomDialogTitle>
      <div className="-mt-4 flex flex-wrap gap-4 w-[56rem] max-w-[calc(100vw-6rem)]">
        <div className="flex flex-col gap-2 flex-1 min-w-64">
          <input
            autoFocus
            className="border-2 border-black dark:border-gray-500 dark:bg-(--color-dark-field) rounded-md p-1"
            placeholder="Search by mission, ID, or author"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <ul className="min-h-80 grow basis-0 overflow-y-auto border-2 border-black dark:border-gray-500 rounded-md">
            {loadError && <li className="p-2 text-red-700">{loadError}</li>}
            {!missions && !loadError && <li className="p-2">Loading…</li>}
            {missions && results.length === 0 && (
              <li className="p-2 text-gray-500">No missions found</li>
            )}
            {shownResults.map((mission, index) => (
              <li
                key={`${index}:${mission.name}`}
                ref={mission === selected ? selectedRef : undefined}
                className={`px-2 py-1 cursor-pointer ${
                  mission === selected ? "bg-gray-300 dark:bg-gray-600" : "hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
                onClick={() => setSelected(mission)}
                onDoubleClick={() => {
                  setSelected(mission);
                  if (mission === selected) confirm();
                }}
              >
                <div>{mission.name}</div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  {mission.authors.join(", ")}
                </div>
              </li>
            ))}
            {results.length > MAX_RESULTS && (
              <li className="p-2 text-xs text-gray-500">
                {results.length - MAX_RESULTS} more, refine your search
              </li>
            )}
          </ul>
        </div>
        <div className="flex flex-col gap-2 flex-1 min-w-64">
          {selected ? (
            <>
              <div>
                <div className="text-xl">{selected.name}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  by {selected.authors.join(", ")}
                </div>
              </div>
              <div className="text-sm max-h-32 overflow-y-auto">
                {selected.bombs.map((bomb, index) => (
                  <div key={index}>
                    {selected.bombs.length > 1 && `Bomb ${index + 1}: `}
                    {bomb.modules} modules · {formatTime(bomb.time)} ·{" "}
                    {bomb.strikes} strikes
                  </div>
                ))}
              </div>
              <ul className="flex-1 min-h-24 max-h-52 overflow-y-auto text-sm border border-gray-400 dark:border-gray-500 rounded-md p-1">
                {!selectedManuals && <li>Loading…</li>}
                {selectedManuals?.manuals.map(({ modName }) => (
                  <li key={modName}>{modName}</li>
                ))}
              </ul>
              {selectedManuals && selectedManuals.skipped.length > 0 && (
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  No manual for: {selectedManuals.skipped.join(", ")}
                </div>
              )}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={closeOthers}
                  onChange={(event) => setCloseOthers(event.target.checked)}
                />
                Close the manuals that are already open
              </label>
              <CustomDialogButton onClick={confirm}>
                {selectedManuals
                  ? `Open ${manualCount} manual${manualCount === 1 ? "" : "s"}`
                  : "Loading…"}
              </CustomDialogButton>
            </>
          ) : (
            <div className="m-auto text-gray-500">
              Select a mission to see its manuals
            </div>
          )}
        </div>
      </div>
    </CustomDialog>
  );
};

export default MissionsModal;
