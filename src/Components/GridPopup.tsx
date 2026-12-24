import { Minus, Plus, Redo2, Undo2 } from "lucide-react";
import { ReactNode, useEffect, useRef, useState } from "react";

type ColorChoiceType = {
  shortCut: string;
  color: string;
};

const defaultColors: ColorChoiceType[] = [
  { shortCut: "1", color: "#0000ff" },
  { shortCut: "2", color: "#ff0000" },
  { shortCut: "3", color: "#008000" },
  { shortCut: "4", color: "#ffff00" },
  { shortCut: "5", color: "#ff00ff" },
  { shortCut: "6", color: "#ffa500" },
  { shortCut: "q", color: "#00ffff" },
  { shortCut: "w", color: "#ffffff" },
  { shortCut: "e", color: "#000000" },
  { shortCut: "r", color: "#808080" },
  { shortCut: "v", color: "#800080" },
];

type EdgeState = "on" | "dashed";
/** The next state when an edge is clicked: off → on → dashed → off */
const nextEdgeState = (state?: EdgeState): EdgeState | undefined =>
  state === undefined ? "on" : state === "on" ? "dashed" : undefined;

/** Grid padding (p-2), in pixels */
const GRID_PADDING = 8;

/** A square's colour and text (white and empty when missing) */
type CellState = { color?: string; text?: string };

/** What undo and redo go back and forth between */
type GridState = {
  /** Squares by key: "row:col" (0-based) */
  cells: Record<string, CellState>;
  // Edges by key: "h:row:col" is the top of a square, "v:row:col" the left (0-based, so the last
  // row and column also have edges along the bottom and right)
  edges: Record<string, EdgeState>;
};

const WHITE = "#ffffff";
const EMPTY_GRID: GridState = { cells: {}, edges: {} };
const MAX_UNDO = 200;

const cellKey = (row: number, col: number) => `${row}:${col}`;

/** Puts the caret after a square's text. */
const placeCaretAtEnd = (element: HTMLElement) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
};

/** A square's text, without the line break browsers leave at the end of an edited element */
const readText = (element: HTMLElement) => element.innerText.replace(/\n$/, "");

const GridPopup = () => {
  const [rows, setRows] = useState(5);
  const [cols, setCols] = useState(5);
  const [currentColor, setCurrentColor] = useState(defaultColors[0].color);
  const [cellSize, setCellSize] = useState<number>(3);
  const [paintEnabled, setPaintEnabled] = useState<boolean>(true);
  const [editEdges, setEditEdges] = useState<boolean>(false);
  // While dragging, the colour the first square was painted, which every square dragged over gets
  const [strokeColor, setStrokeColor] = useState<string>();
  const [history, setHistory] = useState<{
    past: GridState[];
    present: GridState;
    future: GridState[];
  }>({ past: [], present: EMPTY_GRID, future: [] });
  const { cells, edges } = history.present;
  // The square taking typed input, and whether its text is being edited
  const [focusedCell, setFocusedCell] = useState<{
    row: number;
    col: number;
  }>();
  const [editing, setEditing] = useState<string>();
  const gridRef = useRef<HTMLDivElement>(null);

  /** Changes the grid; `record` makes it a step undo goes back past (a drag is one step). */
  const update = (change: (grid: GridState) => GridState, record = true) =>
    setHistory(({ past, present, future }) => {
      const next = change(present);
      if (next === present) return { past, present, future };
      return record
        ? { past: [...past, present].slice(-MAX_UNDO), present: next, future: [] }
        : { past, present: next, future };
    });

  const undo = () =>
    setHistory(({ past, present, future }) =>
      past.length === 0
        ? { past, present, future }
        : { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] }
    );

  const redo = () =>
    setHistory(({ past, present, future }) =>
      future.length === 0
        ? { past, present, future }
        : { past: [...past, present], present: future[0], future: future.slice(1) }
    );

  const setCell = (key: string, change: CellState, record = true) =>
    update((grid) => {
      const old = grid.cells[key] ?? {};
      const cell = { ...old, ...change };
      if ((old.color ?? WHITE) === (cell.color ?? WHITE) && (old.text ?? "") === (cell.text ?? ""))
        return grid;
      return { ...grid, cells: { ...grid.cells, [key]: cell } };
    }, record);

  const toggleEdge = (key: string) =>
    update((grid) => {
      const { [key]: state, ...rest } = grid.edges;
      const next = nextEdgeState(state);
      return { ...grid, edges: next ? { ...rest, [key]: next } : rest };
    });

  const resetGrid = () => {
    update(() => EMPTY_GRID);
    setEditing(undefined);
  };

  useEffect(() => {
    const endStroke = () => setStrokeColor(undefined);
    window.addEventListener("mouseup", endStroke);
    return () => {
      window.removeEventListener("mouseup", endStroke);
    };
  }, []);

  // Alt + Key shortcuts
  useEffect(() => {
    const setColor = (color: string) => {
      setCurrentColor(color);
      setPaintEnabled(true);
    };
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.altKey) {
        event.preventDefault();
        const choice = defaultColors.find(
          (choice) => choice.shortCut === event.key.toLowerCase()
        );
        if (choice) setColor(choice.color);
        else if (event.key.toLowerCase() === "p") setColor(defaultColors[10].color);
      }
    };
    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  const focusCell = (row: number, col: number) => {
    const cell = gridRef.current?.querySelector<HTMLElement>(
      `[data-cell="${cellKey(row, col)}"]`
    );
    cell?.focus();
  };

  const paintCell = (key: string) => {
    // Painting a square its own colour clears it
    const color = (cells[key]?.color ?? WHITE) === currentColor ? WHITE : currentColor;
    setCell(key, { color });
    setStrokeColor(color);
  };

  const commitText = (key: string, element: HTMLElement) => {
    setCell(key, { text: readText(element) });
    setEditing(undefined);
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    row: number,
    col: number
  ) => {
    const key = cellKey(row, col);
    const element = e.currentTarget;
    const isEditing = editing === key;
    const arrows: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };

    // Alt + arrow: the square's edge on that side
    if (e.altKey && e.key in arrows) {
      e.preventDefault();
      if (!editEdges) return;
      const [dRow, dCol] = arrows[e.key];
      toggleEdge(
        dRow !== 0
          ? `h:${row + Math.max(0, dRow)}:${col}`
          : `v:${row}:${col + Math.max(0, dCol)}`
      );
      return;
    }

    if (isEditing) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        commitText(key, element);
      } else if (e.key === "Escape") {
        e.preventDefault();
        // The square's text goes back to what it was (see Cell)
        setEditing(undefined);
      }
      // Anything else edits the text (Shift+Enter is a new line, Ctrl+Z the browser's text undo)
      return;
    }

    if (e.key in arrows) {
      e.preventDefault();
      const [dRow, dCol] = arrows[e.key];
      const newRow = row + dRow;
      const newCol = col + dCol;
      if (newRow >= 0 && newRow < rows && newCol >= 0 && newCol < cols)
        focusCell(newRow, newCol);
    } else if (e.key === "Enter") {
      e.preventDefault();
      setEditing(key);
      placeCaretAtEnd(element);
    } else if (e.key === "Delete") {
      e.preventDefault();
      setCell(key, { text: "" });
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redo();
    } else if (
      (e.key.length === 1 || e.key === "Backspace") &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      // Typing starts editing, adding to the text
      setEditing(key);
      placeCaretAtEnd(element);
    }
  };

  const cellArr: ReactNode[] = [];

  for (let i = 0; i <= cols; i++) {
    cellArr.push(
      <IndexCell
        key={`index-col-${i}`}
        index={i === 0 ? " " : `${cellSize > 1 ? numToLetter(i - 1) : ""}`}
        size={cellSize}
      />
    );
  }

  for (let row = 0; row < rows; row++) {
    cellArr.push(
      <IndexCell
        key={`index-row-${row}`}
        index={cellSize > 1 ? String(row + 1) : ""}
        size={cellSize}
      />
    );
    for (let col = 0; col < cols; col++) {
      const key = cellKey(row, col);
      cellArr.push(
        <Cell
          key={key}
          id={key}
          color={cells[key]?.color ?? WHITE}
          text={cells[key]?.text ?? ""}
          size={cellSize}
          editing={editing === key}
          onMouseDown={(clicks) => {
            // Not again for a double click's second click, which edits the text
            if (paintEnabled && editing !== key && clicks === 1) paintCell(key);
          }}
          onMouseEnter={() => {
            if (strokeColor !== undefined && paintEnabled)
              setCell(key, { color: strokeColor }, false);
          }}
          onDoubleClick={(element) => {
            setEditing(key);
            placeCaretAtEnd(element);
          }}
          onKeyDown={(e) => handleCellKeyDown(e, row, col)}
          onInput={() => {
            // Like pasting into a square that isn't being edited
            if (editing !== key) setEditing(key);
          }}
          onFocus={() => setFocusedCell({ row, col })}
          onBlur={(element) => {
            if (editing === key) commitText(key, element);
            setFocusedCell(undefined);
          }}
        />
      );
    }
  }

  const cellPx = cellSize * 12;
  const origin = GRID_PADDING + cellPx;

  const edgeElements: ReactNode[] = [];
  for (let row = 0; row <= rows; row++)
    for (let col = 0; col <= cols; col++) {
      if (col < cols)
        edgeElements.push(
          <Edge
            key={`h:${row}:${col}`}
            horizontal
            x={origin + col * cellPx}
            y={origin + row * cellPx}
            length={cellPx}
            state={edges[`h:${row}:${col}`]}
            enabled={editEdges}
            onClick={() => toggleEdge(`h:${row}:${col}`)}
          />
        );
      if (row < rows)
        edgeElements.push(
          <Edge
            key={`v:${row}:${col}`}
            horizontal={false}
            x={origin + col * cellPx}
            y={origin + row * cellPx}
            length={cellPx}
            state={edges[`v:${row}:${col}`]}
            enabled={editEdges}
            onClick={() => toggleEdge(`v:${row}:${col}`)}
          />
        );
    }

  const isEditingFocused =
    focusedCell !== undefined &&
    editing === cellKey(focusedCell.row, focusedCell.col);

  return (
    <div
      className="pt-2 flex flex-col outline-0"
      // Focusable, so Ctrl+Z works after clicking anywhere in the tool
      tabIndex={-1}
      onKeyDown={(e) => {
        // Squares handle their own keys, and text fields keep their own undo
        if (
          e.defaultPrevented ||
          !(e.ctrlKey || e.metaKey) ||
          (e.target as HTMLElement).closest("input, [contenteditable]")
        )
          return;
        const letter = e.key.toLowerCase();
        if (letter === "z" || letter === "y") {
          e.preventDefault();
          if (letter === "y" || e.shiftKey) redo();
          else undo();
        }
      }}
    >
      <div className="flex pl-6 gap-2">
        <div className="flex">
          <Minus
            className="hover:text-red-500 cursor-pointer cancel-drag"
            onClick={() => setCols(Math.max(1, cols - 1))}
          />
          <p>Cols</p>
          <Plus
            className="hover:text-green-500 cursor-pointer cancel-drag"
            onClick={() => setCols(cols + 1)}
          />
        </div>
        <div className="flex">
          <Minus
            className="hover:text-red-500 cursor-pointer cancel-drag"
            onClick={() => setRows(Math.max(1, rows - 1))}
          />
          <p>Rows</p>
          <Plus
            className="hover:text-green-500 cursor-pointer cancel-drag"
            onClick={() => setRows(rows + 1)}
          />
        </div>
        <div className="flex">
          <Minus
            className="hover:text-red-500 cursor-pointer cancel-drag"
            onClick={() => setCellSize(Math.max(1, cellSize - 1))}
          />
          <p>Size</p>
          <Plus
            className="hover:text-green-500 cursor-pointer cancel-drag"
            onClick={() => setCellSize(cellSize + 1)}
          />
        </div>
      </div>
      <div
        ref={gridRef}
        className="relative grid w-fit h-fit p-2 self-center"
        style={{
          gridTemplateColumns: `repeat(${cols + 1}, 1fr)`,
          gridTemplateRows: `repeat(${rows + 1}, 1fr)`,
        }}
      >
        {cellArr}
        {focusedCell && focusedCell.row < rows && focusedCell.col < cols && (
          <div
            className={`absolute pointer-events-none z-10 ${
              isEditingFocused
                ? "shadow-[inset_0_0_0_2px_#f59e0b,inset_0_0_0_4px_#ffffff]"
                : "shadow-[inset_0_0_0_2px_#3b82f6,inset_0_0_0_4px_#ffffff]"
            }`}
            style={{
              left: origin + focusedCell.col * cellPx + 2,
              top: origin + focusedCell.row * cellPx + 2,
              width: cellPx - 4,
              height: cellPx - 4,
            }}
          />
        )}
        {edgeElements}
      </div>
      <div className="flex gap-2 self-center">
        <div className="grid grid-cols-4 grid-rows-3 w-fit h-fit cancel-drag">
          {defaultColors.map((choice) => (
            <ColorChoice
              key={choice.color}
              choice={choice}
              setColor={setCurrentColor}
              setPaintEnabled={setPaintEnabled}
            />
          ))}
          <input
            type="color"
            name="color-input"
            id="color-input"
            value={currentColor}
            className="h-full w-12 border-2 border-black"
            onChange={(e) => setCurrentColor(e.target.value)}
          />
        </div>
        <div className="flex flex-col items-center gap-1">
          <button className="btn" onClick={resetGrid}>Reset Grid</button>
          <div className="flex gap-1">
            <button
              className="btn disabled:opacity-40 disabled:cursor-default"
              title="Undo (Ctrl+Z)"
              disabled={history.past.length === 0}
              onClick={undo}
            >
              <Undo2 size={16} />
            </button>
            <button
              className="btn disabled:opacity-40 disabled:cursor-default"
              title="Redo (Ctrl+Y)"
              disabled={history.future.length === 0}
              onClick={redo}
            >
              <Redo2 size={16} />
            </button>
          </div>
          <label className="flex items-center gap-2 cursor-pointer cancel-drag">
            <input
              type="checkbox"
              checked={paintEnabled}
              onChange={(e) => setPaintEnabled(e.target.checked)}
            />
            Paint
          </label>
          <label
            className="flex items-center gap-2 cursor-pointer cancel-drag"
            title="Click between squares, or Alt+arrow keys, to draw edges"
          >
            <input
              type="checkbox"
              checked={editEdges}
              onChange={(e) => setEditEdges(e.target.checked)}
            />
            Edit edges
          </label>
          <kbd
            className="mt-2 text-xs text-center"
            title={
              "Alt+key: pick a colour\n" +
              "Arrow keys: move between squares\n" +
              "Enter or typing: edit a square's text (Enter again to finish, Shift+Enter for a new line, Escape to cancel)\n" +
              "Delete: clear a square's text\n" +
              "Alt+arrow keys: toggle an edge (with Edit edges on)\n" +
              "Ctrl+Z / Ctrl+Y: undo / redo"
            }
          >
            (alt+key) ⓘ
          </kbd>
        </div>
      </div>
    </div>
  );
};

const ColorChoice = ({
  choice,
  setColor,
  setPaintEnabled,
}: {
  choice: ColorChoiceType;
  setColor: (color: string) => void;
  setPaintEnabled: (val: boolean) => void;
}) => {
  return (
    <div
      style={{
        backgroundColor: choice.color,
        color: getFontColor(choice.color),
      }}
      className="w-12 h-12 border-2 cancel-drag cursor-pointer border-bg text-white grid place-items-center font-[NotoSansMono]"
      onClick={() => {
        setColor(choice.color);
        setPaintEnabled(true);
      }}
    >
      {choice.shortCut}
    </div>
  );
};

const hexToRgb = (hexColor: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hexColor);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 0, g: 0, b: 0 };
};

const getFontColor = (bgColor: string) => {
  if (getLuminance(bgColor) === 0 || getLuminance(bgColor) < 0.5)
    return "#ffffff";
  else if (getLuminance(bgColor) >= 0.5) return "#000000";
};

const getLuminance = (bgColor: string) => {
  const { r, g, b } = hexToRgb(bgColor);

  const luminance =
    (0.2126 * +r) / 255 + (0.7152 * +g) / 255 + (0.0722 * +b) / 255;

  return luminance;
};

const IndexCell = ({ index, size }: { index: string; size: number }) => {
  return (
    <div
      spellCheck="false"
      style={{
        width: size * 12 + "px",
        height: size * 12 + "px",
        backgroundColor: "transparent",
      }}
      className={`grid place-items-center border-bg 
        caret-transparent font-[NotoSansMono] select-none 
        overflow-hidden text-[1em] break-all outline-0`}
    >
      {index}
    </div>
  );
};

const Cell = ({
  id,
  color,
  text,
  size,
  editing,
  onMouseDown,
  onMouseEnter,
  onDoubleClick,
  onKeyDown,
  onInput,
  onFocus,
  onBlur,
}: {
  id: string;
  color: string;
  text: string;
  size: number;
  editing: boolean;
  onMouseDown: (clicks: number) => void;
  onMouseEnter: () => void;
  onDoubleClick: (element: HTMLDivElement) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  onInput: () => void;
  onFocus: () => void;
  onBlur: (element: HTMLDivElement) => void;
}) => {
  const textRef = useRef<HTMLDivElement>(null);

  // The text isn't controlled by React while it's typed in, so set it when it changes otherwise
  // (undo, or cancelling an edit)
  useEffect(() => {
    const element = textRef.current;
    if (!editing && element && readText(element) !== text) element.innerText = text;
  }, [text, editing]);

  return (
    <div
      style={{
        width: size * 12 + "px",
        height: size * 12 + "px",
        backgroundColor: color,
        color: getFontColor(color),
      }}
      className="border-2 cancel-drag cursor-pointer grid place-items-center border-bg overflow-hidden"
      onMouseDown={(e) => {
        onMouseDown(e.detail);
        // The text only fills the middle of the square
        if (e.target === e.currentTarget) {
          e.preventDefault();
          textRef.current?.focus();
        }
      }}
      onMouseEnter={onMouseEnter}
      onDoubleClick={() => textRef.current && onDoubleClick(textRef.current)}
    >
      <div
        ref={textRef}
        data-cell={id}
        contentEditable
        suppressContentEditableWarning
        spellCheck="false"
        className={`w-full text-center whitespace-pre-wrap break-all outline-0 font-[NotoSansMono] text-[1em] leading-tight ${
          editing ? "cursor-text" : "caret-transparent select-none"
        }`}
        onKeyDown={onKeyDown}
        onInput={onInput}
        onFocus={onFocus}
        onBlur={(e) => onBlur(e.currentTarget)}
      />
    </div>
  );
};

/**
 * An edge along a square, clicked to turn it on, dashed or off. It's a strip along the line
 * between squares, a little way into each (short of the corners, which belong to no edge).
 */
const Edge = ({
  horizontal,
  x,
  y,
  length,
  state,
  enabled,
  onClick,
}: {
  enabled: boolean;
  horizontal: boolean;
  x: number;
  y: number;
  length: number;
  state?: EdgeState;
  onClick: () => void;
}) => {
  const thickness = Math.min(12, Math.max(6, Math.round(length / 3)));
  const along = length - thickness;
  const hitArea = horizontal
    ? {
        left: x + thickness / 2,
        top: y - thickness / 2,
        width: along,
        height: thickness,
      }
    : {
        left: x - thickness / 2,
        top: y + thickness / 2,
        width: thickness,
        height: along,
      };
  // The line covers the two squares' borders (2px each)
  const line = `4px ${state === "dashed" ? "dashed" : "solid"} #000000`;

  return (
    <div
      className={`group absolute z-20 flex items-center justify-center ${
        enabled ? "cancel-drag cursor-pointer" : "pointer-events-none"
      }`}
      style={hitArea}
      title={enabled ? `Edge: ${state ?? "off"} (click to change)` : undefined}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <div
        className={`shrink-0 ${state ? "" : "opacity-0 group-hover:opacity-30"}`}
        style={
          horizontal
            ? { width: length + 3, borderTop: line }
            : { height: length + 3, borderLeft: line }
        }
      />
    </div>
  );
};

const numToLetter = (number: number) => {
  return String.fromCharCode(65 + number);
};

export default GridPopup;
