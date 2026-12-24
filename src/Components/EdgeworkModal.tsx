import { SyntheticEvent, useEffect, useRef, useState } from "react";
import { InfoIcon, Plus, Trash2 } from "lucide-react";
import Edgework from "./Edgework";
import CustomDialog, {
  CustomDialogButton,
  CustomDialogTitle,
} from "./CustomDialog";
import {
  EdgeworkFields,
  formatEdgework,
  parseEdgeworkString,
  fieldsToBomb,
  countWidgets,
} from "../Utils/EdgeworkUtils";
import LabelInput from "./LabelInput";
import {
  getSetting,
  isValidRuleSeed,
  setSetting,
  useSetting,
} from "../Utils/Settings";
import { getEdgework, selectBomb, setBombs } from "../Utils/EdgeworkStore";

const EMPTY_FIELDS: EdgeworkFields = {
  batteries: null,
  holders: null,
  litInds: "",
  unlitInds: "",
  portPlates: "",
  serial: "",
};

/** One bomb per line */
const formatBombs = (bombs: EdgeworkFields[]) =>
  bombs
    .filter((bomb) => !isEmpty(bomb))
    .map(formatEdgework)
    .join("\n");

const parseBombs = (text: string) =>
  text
    .split("\n")
    .filter((line) => line.trim())
    .map(parseEdgeworkString);

/** The index of each line that has a bomb on it */
const bombLines = (lines: string[]) =>
  lines.flatMap((line, index) => (line.trim() ? [index] : []));

const EdgeworkModal = ({
  edgeworkModalIsOpen,
  setEdgeworkModalIsOpen,
  focusRuleSeed = false,
}: {
  edgeworkModalIsOpen: boolean;
  setEdgeworkModalIsOpen: (newVal: boolean) => void;
  /** Start in the rule seed field rather than the first edgework field. */
  focusRuleSeed?: boolean;
}) => {
  // The form's bombs (starting with the saved edgework), and the one being edited
  const [drafts, setDrafts] = useState<EdgeworkFields[]>(() =>
    getEdgework().bombs.length > 0 ? getEdgework().bombs : [EMPTY_FIELDS]
  );
  const [current, setCurrent] = useState(() => getEdgework().selected);
  const singleField = useSetting("edgeworkSingleField");
  const [edgeworkText, setEdgeworkText] = useState(() =>
    formatBombs(getEdgework().bombs)
  );

  // The rule seed applies to every bomb ("" for the normal rules, seed 1)
  const seedText = (seed: number) => (seed === 1 ? "" : String(seed));
  const [ruleSeed, setRuleSeed] = useState(() =>
    seedText(getSetting("ruleSeed"))
  );
  const parsedRuleSeed = ruleSeed.trim() === "" ? 1 : Number(ruleSeed);
  const ruleSeedIsValid = isValidRuleSeed(parsedRuleSeed);

  // Opening the dialog edits the bomb shown in the header, starting again from the saved edgework
  // if it's changed (unsubmitted changes are kept otherwise)
  const [wasOpen, setWasOpen] = useState(edgeworkModalIsOpen);
  const [syncedBombs, setSyncedBombs] = useState(() => getEdgework().bombs);
  if (edgeworkModalIsOpen !== wasOpen) {
    setWasOpen(edgeworkModalIsOpen);
    const { bombs, selected } = getEdgework();
    if (edgeworkModalIsOpen && bombs !== syncedBombs) {
      setSyncedBombs(bombs);
      setDrafts(bombs.length > 0 ? bombs : [EMPTY_FIELDS]);
      setEdgeworkText(formatBombs(bombs));
    }
    if (edgeworkModalIsOpen) {
      setCurrent(Math.max(0, Math.min(selected, bombs.length - 1)));
      setRuleSeed(seedText(getSetting("ruleSeed")));
    }
  }

  const firstInputRef = useRef<HTMLInputElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const bombListRef = useRef<HTMLDivElement>(null);
  const ruleSeedRef = useRef<HTMLInputElement>(null);

  // After the first field's autofocus
  useEffect(() => {
    if (!edgeworkModalIsOpen || !focusRuleSeed) return;
    ruleSeedRef.current?.focus();
    ruleSeedRef.current?.select();
  }, [edgeworkModalIsOpen, focusRuleSeed]);

  // Keep the selected bomb in view (like a new one at the bottom)
  useEffect(() => {
    const list = bombListRef.current;
    const selected = list?.querySelector("[aria-pressed=true]");
    if (!list || !selected) return;
    const { top, bottom } = selected.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    if (bottom > listRect.bottom) list.scrollTop += bottom - listRect.bottom;
    else if (top < listRect.top) list.scrollTop -= listRect.top - top;
  }, [current, edgeworkModalIsOpen, drafts, edgeworkText]);

  const fields = drafts[current] ?? EMPTY_FIELDS;
  const setField = <K extends keyof EdgeworkFields>(
    key: K,
    value: EdgeworkFields[K]
  ) =>
    setDrafts((drafts) =>
      drafts.map((draft, index) =>
        index === current ? { ...draft, [key]: value } : draft
      )
    );

  // In single-field mode, the bombs come from the text field (a line each)
  const bombFields = singleField ? parseBombs(edgeworkText) : drafts;

  // Carry what's been entered over when switching modes
  const toggleSingleField = () => {
    if (singleField) {
      const bombs = parseBombs(edgeworkText);
      setDrafts(bombs.length > 0 ? bombs : [EMPTY_FIELDS]);
      setCurrent(Math.min(current, Math.max(0, bombs.length - 1)));
    } else {
      setEdgeworkText(formatBombs(drafts));
      // Empty bombs are dropped
      setCurrent(
        drafts.slice(0, current).filter((bomb) => !isEmpty(bomb)).length
      );
    }
    setSetting("edgeworkSingleField", !singleField);
    setTimeout(() =>
      (singleField ? firstInputRef : textAreaRef).current?.focus()
    );
  };

  const handleFormSubmit = (e: SyntheticEvent) => {
    e.preventDefault();
    if (!ruleSeedIsValid) return;
    setEdgeworkModalIsOpen(false);
    if (parsedRuleSeed !== getSetting("ruleSeed"))
      setSetting("ruleSeed", parsedRuleSeed);
    // Empty bombs (like a new one that wasn't filled in) aren't kept
    const bombs = bombFields.filter((bomb) => !isEmpty(bomb));
    const shownBomb = bombFields
      .slice(0, current)
      .filter((bomb) => !isEmpty(bomb)).length;
    setBombs(bombs);
    if (bombs.length > 0) selectBomb(Math.min(shownBomb, bombs.length - 1));
  };

  const resetEdgework = () => {
    setDrafts([EMPTY_FIELDS]);
    setCurrent(0);
    setEdgeworkText("");
    setBombs([]);
    setRuleSeed("");
    setSetting("ruleSeed", 1);
    (singleField ? textAreaRef : firstInputRef).current?.focus();
  };

  /** Puts the text field's cursor at the end of a line */
  const focusLine = (text: string, line: number) =>
    setTimeout(() => {
      const textArea = textAreaRef.current;
      if (!textArea) return;
      const end = text
        .split("\n")
        .slice(0, line + 1)
        .join("\n").length;
      textArea.focus();
      textArea.setSelectionRange(end, end);
    });

  const selectDraft = (index: number) => {
    setCurrent(index);
    if (singleField)
      focusLine(edgeworkText, bombLines(edgeworkText.split("\n"))[index]);
  };

  // Moving around the text field selects the bomb on that line
  const selectLineAtCursor = (textArea: HTMLTextAreaElement) => {
    const lines = textArea.value.split("\n");
    const line =
      textArea.value.slice(0, textArea.selectionStart).split("\n").length - 1;
    if (lines[line].trim()) setCurrent(bombLines(lines).indexOf(line));
  };

  const addBomb = () => {
    if (singleField) {
      const text = edgeworkText.trimEnd();
      const newText = text ? text + "\n" : "";
      setEdgeworkText(newText);
      setCurrent(bombFields.length);
      focusLine(newText, newText.split("\n").length - 1);
    } else {
      setDrafts([...drafts, EMPTY_FIELDS]);
      setCurrent(drafts.length);
      setTimeout(() => firstInputRef.current?.focus());
    }
  };

  const removeBomb = () => {
    if (singleField) {
      const lines = edgeworkText.split("\n");
      const line = bombLines(lines)[current];
      setEdgeworkText(lines.filter((_, index) => index !== line).join("\n"));
    } else {
      const remaining = drafts.filter((_, index) => index !== current);
      setDrafts(remaining.length > 0 ? remaining : [EMPTY_FIELDS]);
    }
    setCurrent(Math.max(0, Math.min(current, bombFields.length - 2)));
  };

  const ruleSeedInput = (
    <div className="flex flex-col items-center gap-1">
      <LabelInput
        labelText={
          <>
            Rule seed
            <span title="Open manuals reload when changed.">
              <InfoIcon className="inline align-text-bottom ml-1" />
            </span>
          </>
        }
        ref={ruleSeedRef}
        id="rule-seed-input"
        type="text"
        inputMode="numeric"
        placeholder="1"
        min={1}
        inputClassName={`${ruleSeedIsValid ? "" : "!border-red-500"}`}
        value={ruleSeed}
        setValue={setRuleSeed}
        inline
      />
    </div>
  );

  return (
    <CustomDialog
      open={edgeworkModalIsOpen}
      onClose={() => setEdgeworkModalIsOpen(false)}
      closeOnEscape={false}
    >
      <form onSubmit={handleFormSubmit} className="flex flex-col items-center">
        <CustomDialogTitle>Edgework</CustomDialogTitle>
        <label className="flex items-center gap-2 -mt-6 mb-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={singleField}
            onChange={toggleSingleField}
          />
          Enter on one line
        </label>
        {singleField ? (
          <div className="flex flex-col items-center">
            <label htmlFor="edgework-text-input" className="text-xl mt-2">
              Edgework
              <span title="Batteries and holders (2B 1H, 2 in 1 or 2/1), indicators (lit ones with a *, or in capitals if there are no *; FRK:red for a colour), port plates in brackets, and the serial number, in any order. One line for each bomb; Ctrl+Enter to submit.">
                <InfoIcon className="inline align-text-bottom ml-1" />
              </span>
            </label>
            <textarea
              ref={textAreaRef}
              id="edgework-text-input"
              placeholder={
                "ex: 2B 1H // *FRK SND // [DVI, RJ45] [] // AB1CD2\n(one line for each bomb)"
              }
              className="w-125 border-2 border-black dark:border-gray-400 dark:bg-(--color-dark-field) text-jet dark:text-gray-200 leading-7 pl-1 hover:border-blue-600 focus:border-blue-600 focus:outline-0 resize-none whitespace-pre overflow-x-auto mb-2"
              rows={Math.max(2, edgeworkText.split("\n").length)}
              value={edgeworkText}
              autoFocus={true}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => setEdgeworkText(e.target.value)}
              onSelect={(e) => selectLineAtCursor(e.currentTarget)}
              onKeyDown={(e) => {
                // Enter starts another bomb, so Ctrl+Enter submits
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                  handleFormSubmit(e);
              }}
            />
            {ruleSeedInput}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <LabelInput
              ref={firstInputRef}
              labelText="Batteries"
              id="battery-input"
              placeholder="0"
              type="number"
              min={0}
              max={10}
              value={fields.batteries}
              autoFocus={true}
              setValue={(newVal) => setField("batteries", parseInt(newVal))}
              inline
            />
            <LabelInput
              labelText="Holders"
              id="battery-holder-input"
              placeholder="0"
              type="number"
              value={fields.holders}
              min={0}
              max={10}
              setValue={(newVal) => setField("holders", parseInt(newVal))}
              inline
            />
            <LabelInput
              labelText="Lit"
              id="lit-inds"
              placeholder="ex: FRK CLR"
              value={fields.litInds}
              setValue={(newVal) => setField("litInds", newVal)}
              inline
            />
            <LabelInput
              labelText="Unlit"
              id="unlit-inds"
              placeholder="ex: SIG NSA:blue"
              value={fields.unlitInds}
              setValue={(newVal) => setField("unlitInds", newVal)}
              inline
            />
            <LabelInput
              labelText="Ports"
              id="ports-input"
              placeholder="ex: (dvi ps2) (para serial) (empty) (usb hdmi)"
              className="col-span-2"
              value={fields.portPlates}
              setValue={(newVal) => setField("portPlates", newVal)}
              inline
            />
            <LabelInput
              labelText="Serial Number"
              id="serial-input"
              value={fields.serial}
              setValue={(newVal) => setField("serial", newVal)}
              minlength={6}
              maxlength={6}
              inline
            />
            {ruleSeedInput}
          </div>
        )}
        <div className="pt-2 flex gap-2">
          <CustomDialogButton onClick={() => setEdgeworkModalIsOpen(false)}>
            Close
          </CustomDialogButton>
          <CustomDialogButton onClick={resetEdgework}>Reset</CustomDialogButton>
          <CustomDialogButton type="submit">Submit</CustomDialogButton>
        </div>
        <div className="relative mt-2 w-115">
          <div className="absolute top-2 right-5 z-10 flex gap-2 text-bg">
            <button
              type="button"
              className="cursor-pointer hover:text-green-500"
              title="Add a bomb"
              onClick={addBomb}
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              className="cursor-pointer hover:text-red-500 disabled:opacity-40 disabled:cursor-default disabled:hover:text-bg"
              title="Delete the selected bomb"
              disabled={current >= bombFields.length}
              onClick={removeBomb}
            >
              <Trash2 size={18} />
            </button>
          </div>
          <div
            ref={bombListRef}
            className="p-4 pt-2 bg-jet min-h-40 max-h-80 overflow-auto overflow-x-hidden flex flex-col gap-2"
          >
            {bombFields.map((fields, index) => {
              const bomb = fieldsToBomb(fields);
              const widgetCount = countWidgets(bomb);
              const selected = index === current && bombFields.length > 1;

              return (
                <div
                  key={index}
                  role="button"
                  tabIndex={0}
                  aria-pressed={index === current}
                  title={`Edit bomb ${index + 1}`}
                  className={`p-1 rounded cursor-pointer outline-2 ${
                    selected
                      ? "outline-blue-500"
                      : "outline-transparent hover:outline-gray-500"
                  }`}
                  onClick={() => selectDraft(index)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      selectDraft(index);
                    }
                  }}
                >
                  <p className="text-bg text-sm mb-1">
                    Bomb {index + 1}
                    <span
                      className={`ml-3 ${widgetCount === 5 ? "text-green-600" : "text-yellow-500"}`}
                    >
                      {widgetCount !== 5
                        ? `Warning: ${widgetCount < 5 ? "Less" : "More"} than 5 widgets.`
                        : "Exactly 5 widgets"}
                    </span>
                  </p>
                  <Edgework bomb={bomb} />
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </CustomDialog>
  );
};

export default EdgeworkModal;

const isEmpty = (fields: EdgeworkFields) =>
  !fields.batteries &&
  !fields.holders &&
  !fields.litInds.trim() &&
  !fields.unlitInds.trim() &&
  !fields.portPlates.trim() &&
  !fields.serial.trim();
