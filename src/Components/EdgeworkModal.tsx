import { ReactNode, SyntheticEvent, useRef, useState } from "react";
import Edgework from "./Edgework";
import CustomDialog, {
  CustomDialogButton,
  CustomDialogTitle,
} from "./CustomDialog";
import {
  EdgeworkFields,
  formatEdgework,
  parseEdgeworkString,
  parseInds,
  parsePorts,
} from "../Utils/EdgeworkUtils";
import LabelInput from "./LabelInput";
import { setSetting, useSetting } from "../Utils/Settings";

const EdgeworkModal = ({
  edgeworkModalIsOpen,
  setEdgeworkModalIsOpen,
  setEdgework,
}: {
  edgeworkModalIsOpen: boolean;
  setEdgeworkModalIsOpen: (newVal: boolean) => void;
  setEdgework: (newVal: ReactNode) => void;
}) => {
  const [batteries, setBatteries] = useState<number | null>(null);
  const [holders, setHolders] = useState<number | null>(null);
  const [litInds, setLitInds] = useState<string>("");
  const [unlitInds, setUnlitInds] = useState<string>("");
  const [portPlates, setPortPlates] = useState<string>("");
  const [serial, setSerial] = useState("");
  const singleField = useSetting("edgeworkSingleField");
  const [edgeworkText, setEdgeworkText] = useState("");

  const firstInputRef = useRef<HTMLInputElement>(null);

  const formFields: EdgeworkFields = {
    batteries,
    holders,
    litInds,
    unlitInds,
    portPlates,
    serial,
  };
  // In single-field mode, the edgework comes from the text field
  const fields = singleField ? parseEdgeworkString(edgeworkText) : formFields;

  const setFormFields = (newFields: EdgeworkFields) => {
    setBatteries(newFields.batteries);
    setHolders(newFields.holders);
    setLitInds(newFields.litInds);
    setUnlitInds(newFields.unlitInds);
    setPortPlates(newFields.portPlates);
    setSerial(newFields.serial);
  };

  // Carry what's been entered over when switching modes
  const toggleSingleField = () => {
    if (singleField) setFormFields(parseEdgeworkString(edgeworkText));
    else setEdgeworkText(isEmpty(formFields) ? "" : formatEdgework(formFields));
    setSetting("edgeworkSingleField", !singleField);
    setTimeout(() => firstInputRef.current?.focus());
  };

  const renderEdgework = () => (
    <Edgework
      batteries={fields.batteries || 0}
      holders={fields.holders || 0}
      litInds={parseInds(fields.litInds)}
      unlitInds={parseInds(fields.unlitInds)}
      portPlates={parsePorts(fields.portPlates)}
      serial={fields.serial}
    />
  );

  const handleFormSubmit = (e: SyntheticEvent) => {
    e.preventDefault();
    setEdgeworkModalIsOpen(false);
    setEdgework(renderEdgework());
  };

  const resetEdgework = () => {
    setBatteries(null);
    setHolders(null);
    setLitInds("");
    setUnlitInds("");
    setPortPlates("");
    setSerial("");
    setEdgeworkText("");
    setEdgework(null);
    firstInputRef.current?.focus();
  };

  const widgetCount =
    (fields.holders || 0) +
    parseInds(fields.litInds).length +
    parseInds(fields.unlitInds).length +
    parsePorts(fields.portPlates).length;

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
            <LabelInput
              ref={firstInputRef}
              labelText="Edgework"
              id="edgework-text-input"
              placeholder="ex: 2B 1H // *FRK SND // [DVI, RJ45] [] // AB1CD2"
              inputClassName="!w-125"
              value={edgeworkText}
              autoFocus={true}
              setValue={(newVal) => setEdgeworkText(newVal)}
            />
            <p className="text-sm text-gray-500 mt-1 w-125">
              Batteries and holders (2B 1H, 2 in 1 or 2/1), indicators (lit ones
              with a *, or in capitals if there are no *), port plates in brackets,
              and the serial number, in any order.
            </p>
          </div>
        ) : (
        <>
        <div className="flex justify-center gap-2">
          <LabelInput
            ref={firstInputRef}
            labelText="Batteries"
            id="battery-input"
            placeholder="0"
            type="number"
            inputClassName="!w-32"
            min={0}
            max={10}
            value={batteries}
            autoFocus={true}
            setValue={(newVal) => setBatteries(parseInt(newVal))}
          />
          <LabelInput
            labelText="Holders"
            id="battery-holder-input"
            placeholder="0"
            type="number"
            inputClassName="!w-32"
            value={holders}
            min={0}
            max={10}
            setValue={(newVal) => setHolders(parseInt(newVal))}
          />
        </div>
        <div className="flex justify-center gap-2 w-125">
          <LabelInput
            labelText="Lit Indicators"
            id="lit-inds"
            placeholder="ex: FRK CLR"
            value={litInds}
            setValue={(newVal) => setLitInds(newVal)}
          />
          <LabelInput
            labelText="Unlit Indicators"
            id="unlit-inds"
            placeholder="ex: SIG NSA"
            value={unlitInds}
            setValue={(newVal) => setUnlitInds(newVal)}
          />
        </div>
        <LabelInput
          labelText="Ports"
          id="ports-input"
          placeholder="ex: (dvi ps2) (para serial) (empty)"
          inputClassName="!w-125"
          value={portPlates}
          setValue={(newVal) => setPortPlates(newVal)}
        />
        <LabelInput
          labelText="Serial Number"
          id="serial-input"
          inputClassName="!w-20"
          value={serial}
          setValue={(newVal) => setSerial(newVal)}
          minlength={6}
          maxlength={6}
        />
        </>
        )}
        <p
          className={`${
            widgetCount === 5 ? "text-green-600" : "text-red-500"
          } mt-2`}
        >
          {widgetCount !== 5
            ? `Warning: ${widgetCount < 5 ? "Less" : "More"} than 5 widgets. `
            : "Exactly 5 widgets"}
        </p>
        <div className="pt-2 flex gap-2">
          <CustomDialogButton onClick={() => setEdgeworkModalIsOpen(false)}>
            Close
          </CustomDialogButton>
          <CustomDialogButton onClick={resetEdgework}>Reset</CustomDialogButton>
          <CustomDialogButton type="submit">Submit</CustomDialogButton>
        </div>
        <div className="mt-2 p-4 pt-2 bg-jet w-115 min-h-40 max-h-80 overflow-auto overflow-x-hidden">
          {renderEdgework()}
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
