import { Minus, Plus, SquarePlus, SquareX } from "lucide-react";
import { useState } from "react";
import { setSetting, useSetting } from "../Utils/Settings";
import {
  addTimer,
  changeStrikes,
  formatTimeLeft,
  getTimeLeft,
  getTimerRate,
  MAX_STRIKES,
  removeTimer,
  useTimers,
} from "../Utils/TimerStore";

const TimerPopup = () => {
  const [timerInput, setTimerInput] = useState<string>("");
  const [inputError, setInputError] = useState(false);
  const { timers, strikes: strikeCount, now } = useTimers();
  const timerInMenuBar = useSetting("timerInMenuBar");
  const rate = getTimerRate(strikeCount);

  const createNewTimer = () => {
    const length = parseTimerInput(timerInput);
    if (length === undefined) {
      setInputError(true);
      return;
    }
    addTimer(length);
    setTimerInput("");
  };

  return (
    <>
      <div className={`flex gap-3 w-full border-b-2 border-bg`}>
        <div>
          <p>Strikes</p>
          <p className="flex gap-3 leading-none">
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
            <p className="text-xs text-gray-500 text-center">{rate}× speed</p>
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
        <label className="ms-auto self-start flex items-center gap-2 mt-2 text-sm cursor-pointer cancel-drag">
          <input
            type="checkbox"
            checked={timerInMenuBar}
            onChange={(e) => setSetting("timerInMenuBar", e.target.checked)}
          />
          Show in menu bar
        </label>
      </div>
      <div>
        {timers.map((timer) => {
          const timeLeft = getTimeLeft(timer, rate, now);
          return (
            <div key={timer.id} className="flex gap-2">
              <p
                className={`cancel-drag w-20 pl-1 tabular-nums ${
                  timeLeft < 0 ? "text-red-500" : ""
                }`}
              >
                {formatTimeLeft(timeLeft)}
              </p>
              <SquareX
                className="hover:text-red-500 cancel-drag cursor-pointer"
                onClick={() => removeTimer(timer.id)}
              />
            </div>
          );
        })}
      </div>
    </>
  );
};

/**
 * A timer's length in seconds, from e.g. "5m30s", "1h", "1h5m", "90s", "5" (seconds),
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

  // A number with no unit is minutes only after hours ("1h5" is 1h5m) unless it has a seconds unit ("1h5s")
  const units = text.match(
    new RegExp(String.raw`^(?:${number}\s*h)?\s*(?:${number}\s*m)?\s*(?:${number}\s*(s)?)?$`)
  );
  if (!units || text === "") return undefined;
  const [, hours, minutes, last, secondsUnit] = units;
  let seconds = +(hours ?? 0) * 3600 + +(minutes ?? 0) * 60;
  if (last !== undefined)
    seconds += hours && !minutes && !secondsUnit ? +last * 60 : +last;
  return seconds > 0 ? seconds : undefined;
};

export default TimerPopup;
