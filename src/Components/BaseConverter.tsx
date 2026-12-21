import { useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import LabelInput from "./LabelInput";

/** Digits for bases up to 62; the first 36 match the usual 0-9, A-Z (upper case). */
const DEFAULT_ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

type Conversion = { value: string; error?: undefined } | { error: string };

const BaseConverter = () => {
  const [input, setInput] = useState<string>("15");
  const [fromBase, setFromBase] = useState<number>(10);
  const [toBase, setToBase] = useState<number>(2);
  const [customAlphabet, setCustomAlphabet] = useState<string>("");

  const alphabet = customAlphabet || DEFAULT_ALPHABET;
  const alphabetError = getAlphabetError(alphabet);
  const maxBase = alphabet.length;
  const isValidBase = (base: number) =>
    Number.isInteger(base) && base >= 2 && base <= maxBase;
  const result: Conversion = alphabetError
    ? { error: alphabetError }
    : convertBase(input, fromBase, toBase, alphabet);

  return (
    <div className="p-2 flex flex-col gap-1">
      <div className="gap-2 flex flex-wrap">
        <LabelInput
          labelText="Input"
          inputClassName="!w-30"
          id="from-input"
          value={input}
          setValue={(newVal) => setInput(newVal)}
        />
        <LabelInput
          labelText="Base"
          type="tel"
          id="from-base-input"
          inputClassName={`${isValidBase(fromBase) ? "" : "!text-red-500"} !w-12`}
          value={fromBase}
          setValue={(newVal) => {
            if (!isNaN(+newVal)) setFromBase(+newVal);
          }}
        />
        <button
          type="button"
          // Lined up with the middle of the text fields (36px tall) below their labels
          className="self-end mb-1.5 text-bg hover:text-blue-500 cursor-pointer"
          title="Swap bases"
          aria-label="Swap bases"
          onClick={() => {
            if (result.error === undefined) setInput(result.value);
            setFromBase(toBase);
            setToBase(fromBase);
          }}
        >
          <ArrowRightLeft />
        </button>
        <LabelInput
          labelText="Base"
          type="tel"
          id="to-base-input"
          inputClassName={`${isValidBase(toBase) ? "" : "!text-red-500"} !w-12`}
          value={toBase}
          setValue={(newVal) => {
            if (!isNaN(+newVal)) setToBase(+newVal);
          }}
        />
        <LabelInput
          labelText="Output"
          id="to-input"
          disabled
          inputClassName={`!cursor-text !w-30 ${
            result.error === undefined ? "" : "!text-red-500"
          }`}
          value={result.error === undefined ? result.value : "???"}
          setValue={() => {}}
        />
      </div>
      <LabelInput
        labelText="Alphabet (optional)"
        id="base-alphabet-input"
        inputClassName="!w-[33rem] max-w-full font-[NotoSansMono] text-sm"
        placeholder={DEFAULT_ALPHABET}
        value={customAlphabet}
        setValue={(newVal) => setCustomAlphabet(newVal)}
      />
      <p className={`text-sm ${result.error ? "text-red-500" : "text-gray-500"}`}>
        {result.error ?? `Bases 2–${maxBase}`}
      </p>
    </div>
  );
};

const getAlphabetError = (alphabet: string) => {
  const digits = [...alphabet];
  if (digits.length < 2) return "The alphabet needs at least 2 characters";
  const duplicate = digits.find((digit, i) => digits.indexOf(digit) !== i);
  if (duplicate !== undefined)
    return `"${duplicate}" is in the alphabet more than once`;
  if (digits.includes("-")) return `The alphabet can't contain "-"`;
  return undefined;
};

/**
 * Converts an integer between bases, using the first `base` characters of the alphabet as digits
 * (letters are case-insensitive when that's unambiguous, e.g. for bases up to 36 by default).
 */
const convertBase = (
  input: string,
  fromBase: number,
  toBase: number,
  alphabet: string
): Conversion => {
  const digits = [...alphabet];
  for (const base of [fromBase, toBase])
    if (!Number.isInteger(base) || base < 2 || base > digits.length)
      return { error: `Bases must be from 2 to ${digits.length}` };

  let text = input.trim();
  if (text === "") return { value: "" };
  const negative = text.startsWith("-");
  if (negative) text = text.slice(1);
  if (text === "") return { error: "Enter a number" };

  const fromDigits = digits.slice(0, fromBase);
  const lowerDigits = fromDigits.map((digit) => digit.toLowerCase());
  const ignoreCase = new Set(lowerDigits).size === fromDigits.length;

  let value = 0n;
  for (const char of text) {
    const index = ignoreCase
      ? lowerDigits.indexOf(char.toLowerCase())
      : fromDigits.indexOf(char);
    if (index === -1)
      return { error: `"${char}" isn't a digit in base ${fromBase}` };
    value = value * BigInt(fromBase) + BigInt(index);
  }

  let output = "";
  const bigToBase = BigInt(toBase);
  do {
    output = digits[Number(value % bigToBase)] + output;
    value /= bigToBase;
  } while (value > 0n);
  return { value: (negative && output !== digits[0] ? "-" : "") + output };
};

export default BaseConverter;
