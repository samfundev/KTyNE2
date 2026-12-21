import { useSyncExternalStore } from "react";
import audioSound from "./../alarm2.mp3";

type TimerInfo = {
  id: string;
  /** Bomb time left (in seconds) at `since` */
  remaining: number;
  /** When `remaining` was measured (performance.now()) */
  since: number;
  /** It's run out (and keeps counting into negative numbers) */
  finished: boolean;
};

/** The Timer tool's timers, shared with the menu bar (and kept when the tool's tab is closed). */
type TimerState = { timers: TimerInfo[]; strikes: number; now: number };

const MAX_STRIKES = 4;

const timerAudio = new Audio(audioSound);

/** How fast the bomb's timer runs, like the game: 1.25× with 1 strike, 1.5× with 2, 1.75× with 3, 2× with more. */
const getTimerRate = (strikes: number) =>
  1 + Math.min(strikes, MAX_STRIKES) * 0.25;

const getTimeLeft = (timer: TimerInfo, rate: number, now: number) =>
  timer.remaining - ((now - timer.since) / 1000) * rate;

let state: TimerState = { timers: [], strikes: 0, now: performance.now() };
const listeners = new Set<() => void>();
let interval: ReturnType<typeof setInterval> | undefined;

const setState = (newState: TimerState) => {
  state = newState;
  // Tick while there are timers (finished ones keep counting down)
  if (state.timers.length > 0 && interval === undefined)
    interval = setInterval(tick, 50);
  else if (state.timers.length === 0 && interval !== undefined) {
    clearInterval(interval);
    interval = undefined;
  }
  listeners.forEach((listener) => listener());
};

const tick = () => {
  const now = performance.now();
  const rate = getTimerRate(state.strikes);
  let ranOut = false;
  const timers = state.timers.map((timer) => {
    if (timer.finished || getTimeLeft(timer, rate, now) > 0) return timer;
    ranOut = true;
    return { ...timer, finished: true };
  });
  if (ranOut) timerAudio.play();
  setState({ ...state, timers: ranOut ? timers : state.timers, now });
};

const addTimer = (seconds: number) => {
  const now = performance.now();
  setState({
    ...state,
    timers: [
      ...state.timers,
      { id: crypto.randomUUID(), remaining: seconds, since: now, finished: false },
    ],
    now,
  });
};

const removeTimer = (id: string) => {
  setState({ ...state, timers: state.timers.filter((timer) => timer.id !== id) });
  timerAudio.pause();
};

const changeStrikes = (change: number) => {
  const strikes = Math.max(0, Math.min(MAX_STRIKES, state.strikes + change));
  if (strikes === state.strikes) return;
  // Measure the time left at the old speed, so the new speed only applies from now
  const now = performance.now();
  const rate = getTimerRate(state.strikes);
  setState({
    strikes,
    timers: state.timers.map((timer) => ({
      ...timer,
      remaining: getTimeLeft(timer, rate, now),
      since: now,
    })),
    now,
  });
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The timers, which re-render the component as they count down. */
const useTimers = () => useSyncExternalStore(subscribe, () => state);

/** Like the bomb: h:mm:ss, m:ss, or ss.s in the last minute; a minus sign once it's run out. */
const formatTimeLeft = (timeLeft: number): string => {
  if (timeLeft < 0) return "-" + formatTimeLeft(-timeLeft);
  if (timeLeft < 60) return timeLeft.toFixed(1);
  const seconds = Math.floor(timeLeft);
  const pad = (value: number) => String(value).padStart(2, "0");
  if (seconds >= 3600)
    return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
  return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
};

export {
  addTimer,
  changeStrikes,
  formatTimeLeft,
  getTimeLeft,
  getTimerRate,
  MAX_STRIKES,
  removeTimer,
  useTimers,
};
export type { TimerInfo };
