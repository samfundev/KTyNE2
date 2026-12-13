import { useState } from "react";
import { Minus, Plus, RotateCcw, Trash2 } from "lucide-react";

type CounterBar = {
  id: string;
  name: string;
  count: number;
  limit: string;
};

const Counter = () => {
  const [bars, setBars] = useState<CounterBar[]>([
    { id: crypto.randomUUID(), name: "Counter 1", count: 0, limit: "" },
  ]);

  const addBar = () => {
    setBars((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: "Counter " + (prev.length + 1),
        count: 0,
        limit: "",
      },
    ]);
  };

  const removeBar = (id: string) => {
    setBars((prev) => prev.filter((bar) => bar.id !== id));
  };

  const updateName = (id: string, name: string) => {
    setBars((prev) =>
      prev.map((bar) => (bar.id === id ? { ...bar, name } : bar))
    );
  };

  const updateLimit = (id: string, limit: string) => {
    setBars((prev) =>
      prev.map((bar) => {
        if (bar.id !== id) return bar;
        const parsed = parseInt(limit, 10);
        const clampedCount =
          !isNaN(parsed) && bar.count > parsed ? parsed : bar.count;
        return { ...bar, limit, count: clampedCount };
      })
    );
  };

  const changeCount = (id: string, delta: number) => {
    setBars((prev) =>
      prev.map((bar) => {
        if (bar.id !== id) return bar;
        const parsedLimit = parseInt(bar.limit, 10);
        const hasLimit = bar.limit.trim() !== "" && !isNaN(parsedLimit);
        let nextCount = bar.count + delta;
        if (hasLimit && nextCount > parsedLimit) {
          nextCount = parsedLimit;
        }
        return { ...bar, count: nextCount };
      })
    );
  };

  const resetCount = (id: string) => {
    setBars((prev) =>
      prev.map((bar) => (bar.id === id ? { ...bar, count: 0 } : bar))
    );
  };

  return (
    <div className="w-full h-full flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <button
          type="button"
          onClick={addBar}
          className="border-2 border-white px-2 py-1 rounded-md cursor-pointer hover:text-gray-400 hover:border-gray-400 flex items-center gap-1 text-sm"
        >
          <Plus size={16} /> Add Counter
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
        {bars.map((bar) => {
          const parsedLimit = parseInt(bar.limit, 10);
          const hasLimit = bar.limit.trim() !== "" && !isNaN(parsedLimit);
          const atLimit = hasLimit && bar.count >= parsedLimit;

          return (
            <div
              key={bar.id}
              className="flex flex-wrap items-center gap-2 border border-gray-500 rounded-md p-2 bg-black/20"
            >
              <input
                type="text"
                value={bar.name}
                placeholder="Label..."
                onChange={(e) => updateName(bar.id, e.target.value)}
                className="flex-1 min-w-24 bg-transparent border-b border-gray-400 px-1 py-0.5 text-white focus:outline-none focus:border-white"
              />

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => changeCount(bar.id, -1)}
                  title="Decrease"
                  className="border border-white rounded p-1 cursor-pointer hover:text-gray-400 hover:border-gray-400"
                >
                  <Minus size={14} />
                </button>

                <span
                  className={
                    "min-w-12 text-center font-bold text-lg " +
                    (atLimit ? "text-green-400" : "text-white")
                  }
                >
                  {bar.count}
                  {hasLimit ? "/" + parsedLimit : ""}
                </span>

                <button
                  type="button"
                  onClick={() => changeCount(bar.id, 1)}
                  disabled={atLimit}
                  title="Increase"
                  className="border border-white rounded p-1 cursor-pointer hover:text-gray-400 hover:border-gray-400 disabled:opacity-30 disabled:cursor-default"
                >
                  <Plus size={14} />
                </button>
              </div>

              <input
                type="number"
                value={bar.limit}
                placeholder="Limit"
                title="Optional max limit"
                onChange={(e) => updateLimit(bar.id, e.target.value)}
                className="w-16 bg-transparent border border-gray-500 rounded px-1.5 py-0.5 text-sm text-white text-center focus:outline-none focus:border-white"
              />

              <button
                type="button"
                onClick={() => resetCount(bar.id)}
                title="Reset count"
                className="p-1 text-gray-400 hover:text-white cursor-pointer"
              >
                <RotateCcw size={14} />
              </button>

              {bars.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeBar(bar.id)}
                  title="Remove bar"
                  className="p-1 text-gray-400 hover:text-red-400 cursor-pointer"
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
