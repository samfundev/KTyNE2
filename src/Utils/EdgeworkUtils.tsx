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

/** Parses indicators separated by spaces, e.g. "FRK CLR". */
export const parseInds = (indList: string): Ind[] => {
  return indList
    .split(/[\s,;]+/)
    .map((ind) => ind.toLowerCase())
    .filter((ind) => isValidInd(ind))
    .map((ind) => ind as Ind);
};

function isValidInd(value: string): value is Ind {
  return /^[a-z]{3}$/i.test(value);
}

export type Ind = string;

export const PORTS = [
  "rj",
  "ps2",
  "dvi",
  "rca",
  "parallel",
  "serial",
] as const;
export type Port = (typeof PORTS)[number];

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
  const indicatorPattern = /^\*?([a-z]{3})\*?$/i;
  const indicators = tokens.filter((token) => indicatorPattern.test(token));
  // With any * in the edgework, only those indicators are lit; otherwise it's the ones in capitals
  const usesStars = indicators.some((token) => token.includes("*"));
  const isLit = (token: string) =>
    usesStars ? token.includes("*") : token === token.toUpperCase();

  const litInds: string[] = [];
  const unlitInds: string[] = [];
  let serial = "";
  for (const token of tokens) {
    const indicator = token.match(indicatorPattern);
    if (indicator) (isLit(token) ? litInds : unlitInds).push(indicator[1]);
    else if (/^[a-z0-9]{6}$/i.test(token) && !serial) serial = token;
  }

  return {
    batteries: batteries === undefined ? null : parseInt(batteries),
    holders: holders === undefined ? null : parseInt(holders),
    litInds: litInds.join(" ").toUpperCase(),
    unlitInds: unlitInds.join(" ").toUpperCase(),
    portPlates: plates.join(" "),
    serial: serial.toUpperCase(),
  };
};

/** Writes edgework on one line (the format parseEdgeworkString reads). */
export const formatEdgework = (fields: EdgeworkFields): string => {
  const inds = [
    ...parseInds(fields.litInds).map((ind) => `*${ind.toUpperCase()}`),
    // Lower case, so they're unlit even with no * on the line
    ...parseInds(fields.unlitInds).map((ind) => ind.toLowerCase()),
  ];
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
