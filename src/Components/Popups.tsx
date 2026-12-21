import { useState } from "react";
import EdgeworkModal from "./EdgeworkModal";
import { Menu, MenuItem } from "./Menu";
import Faq from "./Faq";
import MissionsModal from "./MissionsModal";
import Changelog from "./Changelog";
import { MissionManuals } from "../Utils/MissionUtils";
import { NOTES_TOOL, TOOLS } from "../Utils/Tools";
import { ToolId } from "../Utils/Types";
import CustomDialog, {
  CustomDialogButton,
  CustomDialogTitle,
} from "./CustomDialog";

const Popups = ({
  edgeworkModalIsOpen,
  setEdgeworkModalIsOpen,
  focusRuleSeed,
  openTool,
  openManuals,
}: {
  edgeworkModalIsOpen: boolean;
  setEdgeworkModalIsOpen: (open: boolean) => void;
  focusRuleSeed?: boolean;
  openTool: (tool: ToolId | "notes") => void;
  openManuals: (manuals: MissionManuals["manuals"], closeOthers: boolean) => void;
}) => {
  const [faqModalIsOpen, setfaqModalIsOpen] = useState<boolean>(false);
  const [changelogModalIsOpen, setchangelogModalIsOpen] = useState<boolean>(false);
  const [missionsModalIsOpen, setMissionsModalIsOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap justify-around gap-1">
        <HeaderButton onClick={() => setEdgeworkModalIsOpen(true)}>
          Edgework
        </HeaderButton>
        <HeaderButton onClick={() => setMissionsModalIsOpen(true)}>
          Missions
        </HeaderButton>
        <Menu text="Tools">
          <MenuItem
            buttonText={NOTES_TOOL.title}
            underLineIndex={NOTES_TOOL.underLineIndex}
            onClick={() => openTool("notes")}
          />
          {(Object.keys(TOOLS) as ToolId[]).map((tool) => (
            <MenuItem
              key={tool}
              buttonText={TOOLS[tool].title}
              underLineIndex={TOOLS[tool].underLineIndex}
              onClick={() => openTool(tool)}
            />
          ))}
        </Menu>
        <Menu text="Info">
          <MenuItem onClick={() => setfaqModalIsOpen(true)} buttonText="FAQ" />
          <MenuItem onClick={() => setchangelogModalIsOpen(true)} buttonText="Changelog" />
        </Menu>
        <EdgeworkModal
          edgeworkModalIsOpen={edgeworkModalIsOpen}
          setEdgeworkModalIsOpen={setEdgeworkModalIsOpen}
          focusRuleSeed={focusRuleSeed}
        />
        <MissionsModal
          open={missionsModalIsOpen}
          onClose={() => setMissionsModalIsOpen(false)}
          openManuals={openManuals}
        />
        <CustomDialog
          open={faqModalIsOpen}
          onClose={() => setfaqModalIsOpen(false)}
        >
          <CustomDialogTitle>Frequently Asked Questions</CustomDialogTitle>
          <Faq />
          <div className="text-center">
            <CustomDialogButton
              onClick={() => setfaqModalIsOpen(false)}
              className="max-w-fit"
            >
              Close
            </CustomDialogButton>
          </div>
        </CustomDialog>
        <CustomDialog
          open={changelogModalIsOpen}
          onClose={() => setchangelogModalIsOpen(false)}
        >
          <CustomDialogTitle>Changelog</CustomDialogTitle>
          <Changelog />
          <div className="text-center">
            <CustomDialogButton
              onClick={() => setchangelogModalIsOpen(false)}
              className="max-w-fit"
            >
              Close
            </CustomDialogButton>
          </div>
        </CustomDialog>
      </div>
    </>
  );
};

export const HeaderButton = ({
  children,
  underlineFirst = false,
  onClick,
}: {
  children: string;
  underlineFirst?: boolean;
  onClick?: () => void;
}) => {
  return (
    <button
      className="cursor-pointer text-white border-2 p-2 border-white rounded-md h-fit hover:text-gray-400 hover:border-gray-400 max-w-fit"
      onClick={onClick}
    >
      <span className={`${underlineFirst ? "underline" : ""}`}>
        {children.slice(0, 1)}
      </span>
      {children.slice(1)}
    </button>
  );
};

export default Popups;
