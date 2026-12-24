import { Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  addCounter,
  changeCount,
  getLimit,
  isAtLimit,
  removeCounter,
  updateCounter,
  useCounters,
} from "../Utils/CounterStore";
import { setSetting, useSetting } from "../Utils/Settings";

const Counter = () => {
  const bars = useCounters();
  const counterInMenuBar = useSetting("counterInMenuBar");

  return (
    <div className="w-full h-full flex flex-col gap-2">
      <div className="flex justify-between items-center gap-2">
        <button
          type="button"
          onClick={addCounter}
          className="btn !w-auto flex items-center gap-1 text-sm"
        >
          <Plus size={16} /> Add Counter
        </button>
        <label className="flex items-center gap-2 text-sm cursor-pointer cancel-drag">
          <input
            type="checkbox"
            checked={counterInMenuBar}
            onChange={(e) => setSetting("counterInMenuBar", e.target.checked)}
          />
          Show in menu bar
        </label>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
        {bars.map((bar) => {
          const limit = getLimit(bar);
          const atLimit = isAtLimit(bar);

          return (
            <div
              key={bar.id}
              className="flex flex-wrap items-center gap-2 border border-gray-500 rounded-md p-2 bg-white/20 dark:bg-black/20"
            >
              <input
                type="text"
                value={bar.name}
                placeholder="Label..."
                onChange={(e) => {
                  const name = e.target.value;
                  updateCounter(bar.id, () => ({ name }));
                }}
                className="flex-1 min-w-24 bg-transparent border-b border-gray-400 px-1 py-0.5 focus:outline-none focus:border-white"
              />

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => changeCount(bar.id, -1)}
                  title="Decrease"
                  className="btn"
                >
                  <Minus size={14} />
                </button>

                <span
                  className={
                    "min-w-12 text-center font-bold text-lg " +
                    (atLimit ? "text-green-400" : "")
                  }
                >
                  {bar.count}
                  {limit !== undefined ? "/" + limit : ""}
                </span>

                <button
                  type="button"
                  onClick={() => changeCount(bar.id, 1)}
                  disabled={atLimit}
                  title="Increase"
                  className="btn"
                >
                  <Plus size={14} />
                </button>
              </div>

              <input
                type="number"
                value={bar.limit}
                placeholder="Limit"
                title="Optional max limit"
                onChange={(e) => {
                  const limit = e.target.value;
                  updateCounter(bar.id, () => ({ limit }));
                }}
                className="w-16 bg-transparent border-2 border-gray-500 rounded px-1.5 py-0.5 text-sm text-center focus:outline-none focus:border-white"
              />

              <button
                type="button"
                onClick={() => updateCounter(bar.id, () => ({ count: 0 }))}
                title="Reset count"
                className="btn !w-auto"
              >
                <RotateCcw size={14} />
              </button>

              {bars.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeCounter(bar.id)}
                  title="Remove bar"
                  className="p-1 text-gray-500 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Counter;
