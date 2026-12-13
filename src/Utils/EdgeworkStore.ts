import { useSyncExternalStore } from "react";
import { EdgeworkFields } from "./EdgeworkUtils";

/** The submitted edgework of each bomb, and which bomb is shown in the header. */
type EdgeworkState = { bombs: EdgeworkFields[]; selected: number };

const STORAGE_KEY = "KTyNE:edgework";
const EMPTY: EdgeworkState = { bombs: [], selected: 0 };

const isFields = (value: unknown): value is EdgeworkFields =>
  typeof value === "object" &&
  value !== null &&
  ["litInds", "unlitInds", "portPlates", "serial"].every(
    (key) => typeof (value as Record<string, unknown>)[key] === "string"
  );

const load = (): EdgeworkState => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (Array.isArray(saved?.bombs) && saved.bombs.every(isFields))
      return {
        bombs: saved.bombs,
        selected: Math.min(Math.max(0, +saved.selected || 0), Math.max(0, saved.bombs.length - 1)),
      };
  } catch {
    // Start again with a corrupt value
  }
  return EMPTY;
};

let state = load();
const listeners = new Set<() => void>();

const setState = (newState: EdgeworkState) => {
  state = newState;
  if (newState.bombs.length === 0) localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
  listeners.forEach((listener) => listener());
};

/** Saves the edgework of every bomb (keeping the selected bomb, if it's still there). */
const setBombs = (bombs: EdgeworkFields[]) =>
  setState({ bombs, selected: Math.min(state.selected, Math.max(0, bombs.length - 1)) });

/** Shows the bomb's edgework in the header. */
const selectBomb = (selected: number) => setState({ ...state, selected });

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getEdgework = () => state;

/** The submitted edgework, which re-renders the component when it changes. */
const useEdgework = () => useSyncExternalStore(subscribe, getEdgework);

export { getEdgework, setBombs, selectBomb, useEdgework };
export type { EdgeworkState };
