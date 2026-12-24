/** What's changed, newest first. */
const CHANGES: { date: string; changes: string[] }[] = [
  {
    date: "December 23, 2026",
    changes: [
      "Counters can be shown in the menu bar, with buttons to change them (turn it on in the Counter tool or Settings). They're also kept when the Counter tab is closed.",
      "A number on its own in the Timer is seconds rather than minutes, and timers only turn red once they run out.",
      "A mission's manuals open in the right order, ignoring a leading \"The\".",
      "Serial numbers in one-line edgework can start with \"#=\".",
      "Both Text-Field Calculators fit their tabs better.",
    ],
  },
  {
    date: "December 20, 2026",
    changes: [
      "A Counter tool, for keeping count of things with optional limits.",
      "Timers can be shown in the menu bar, and keep running when the Timer tab is closed. They count past zero, so you can see how long ago they ran out, and have a new alarm.",
      "The Grid can be used with the keyboard: arrow keys move between squares, Enter edits a square's text, and Ctrl+Z and Ctrl+Y undo and redo.",
      "Painting a Grid square its own colour clears it, and dragging paints every square like the first. Edges can only be changed with \"Edit edges\" on.",
      "A more compact Edgework dialog. Clicking the rule seed in the menu bar goes straight to its field.",
      "One-line edgework accepts \"_\" for unlit indicators and \"#\" before the serial number.",
      "Missions are sorted ignoring a leading \"The\".",
      "No limit on how many manuals can be open.",
      "The tools match the light theme, and more of the text is in an easier to read font.",
      "The FAQ and this changelog are under a new Info menu.",
    ],
  },
  {
    date: "December 13, 2026",
    changes: [
      "The timer runs faster with strikes, like the game, and accepts hours (1h30m or 1:30:00).",
      "Edgework on one line is more flexible: batteries as \"4 in 2\" or \"4/2\", lit indicators in capitals, and no \"//\" needed.",
      "Edgework supports the Multiple Widgets mod: its ports (AC, HDMI, USB and more) and coloured indicators (FRK:red).",
      "Edgework for more than one bomb: a line for each bomb, or add them in the form. Click a bomb's edgework in the dialog to edit it; a drop-down in the header picks the bomb shown.",
      "A rule seed option in Edgework, shared with the repository. Manuals open with that seed.",
      "The Alphabet tool shows the letters in many encodings, from Morse code and Braille to pigpen and Zoni.",
      "Periodic table symbols in the search list follow the repository's display option.",
      // "Text-Field Calculator v1 is the real calculator, with a result for each line.",
      // "Modules are sorted like on the repository, so \"The Button\" is under B.",
      "The Grid shows which square you're typing in, and its edges can be clicked on, dashed or off.",
      // "Clicking in a tab's content makes its tabset the active one.",
      // "Dialogs and menus show above a maximized tabset.",
      // "The manual pane can't be collapsed.",
      "This changelog.",
    ],
  },
  {
    date: "December 6, 2026",
    changes: [
      "Rename tabs, and close other tabs or tabs to the right, from a tab's right-click menu.",
      "Search for manuals by their periodic table symbol.",
      "A dark theme, shared with the repository's.",
      "Zoom each manual separately, either by using Ctrl+mouse wheel in the tab bar for manuals or by using the resize buttons in the tab bar for manuals.",
      "A warning before opening a manual that isn't allowed in the Challenge Bomb Site.",
      "Options to always open manuals in a new tab, and to only show manuals in your language.",
      "Your preferred manuals are shared with the repository.",
      "Notes are saved and use the same editor as VS Code. See their documentation <a href=\"https://code.visualstudio.com/docs/editing/codebasics\" target=\"blank\" class=\"underline\">here</a>.",
      "Edgework can be entered on one line, and clicking the edgework edits it.",
      "A more versatile base converter.",
    ],
  },
  {
    date: "November 22, 2026",
    changes: [
      "Manuals and tools are tabs that can be moved, split, collapsed and maximized.",
      "The manual list comes from the repository, so new manuals show up straight away.",
      "Open all the manuals for a mission from the Missions dialog.",
      "Text-Field Calculator v2 as a tool.",
    ],
  },
];

const Changelog = () => (
  <div>
    {CHANGES.map(({ date, changes }) => (
      <div key={date} className="mb-4">
        <h3 className="font-bold">{date}</h3>
        <ul className="list-disc pl-6">
          {changes.map((change) => (
            <li key={change} dangerouslySetInnerHTML={{ __html: change }}></li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);

export default Changelog;
