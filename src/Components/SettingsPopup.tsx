import { ReactNode, useMemo } from "react";
import { getManualLanguages, useModList } from "../Utils/ModSearchUtils";
import { setSetting, Settings, Theme, useSetting } from "../Utils/Settings";

type BooleanSettingId = {
  [K in keyof Settings]: Settings[K] extends boolean ? K : never;
}[keyof Settings];

const SettingsPopup = () => {
  const theme = useSetting("theme");
  const manualLanguage = useSetting("manualLanguage");
  // Recomputed when the latest mod list loads
  const modList = useModList();
  const languages = useMemo(
    () => (modList ? getManualLanguages() : []),
    [modList]
  );
  return (
    <div className="flex flex-col gap-3">
      <SettingRow label="Theme" htmlFor="theme">
        <select
          id="theme"
          className="border-2 border-black dark:border-gray-400 rounded-md px-1 bg-white dark:bg-[#1e1f22]"
          value={theme}
          onChange={(e) => setSetting("theme", e.target.value as Theme)}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </SettingRow>
      <SettingRow label="Manual language" htmlFor="manualLanguage">
        <select
          id="manualLanguage"
          className="border-2 border-black dark:border-gray-400 rounded-md px-1 bg-white dark:bg-[#1e1f22] max-w-60"
          value={manualLanguage}
          onChange={(e) => setSetting("manualLanguage", e.target.value)}
        >
          <option value="">Every language</option>
          {languages.map((language) => (
            <option key={language} value={language}>
              {language === "English"
                ? "English"
                : `${language} (or English if there isn't one)`}
            </option>
          ))}
        </select>
      </SettingRow>
      <SettingsToggle
        toggleText="Always open manuals in a new tab (instead of replacing the preview tab)"
        id="alwaysOpenNewTab"
      />
      <SettingsToggle
        toggleText="Show periodic table symbols in the search list"
        id="showSymbols"
      />
      <SettingsToggle
        toggleText="Show the Timer tool's timers in the menu bar"
        id="timerInMenuBar"
      />
      <SettingsToggle
        toggleText="Show the Counter tool's counters in the menu bar"
        id="counterInMenuBar"
      />
      <SettingsToggle
        toggleText="Confirm popup before page close"
        id="pageCloseConfirmation"
      />
      <SettingsToggle
        toggleText="Warn before opening manuals not allowed in the Challenge Bomb Site"
        id="cbsWarnings"
      />
    </div>
  );
};

const SettingRow = ({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) => (
  <div className="flex items-center justify-between gap-4">
    <label htmlFor={htmlFor}>{label}</label>
    {children}
  </div>
);

const SettingsToggle = ({
  toggleText,
  id,
}: {
  toggleText: string;
  id: BooleanSettingId;
}) => {
  const value = useSetting(id);
  return (
    <SettingRow label={toggleText} htmlFor={id}>
      <input
        type="checkbox"
        name={id}
        id={id}
        checked={value}
        onChange={(e) => setSetting(id, e.target.checked)}
      />
    </SettingRow>
  );
};

export default SettingsPopup;
