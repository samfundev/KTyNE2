import { Minus, Plus, SquarePlus, SquareX } from "lucide-react";
import { useEffect, useState } from "react";
import audioSound from "./../alarm.mp3";

type TimerInfo = {
  id: string;
  /** Bomb time left (in seconds) at `since` */
  remaining: number;
  /** When `remaining` was measured (performance.now()) */
  since: number;
  /** It's run out (and is about to be removed) */
  finished: boolean;
};

const timerAudio = new Audio(audioSound);

const MAX_STRIKES = 4;
/** How long a finished timer stays on screen */
const FINISHED_DISPLAY_TIME = 5000;

/** How fast the bomb's timer runs, like the game: 1.25× with 1 strike, 1.5× with 2, 1.75× with 3, 2× with more. */
const getTimerRate = (strikes: number) =>
  1 + Math.min(strikes, MAX_STRIKES) * 0.25;

const getTimeLeft = (timer: TimerInfo, rate: number, now: number) =>
  Math.max(0, timer.remaining - ((now - timer.since) / 1000) * rate);

const TimerPopup = () => {
  const [timerInput, setTimerInput] = useState<string>("");
  const [inputError, setInputError] = useState(false);
  const [timers, setTimers] = useState<TimerInfo[]>([]);
  const [strikeCount, setStrikeCount] = useState<number>(0);
  const [now, setNow] = useState(() => performance.now());
  const rate = getTimerRate(strikeCount);

  const running = timers.some((timer) => !timer.finished);
  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => setNow(performance.now()), 50);
    return () => clearInterval(interval);
  }, [running]);

  // Finish the timers that have run out
  useEffect(() => {
    const finishedIds = timers
      .filter((timer) => !timer.finished && getTimeLeft(timer, rate, now) <= 0)
      .map((timer) => timer.id);
    if (finishedIds.length === 0) return;
    timerAudio.play();
    setTimers((timers) =>
      timers.map((timer) =>
        finishedIds.includes(timer.id)
          ? { ...timer, remaining: 0, finished: true }
          : timer
      )
    );
    setTimeout(
      () =>
        setTimers((timers) =>
          timers.filter((timer) => !finishedIds.includes(timer.id))
        ),
      FINISHED_DISPLAY_TIME
    );
  }, [timers, rate, now]);

  const changeStrikes = (change: number) => {
    const newStrikeCount = Math.max(
      0,
      Math.min(MAX_STRIKES, strikeCount + change)
    );
    if (newStrikeCount === strikeCount) return;
    // Measure the time left at the old speed, so the new speed only applies from now
    const changedAt = performance.now();
    setTimers((timers) =>
      timers.map((timer) => ({
        ...timer,
        remaining: getTimeLeft(timer, rate, changedAt),
        since: changedAt,
      }))
    );
    setNow(changedAt);
    setStrikeCount(newStrikeCount);
  };

  const createNewTimer = () => {
    const length = parseTimerInput(timerInput || "5:00");
    if (length === undefined) {
      setInputError(true);
      return;
    }
    const createdAt = performance.now();
    setTimers((timers) => [
      ...timers,
      {
        id: crypto.randomUUID(),
        remaining: length,
        since: createdAt,
        finished: false,
      },
    ]);
    setNow(createdAt);
    setTimerInput("");
  };

  return (
    <>
      <div className={`flex gap-3 w-full border-b-2 border-bg`}>
        <div>
          <p>Strikes</p>
          <p className="flex gap-3">
            <Minus
              size="16"
              className="hover:text-red-500 cursor-pointer"
              onClick={() => changeStrikes(-1)}
            />
            {strikeCount >= MAX_STRIKES ? `${MAX_STRIKES}+` : strikeCount}
            <Plus
              size="16"
              className="hover:text-red-500 cursor-pointer"
              onClick={() => changeStrikes(1)}
            />
          </p>
          {strikeCount > 0 && (
            <p className="text-xs text-gray-400 text-center">{rate}× speed</p>
          )}
        </div>
        <div>
          <p>Set Timer</p>
          <div>
            <div className="flex gap-2">
              <input
                type="text"
                name="timer-input"
                id="timer-input"
                placeholder="5m30s"
                title="For example 5m30s, 1h, 5:30 or 1:05:30"
                value={timerInput}
                onChange={(e) => {
                  setTimerInput(e.target.value);
                  setInputError(false);
                }}
                className={`border-bg bg-bg cancel-drag w-20 mb-2 pl-1 ${
                  inputError ? "text-red-600" : "text-jet"
                }`}
                onKeyDown={(e) => {
                  if (e && e.key === "Enter") createNewTimer();
                }}
              />
              <SquarePlus
                className="hover:text-green-500 cancel-drag cursor-pointer"
                onClick={createNewTimer}
              />
            </div>
            {inputError && (
              <p className="text-xs text-red-400">
                Try 5m30s, 1h, 5:30 or 1:05:30
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="mt-2">
        {timers.map((timer) => {
          const timeLeft = getTimeLeft(timer, rate, now);
          return (
            <div key={timer.id} className="flex gap-2">
              <p
                className={`cancel-drag w-20 pl-1 tabular-nums ${
                  timeLeft < 60 ? "text-red-500" : "text-bg"
                }`}
              >
                {formatTimeLeft(timeLeft)}
              </p>
              <SquareX
                className="hover:text-red-500 cancel-drag cursor-pointer"
                onClick={() =>
                  setTimers((timers) =>
                    timers.filter(({ id }) => id !== timer.id)
                  )
                }
              />
            </div>
          );
        })}
      </div>
    </>
  );
};

/**
 * A timer's length in seconds, from e.g. "5m30s", "1h", "1h5m", "90s", "5" (minutes),
 * "5:30" (m:ss) or "1:05:30" (h:mm:ss); undefined if it isn't a time.
 */
const parseTimerInput = (input: string): number | undefined => {
  const text = input.trim().toLowerCase();
  const number = String.raw`(\d+(?:\.\d+)?)`;

  const clock = text.match(new RegExp(String.raw`^(?:${number}:)?${number}:${number}$`));
  if (clock) {
    const [, hours = "0", minutes, seconds] = clock;
    return +hours * 3600 + +minutes * 60 + +seconds;
  }

  // A number with no unit is in minutes ("5", "1h30"), except after minutes ("5m30" is 5m30s)
  const units = text.match(
    new RegExp(String.raw`^(?:${number}\s*h)?\s*(?:${number}\s*m)?\s*(?:${number}\s*(s)?)?$`)
  );
  if (!units || text === "") return undefined;
  const [, hours, minutes, last, secondsUnit] = units;
  let seconds = +(hours ?? 0) * 3600 + +(minutes ?? 0) * 60;
  if (last !== undefined)
    seconds += secondsUnit || minutes !== undefined ? +last : +last * 60;
  return seconds > 0 ? seconds : undefined;
};

/** Like the bomb: h:mm:ss, m:ss, or ss.cc in the last minute. */
const formatTimeLeft = (timeLeft: number) => {
  if (timeLeft < 60) {
    const centiseconds = Math.floor(timeLeft * 100);
    return `${String(Math.floor(centiseconds / 100)).padStart(2, "0")}.${String(
      centiseconds % 100
    ).padStart(2, "0")}`;
  }
  const seconds = Math.floor(timeLeft);
  const pad = (value: number) => String(value).padStart(2, "0");
  if (seconds >= 3600)
    return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
  return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
};

export default TimerPopup;
