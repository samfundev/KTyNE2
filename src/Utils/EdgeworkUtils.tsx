/* eslint-disable react-refresh/only-export-components */
/** Port names (lower case) as they may be written, and the port they mean. */
const PORT_ALIASES: Record<string, Port[]> = {
  dvi: ["dvi"],
  dvid: ["dvi"],
  "dvi-d": ["dvi"],
  parallel: ["parallel"],
  para: ["parallel"],
  par: ["parallel"],
  serial: ["serial"],
  ser: ["serial"],
  ps2: ["ps2"],
  "ps/2": ["ps2"],
  ps: ["ps2"],
  rj: ["rj"],
  rj45: ["rj"],
  "rj-45": ["rj"],
  rca: ["rca"],
  "stereo-rca": ["rca"],
  stereorca: ["rca"],
  stereo: ["rca"],
  ster: ["rca"],
  ac: ["ac"],
  component: ["component"],
  composite: ["composite"],
  hdmi: ["hdmi"],
  vga: ["vga"],
  usb: ["usb"],
  pcmcia: ["pcmcia"],
  sp: ["serial", "parallel"],
  all2: ["serial", "parallel"],
  all4: ["dvi", "rca", "rj", "ps2"],
};

/** Parses port plates written in brackets, e.g. "(dvi ps2) [para, serial] (empty) []". */
export const parsePorts = (portString: string): Port[][] =>
  [...portString.toLowerCase().matchAll(/[([{<]([^)\]}>]*)[)\]}>]?/g)].map(
    ([, plate]) =>
      plate
        // "Stereo RCA" is one port
        .replace(/stereo\s+rca/g, "rca")
        .split(/[\s,;]+/)
        .flatMap((name) => PORT_ALIASES[name] ?? [])
  );

/** The colours of indicators from the Multiple Widgets mod (instead of being lit or unlit). */
export const INDICATOR_COLORS = [
  "black",
  "white",
  "gray",
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "magenta",
] as const;
export type IndicatorColor = (typeof INDICATOR_COLORS)[number];

export type Ind = { label: string; lit: boolean; color?: IndicatorColor };

/** An indicator: 3 letters, maybe with a colour ("FRK:red"), a * before or after if it's lit or a _ before if it's unlit. */
const INDICATOR_PATTERN = /^[*_]?([a-z]{3})(?::([a-z]+))?\*?$/i;

const parseIndicator = (token: string, lit: boolean): Ind | undefined => {
  const match = token.match(INDICATOR_PATTERN);
  if (!match) return undefined;
  const [, label, colorName] = match;
  if (colorName === undefined) return { label: label.toUpperCase(), lit };
  const color = INDICATOR_COLORS.find((color) => color === colorName.toLowerCase());
  return color ? { label: label.toUpperCase(), lit, color } : undefined;
};

/** Parses indicators separated by spaces, e.g. "FRK CLR" or "FRK:red". */
export const parseInds = (indList: string, lit: boolean): Ind[] =>
  indList
    .split(/[\s,;]+/)
    .map((token) => parseIndicator(token, lit))
    .filter((ind) => ind !== undefined);

export const PORTS = [
  "rj",
  "ps2",
  "dvi",
  "rca",
  "parallel",
  "serial",
  // From the Multiple Widgets mod
  "ac",
  "component",
  "composite",
  "hdmi",
  "vga",
  "usb",
  "pcmcia",
] as const;
export type Port = (typeof PORTS)[number];

/** Ports that are drawn on the game's standard port plates. */
export const STANDARD_PORTS: Port[] = ["rj", "ps2", "dvi", "rca", "parallel", "serial"];

/** Edgework, as entered in the Edgework form. */
export type EdgeworkFields = {
  batteries: number | null;
  holders: number | null;
  litInds: string;
  unlitInds: string;
  portPlates: string;
  serial: string;
};

const PORT_NAMES: Record<Port, string> = {
  dvi: "DVI",
  parallel: "Parallel",
  ps2: "PS/2",
  rj: "RJ-45",
  rca: "Stereo RCA",
  serial: "Serial",
  ac: "AC",
  component: "Component",
  composite: "Composite",
  hdmi: "HDMI",
  vga: "VGA",
  usb: "USB",
  pcmcia: "PCMCIA",
};

/**
 * Parses edgework written on one line, e.g. "2B 1H // *FRK SND // [DVI, RJ45] [] // AB1CD2".
 * Everything's optional and can be in any order, and the "//" separators can be left out.
 * - Batteries: "2B 1H", "2 in 1" or "2/1" (batteries, then holders)
 * - Indicators: lit ones have a * before or after them ("*FRK", "FRK*"); without any *, lit ones are
 *   in capitals and unlit ones aren't ("FRK snd")
 * - Port plates: in brackets, with "[]" for an empty plate
 * - Serial number: 6 letters and digits
 */
export const parseEdgeworkString = (text: string): EdgeworkFields => {
  let rest = text;
  const take = (pattern: RegExp) => {
    const matches = [...rest.matchAll(pattern)];
    rest = rest.replace(pattern, " ");
    return matches;
  };

  const plates = take(/[([{<][^)\]}>]*[)\]}>]/g).map((match) => match[0]);
  // (Not inside a word, like a serial number, but "2b1h" is fine)
  let batteries = take(/(?<![a-z\d])(\d+)\s*b(?![a-z])/gi)[0]?.[1];
  let holders = take(/(?<![a-z\d])(\d+)\s*h(?![a-z])/gi)[0]?.[1];
  // "4 in 2" or "4/2" (a single slash, so not the "//" separator)
  const pair = take(/(?<![\d/])(\d+)\s*(?:in|\/)\s*(\d+)(?![\d/])/gi)[0];
  if (pair) [batteries, holders] = [batteries ?? pair[1], holders ?? pair[2]];

  const tokens = rest.split(/[\s/,;]+/).filter(Boolean);
  const indicators = tokens.filter((token) => INDICATOR_PATTERN.test(token));
  // With any * in the edgework, only those indicators are lit; otherwise it's the ones in capitals
  const usesSymbols = indicators.some((token) => token.includes("*") || token.includes("_"));
  const isLit = (token: string) =>
    usesSymbols
      ? token.includes("*")
      : token.split(":")[0] === token.split(":")[0].toUpperCase();

  const litInds: string[] = [];
  const unlitInds: string[] = [];
  let serial = "";
  for (const token of tokens) {
    const indicator = parseIndicator(token, isLit(token));
    if (indicator)
      (indicator.lit ? litInds : unlitInds).push(formatIndicator(indicator, false));
    else
    {
      const matches = /[a-z0-9]{6}/i.exec(token);
      if (matches && !serial) serial = matches[0];
    }
  }

  return {
    batteries: batteries === undefined ? null : parseInt(batteries),
    holders: holders === undefined ? null : parseInt(holders),
    litInds: litInds.join(" "),
    unlitInds: unlitInds.join(" "),
    portPlates: plates.join(" "),
    serial: serial.toUpperCase(),
  };
};

/**
 * Writes an indicator the way it's entered, e.g. "FRK" or "FRK:red". When marking which are lit
 * (on one line), lit ones are "*FRK" and unlit ones "frk", which reads the same either way.
 */
const formatIndicator = (ind: Ind, markLit: boolean) => {
  const label = markLit ? (ind.lit ? `*${ind.label}` : ind.label.toLowerCase()) : ind.label;
  return `${label}${ind.color ? `:${ind.color}` : ""}`;
};

/** Writes edgework on one line (the format parseEdgeworkString reads). */
export const formatEdgework = (fields: EdgeworkFields): string => {
  const inds = [
    ...parseInds(fields.litInds, true),
    ...parseInds(fields.unlitInds, false),
  ].map((ind) => formatIndicator(ind, true));
  const plates = parsePorts(fields.portPlates).map((plate) => {
    const ports = plate.map((port) => PORT_NAMES[port]);
    return `[${ports.join(", ") || "Empty"}]`;
  });
  return [
    `${fields.batteries ?? 0}B ${fields.holders ?? 0}H`,
    inds.join(" "),
    plates.join(" "),
    fields.serial.toUpperCase(),
  ]
    .filter(Boolean)
    .join(" // ");
};

/** A bomb's edgework. */
export type Bomb = {
  batteries: number;
  holders: number;
  indicators: Ind[];
  portPlates: Port[][];
  serial: string;
};

export const fieldsToBomb = (fields: EdgeworkFields): Bomb => ({
  batteries: fields.batteries || 0,
  holders: fields.holders || 0,
  indicators: [
    ...parseInds(fields.litInds, true),
    ...parseInds(fields.unlitInds, false),
  ],
  portPlates: parsePorts(fields.portPlates),
  serial: fields.serial.trim().toUpperCase(),
});

/** Battery holders, indicators and port plates (the serial number isn't counted). */
export const countWidgets = (bomb: Bomb) =>
  bomb.holders + bomb.indicators.length + bomb.portPlates.length;
