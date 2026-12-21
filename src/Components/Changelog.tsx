/** What's changed, newest first. */
const CHANGES: { date: string; changes: string[] }[] = [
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
