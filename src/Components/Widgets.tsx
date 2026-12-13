import { ReactNode } from "react";
import { Ind, Port, STANDARD_PORTS } from "../Utils/EdgeworkUtils";

export const SerialWidget = ({ sn: serial }: { sn: string }) => {
  return (
    <Widget className="!bg-[url(/images/SerialNumber.png)] !w-[100px] !text-[24px] !font-bold !pt-[18px] !pl-[11px] !font-[anonymouspro] text-black">
      {serial.toUpperCase()}
    </Widget>
  );
};

export const IndWidget = ({ ind }: { ind: Ind }) => {
  if (ind.color)
    return (
      // The Multiple Widgets indicator (640×160) scaled to 160×40, with the label in its dark panel
      <div
        className="h-[50px] w-[160px] inline-flex items-center"
        title={`${ind.label} (${ind.color})`}
      >
        <div
          className="h-[40px] w-full bg-contain bg-no-repeat pl-[40px] pr-[7px] text-center text-[26px] leading-[40px] text-white font-[anonymouspro]"
          style={{
            backgroundImage: `url(/images/MultipleWidgets/Indicators/${ind.color}.png)`,
          }}
        >
          {ind.label}
        </div>
      </div>
    );
  return (
    <Widget
      className={`${
        bgImgMap[ind.lit ? "lit" : "unlit"]
      } !w-[115px] !text-[30px] !pt-[2px] !pl-[50px] !text-white !font-[anonymouspro]`}
    >
      {ind.label}
    </Widget>
  );
};

export const BatteryWidget = ({ type }: { type: "aa" | "d" }) => {
  return <Widget className={`${bgImgMap[type]} !w-[90px]`} />;
};

/** The Multiple Widgets mod's picture of each port */
const MULTIPLE_WIDGETS_PORT_IMAGES: Record<Port, string> = {
  ac: "AC",
  component: "Component",
  composite: "Composite",
  dvi: "DVI-D",
  hdmi: "HDMI",
  parallel: "Parallel",
  pcmcia: "PCMCIA",
  ps2: "PS2",
  rca: "RCA",
  rj: "RJ45",
  serial: "Serial",
  usb: "USB",
  vga: "VGA",
};

export const PortPlateWidget = ({ ports }: { ports: Port[] }) => {
  // The game's plates only have room for its own ports; others are drawn side by side
  if (ports.every((port) => STANDARD_PORTS.includes(port)))
    return (
      <Widget className="!w-[112px] !relative !bg-[url(/images/PortPlate.png)]">
        {[...new Set(ports)].map((port) => (
          <span
            key={port}
            className={`${bgImgMap[port]} absolute top-0 left-0 w-full h-full bg-cover bg-center bg-no-repeat`}
          ></span>
        ))}
      </Widget>
    );
  return (
    <div
      className="h-[50px] min-w-[112px] px-[8px] inline-flex items-center justify-center gap-[4px] bg-[url(/images/PortPlate.png)] bg-[length:100%_100%]"
      title={ports.join(", ")}
    >
      {ports.map((port, index) => (
        <img
          key={index}
          src={`/images/MultipleWidgets/Ports/${MULTIPLE_WIDGETS_PORT_IMAGES[port]}.png`}
          alt={port}
          className="max-h-[36px] max-w-[64px] object-contain"
        />
      ))}
    </div>
  );
};

const Widget = ({
  className,
  children,
}: {
  className: string;
  children?: string | ReactNode;
}) => {
  return (
    <div
      className={`${className} h-[50px] inline-block bg-cover bg-center 
      bg-no-repeat relative`}
    >
      {children}
    </div>
  );
};

type BgImgMap = {
  [key: string]: string;
};
const bgImgMap: BgImgMap = {
  // Full strings for Tailwind to be able to parse the url
  dvi: "!bg-[url(/images/PortDVI.png)]",
  parallel: "!bg-[url(/images/PortParallel.png)]",
  ps2: "!bg-[url(/images/PortPS2.png)]",
  rca: "!bg-[url(/images/PortRCA.png)]",
  rj: "!bg-[url(/images/PortRJ.png)]",
  serial: "!bg-[url(/images/PortSerial.png)]",
  aa: "!bg-[url(/images/BatteryAA.png)]",
  d: "!bg-[url(/images/BatteryD.png)]",
  lit: "!bg-[url(/images/LitIndicator.png)]",
  unlit: "!bg-[url(/images/UnlitIndicator.png)]",
};
