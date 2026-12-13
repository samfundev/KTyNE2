import { ComponentType } from "react";
import { ToolId } from "./Types";
import Alphabet from "../Components/Alphabet";
import BaseConverter from "../Components/BaseConverter";
import CaesarCipher from "../Components/CaesarCipher";
import Calculator from "../Components/Calculator";
import CalculatorV2 from "../Components/CalculatorV2";
import Counter from "../Components/Counter";
import GridPopup from "../Components/GridPopup";
import TimerPopup from "../Components/Timer";

type ToolInfo = {
  title: string;
  /** Index of the letter underlined in the Tools menu (the Alt+key shortcut). */
  underLineIndex?: number;
  shortCutKey?: string;
  /** Size of the floating tabset the tool opens in. */
  width: number;
  height: number;
  Component: ComponentType;
  /** The tool fills its tab (no padding or dark background, e.g. for an embedded page). */
  fullBleed?: boolean;
};

/** Tools in the order they're listed in the Tools menu. */
const TOOLS: Record<ToolId, ToolInfo> = {
  alphabet: {
    title: "Alphabet",
    underLineIndex: 0,
    shortCutKey: "a",
    width: 640,
    height: 480,
    Component: Alphabet,
  },
  baseConverter: {
    title: "Base Converter",
    underLineIndex: 0,
    shortCutKey: "b",
    width: 420,
    height: 220,
    Component: BaseConverter,
  },
  caesarCipher: {
    title: "Caesar Cipher",
    width: 420,
    height: 220,
    Component: CaesarCipher,
  },
  counter: {
    title: "Counter",
    underLineIndex: 0,
    shortCutKey: "c",
    width: 420,
    height: 300,
    Component: Counter,
  },
  grid: {
    title: "Grid",
    underLineIndex: 0,
    shortCutKey: "g",
    width: 460,
    height: 500,
    Component: GridPopup,
  },
  calculator: {
    title: "Text-Field Calc.",
    underLineIndex: 2,
    shortCutKey: "x",
    width: 380,
    height: 260,
    Component: Calculator,
    fullBleed: true,
  },
  calculatorV2: {
    title: "Text-Field Calc. v2",
    underLineIndex: 17,
    shortCutKey: "v",
    width: 560,
    height: 360,
    Component: CalculatorV2,
    fullBleed: true,
  },
  timer: {
    title: "Timer",
    underLineIndex: 0,
    shortCutKey: "t",
    width: 300,
    height: 380,
    Component: TimerPopup,
  },
};

/** The Notes tool opens a new notepad each time. */
const NOTES_TOOL = {
  title: "Notes",
  underLineIndex: 0,
  shortCutKey: "n",
};

const isToolId = (value: unknown): value is ToolId =>
  typeof value === "string" &&
  Object.prototype.hasOwnProperty.call(TOOLS, value);

export { isToolId, NOTES_TOOL, TOOLS };
