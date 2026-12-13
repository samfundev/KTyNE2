import { ReactNode, useEffect, useRef, useState } from "react";
import {
  ALPHABET_ENCODINGS,
  AlphabetEncoding,
  setSetting,
  useSetting,
} from "../Utils/Settings";

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

const MORSE = [
  "·−", "−···", "−·−·", "−··", "·", "··−·", "−−·", "····", "··", "·−−−", "−·−", "·−··", "−−",
  "−·", "−−−", "·−−·", "−−·−", "·−·", "···", "−", "··−", "···−", "·−−", "−··−", "−·−−", "−−··",
];

const BRAILLE = [..."⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵"];

/**
 * A letter in the pigpen cipher: A–I are the cells of a # grid, J–R the same with a dot,
 * S–V the cells of an X (top, left, right, bottom), and W–Z the same with a dot.
 */
const Pigpen = ({ index }: { index: number }) => {
  let path: string;
  let dot: [number, number] | null = null;
  if (index < 18) {
    const cell = index % 9;
    const [row, column] = [Math.floor(cell / 3), cell % 3];
    path = [
      row > 0 && "M3 3H17",
      row < 2 && "M3 17H17",
      column > 0 && "M3 3V17",
      column < 2 && "M17 3V17",
    ]
      .filter(Boolean)
      .join("");
    if (index >= 9) dot = [10, 10];
  } else {
    const cell = (index - 18) % 4;
    path = ["M3 3L10 17L17 3", "M3 3L17 10L3 17", "M17 3L3 10L17 17", "M3 17L10 3L17 17"][cell];
    if (index >= 22) dot = ([[10, 7], [7, 10], [13, 10], [10, 13]] as const)[cell] as [number, number];
  }
  return (
    <svg viewBox="0 0 20 20" className="w-7 h-7" aria-hidden>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      {dot && <circle cx={dot[0]} cy={dot[1]} r="1.6" fill="currentColor" />}
    </svg>
  );
};

const ENCODINGS: Record<
  AlphabetEncoding,
  { name: string; render: (letter: string, index: number, number: number) => ReactNode }
> = {
  decimal: { name: "Number", render: (_, __, number) => number },
  binary: {
    name: "Binary",
    render: (_, __, number) => (
      <span className="font-[NotoSansMono] text-xs">{number.toString(2).padStart(5, "0")}</span>
    ),
  },
  morse: {
    name: "Morse code",
    render: (_, index) => (
      <span className="inline-flex items-center gap-[3px] h-4" aria-label={MORSE[index]}>
        {[...MORSE[index]].map((symbol, i) => (
          <span
            key={i}
            className={`h-[5px] bg-current ${symbol === "·" ? "w-[5px] rounded-full" : "w-[13px] rounded-[1px]"}`}
          />
        ))}
      </span>
    ),
  },
  braille: {
    name: "Braille",
    render: (_, index) => <span className="text-3xl leading-none">{BRAILLE[index]}</span>,
  },
  maritimeFlags: {
    name: "Maritime flags",
    render: (letter) => (
      <img src={`/images/MaritimeFlags/${letter}.svg`} alt="" className="w-8 h-8" />
    ),
  },
  semaphore: {
    name: "Semaphore",
    render: (letter) => (
      // The pictures are black, so they're on white
      <img src={`/images/Semaphore/${letter}.svg`} alt="" className="w-12 h-10 bg-white rounded-sm p-0.5" />
    ),
  },
  pigpen: { name: "Pigpen", render: (_, index) => <Pigpen index={index} /> },
  sga: {
    name: "Standard Galactic",
    render: (letter) => <span className="font-[SGA] text-2xl leading-tight">{letter.toLowerCase()}</span>,
  },
  lombax: {
    name: "Lombax",
    render: (letter) => <span className="font-[Lombax] text-xl leading-tight">{letter}</span>,
  },
  zoni: {
    name: "Zoni",
    render: (letter) => <span className="font-[Zoni] text-xl leading-tight">{letter}</span>,
  },
};

/** Column counts that split the alphabet into rows that are (nearly) full */
const COLUMN_COUNTS = [26, 13, 9, 7, 6, 5, 4, 3, 2];
const MIN_COLUMN_WIDTH = 56;

/** The most columns (from COLUMN_COUNTS) that fit in the element's width. */
const useColumnCount = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(13);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      setColumns(
        COLUMN_COUNTS.find((count) => count * MIN_COLUMN_WIDTH <= width) ?? 2
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, columns] as const;
};

const Alphabet = () => {
  const [gridRef, columns] = useColumnCount();
  const savedEncodings = useSetting("alphabetEncodings");
  const indexByZero = useSetting("alphabetIndexByZero");
  // In the order they're listed (ignoring any that don't exist any more)
  const encodings = ALPHABET_ENCODINGS.filter((encoding) =>
    savedEncodings.includes(encoding)
  );

  const toggleEncoding = (encoding: AlphabetEncoding) =>
    setSetting(
      "alphabetEncodings",
      encodings.includes(encoding)
        ? encodings.filter((shown) => shown !== encoding)
        : [...encodings, encoding]
    );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
        {ALPHABET_ENCODINGS.map((encoding) => (
          <label key={encoding} className="flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={encodings.includes(encoding)}
              onChange={() => toggleEncoding(encoding)}
            />
            {ENCODINGS[encoding].name}
          </label>
        ))}
        <label className="flex items-center gap-1 cursor-pointer">
          <input
            type="checkbox"
            checked={indexByZero}
            onChange={() => setSetting("alphabetIndexByZero", !indexByZero)}
          />
          Number from 0
        </label>
      </div>
      <div
        ref={gridRef}
        className="grid border-l border-t border-gray-500"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {ALPHABET.map((letter, index) => (
          <div key={letter} className="flex flex-col border-r border-b border-gray-500 text-center">
            <div className="bg-gray-700 text-white font-bold text-lg">{letter}</div>
            {encodings.length > 0 && (
              <div className="flex flex-col items-center justify-start gap-1 p-1 grow">
                {encodings.map((encoding) => (
                  <div key={encoding} title={ENCODINGS[encoding].name}>
                    {ENCODINGS[encoding].render(letter, index, index + (indexByZero ? 0 : 1))}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Alphabet;
