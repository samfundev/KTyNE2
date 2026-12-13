import { useState } from "react";
import Edgework from "./Edgework";
import { fieldsToBomb } from "../Utils/EdgeworkUtils";
import { selectBomb, useEdgework } from "../Utils/EdgeworkStore";
import Popups from "./Popups";
import { ToolId } from "../Utils/Types";
import { MissionManuals } from "../Utils/MissionUtils";

const Header = ({
  openTool,
  openManuals,
}: {
  openTool: (tool: ToolId | "notes") => void;
  openManuals: (manuals: MissionManuals["manuals"], closeOthers: boolean) => void;
}) => {
  const { bombs, selected } = useEdgework();
  const [edgeworkModalIsOpen, setEdgeworkModalIsOpen] = useState(false);
  return (
    // Padded on the right so the edgework doesn't go under the settings icon
    <header className={"bg-jet flex items-center p-2 pr-9 gap-2 flex-wrap"}>
      <Popups
        edgeworkModalIsOpen={edgeworkModalIsOpen}
        setEdgeworkModalIsOpen={setEdgeworkModalIsOpen}
        openTool={openTool}
        openManuals={openManuals}
      />
      {bombs.length > 1 && (
        <select
          aria-label="Bomb shown"
          className="ml-auto self-center border-2 border-white rounded-md px-1 py-1 bg-jet text-white cursor-pointer"
          value={selected}
          onChange={(e) => selectBomb(+e.target.value)}
        >
          {bombs.map((_, index) => (
            <option key={index} value={index}>
              Bomb {index + 1}
            </option>
          ))}
        </select>
      )}
      {bombs[selected] && (
        <button
          type="button"
          className={`${bombs.length > 1 ? "" : "ml-auto"} cursor-pointer rounded-md hover:outline-2 hover:outline-gray-400 text-left`}
          title="Edit edgework"
          onClick={() => setEdgeworkModalIsOpen(true)}
        >
          <Edgework bomb={fieldsToBomb(bombs[selected])} />
        </button>
      )}
    </header>
  );
};

export default Header;
