import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import Edgework from "./Edgework";
import { fieldsToBomb } from "../Utils/EdgeworkUtils";
import { selectBomb, useEdgework } from "../Utils/EdgeworkStore";
import { useSetting } from "../Utils/Settings";
import Popups from "./Popups";
import { ToolId } from "../Utils/Types";
import { MissionManuals } from "../Utils/MissionUtils";
import {
  formatTimeLeft,
  getTimeLeft,
  getTimerRate,
  useTimers,
} from "../Utils/TimerStore";
import {
  changeCount,
  getLimit,
  isAtLimit,
  useCounters,
} from "../Utils/CounterStore";

const Header = ({
  openTool,
  openManuals,
}: {
  openTool: (tool: ToolId | "notes") => void;
  openManuals: (manuals: MissionManuals["manuals"], closeOthers: boolean) => void;
}) => {
  const { bombs, selected } = useEdgework();
  const ruleSeed = useSetting("ruleSeed");
  const [edgeworkModalIsOpen, setEdgeworkModalIsOpen] = useState(false);
  // The rule seed button opens the Edgework dialog at its rule seed field
  const [focusRuleSeed, setFocusRuleSeed] = useState(false);
  const setEdgeworkOpen = (open: boolean) => {
    setEdgeworkModalIsOpen(open);
    if (!open) setFocusRuleSeed(false);
  };
  return (
    // Padded on the right so the edgework doesn't go under the settings icon
    <header className={"bg-jet flex items-center p-2 pr-9 gap-2 flex-wrap"}>
      <Popups
        edgeworkModalIsOpen={edgeworkModalIsOpen}
        setEdgeworkModalIsOpen={setEdgeworkOpen}
        focusRuleSeed={focusRuleSeed}
        openTool={openTool}
        openManuals={openManuals}
      />
      <div className="ml-auto flex items-center gap-2 flex-wrap justify-end">
        <MenuBarCounters onClick={() => openTool("counter")} />
        <MenuBarTimers onClick={() => openTool("timer")} />
        {ruleSeed !== 1 && (
          <button
            type="button"
            className="text-white border-2 border-amber-400 rounded-md px-2 py-1 cursor-pointer hover:text-gray-400"
            title="Manuals use this rule seed (change it in Edgework)"
            onClick={() => {
              setFocusRuleSeed(true);
              setEdgeworkModalIsOpen(true);
            }}
          >
            Rule seed {ruleSeed}
          </button>
        )}
        {bombs.length > 1 && (
          <select
            aria-label="Bomb shown"
            className="border-2 border-white rounded-md px-1 py-1 bg-jet text-white cursor-pointer"
            value={selected}
            onChange={(e) => selectBomb(+e.target.value)}
          >
            {bombs.map((_, index) => (
              <option key={index} value={index}>
                Bomb {index + 1}
              </option>
            ))}
          </select>
        )}
        {bombs[selected] && (
          <button
            type="button"
            className="cursor-pointer rounded-md hover:outline-2 hover:outline-gray-400 text-left"
            title="Edit edgework"
            onClick={() => setEdgeworkModalIsOpen(true)}
          >
            <Edgework bomb={fieldsToBomb(bombs[selected])} />
          </button>
        )}
      </div>
    </header>
  );
};

/** The Timer tool's timers, if they're shown in the menu bar. */
const MenuBarTimers = ({ onClick }: { onClick: () => void }) => {
  const shown = useSetting("timerInMenuBar");
  const { timers, strikes, now } = useTimers();
  if (!shown || timers.length === 0) return null;
  const rate = getTimerRate(strikes);
  return (
    <button
      type="button"
      className="flex gap-3 text-white border-2 border-white rounded-md px-2 py-1 cursor-pointer hover:border-gray-400 tabular-nums"
      title="Open the Timer tool"
      onClick={onClick}
    >
      {timers.map((timer) => {
        const timeLeft = getTimeLeft(timer, rate, now);
        return (
          <span key={timer.id} className={timeLeft < 0 ? "text-red-400" : ""}>
            {formatTimeLeft(timeLeft)}
          </span>
        );
      })}
      {strikes > 0 && <span className="text-gray-400">{rate}×</span>}
    </button>
  );
};

/** The Counter tool's counters, if they're shown in the menu bar, with buttons to change them. */
const MenuBarCounters = ({ onClick }: { onClick: () => void }) => {
  const shown = useSetting("counterInMenuBar");
  const counters = useCounters();
  if (!shown) return null;
  return counters.map((counter) => {
    const name = counter.name || "Counter";
    const limit = getLimit(counter);
    const atLimit = isAtLimit(counter);
    return (
      <div
        key={counter.id}
        className="flex items-center gap-1 text-white border-2 border-white rounded-md px-2 py-1"
      >
        <button
          type="button"
          className="max-w-32 truncate cursor-pointer hover:text-gray-400"
          title={`${name} (open the Counter tool)`}
          onClick={onClick}
        >
          {name}
        </button>
        <button
          type="button"
          className="p-1 cursor-pointer hover:text-red-400"
          title={`Decrease ${name}`}
          onClick={() => changeCount(counter.id, -1)}
        >
          <Minus size={14} />
        </button>
        <span
          className={`min-w-6 text-center font-bold tabular-nums ${
            atLimit ? "text-green-400" : ""
          }`}
        >
          {counter.count}
          {limit !== undefined && `/${limit}`}
        </span>
        <button
          type="button"
          className="p-1 cursor-pointer hover:text-green-400 disabled:opacity-40 disabled:cursor-default disabled:hover:text-white"
          title={`Increase ${name}`}
          disabled={atLimit}
          onClick={() => changeCount(counter.id, 1)}
        >
          <Plus size={14} />
        </button>
      </div>
    );
  });
};

export default Header;
