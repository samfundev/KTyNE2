import { useSyncExternalStore } from "react";

type CounterInfo = {
  id: string;
  name: string;
  count: number;
  /** The highest it can count to, as typed (empty for no limit) */
  limit: string;
};

const newCounter = (number: number): CounterInfo => ({
  id: crypto.randomUUID(),
  name: `Counter ${number}`,
  count: 0,
  limit: "",
});

/** The Counter tool's counters, shared with the menu bar (and kept when the tool's tab is closed). */
let counters: CounterInfo[] = [newCounter(1)];
const listeners = new Set<() => void>();

const setCounters = (newCounters: CounterInfo[]) => {
  counters = newCounters;
  listeners.forEach((listener) => listener());
};

/** A counter's limit as a number; undefined if it doesn't have one. */
const getLimit = ({ limit }: CounterInfo): number | undefined => {
  const parsed = parseInt(limit, 10);
  return isNaN(parsed) ? undefined : parsed;
};

const isAtLimit = (counter: CounterInfo) =>
  counter.count >= (getLimit(counter) ?? Infinity);

const addCounter = () =>
  setCounters([...counters, newCounter(counters.length + 1)]);

const removeCounter = (id: string) =>
  setCounters(counters.filter((counter) => counter.id !== id));

/** Changes a counter, keeping its count within its limit. */
const updateCounter = (
  id: string,
  change: (counter: CounterInfo) => Partial<CounterInfo>
) =>
  setCounters(
    counters.map((counter) => {
      if (counter.id !== id) return counter;
      const next = { ...counter, ...change(counter) };
      return { ...next, count: Math.min(next.count, getLimit(next) ?? Infinity) };
    })
  );

const changeCount = (id: string, delta: number) =>
  updateCounter(id, ({ count }) => ({ count: count + delta }));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The counters, which re-render the component when they change. */
const useCounters = () => useSyncExternalStore(subscribe, () => counters);

export {
  addCounter,
  changeCount,
  getLimit,
  isAtLimit,
  removeCounter,
  updateCounter,
  useCounters,
};
