import { Bomb } from "../Utils/EdgeworkUtils";
import {
  BatteryWidget,
  IndWidget,
  PortPlateWidget,
  SerialWidget,
} from "./Widgets";

const Edgework = ({ bomb }: { bomb: Bomb }) => {
  const { batteries, holders, indicators, portPlates, serial } = bomb;
  const numOfAAPairs = batteries - holders > 0 ? batteries - holders : 0;
  const numOfD = batteries - 2 * numOfAAPairs;

  const edgeworkChildren = [];

  for (let aaPair = 0; aaPair < numOfAAPairs && aaPair < holders; aaPair++)
    edgeworkChildren.push(<BatteryWidget key={`aa${aaPair}`} type="aa" />);
  for (let dBatt = 0; dBatt < numOfD; dBatt++)
    edgeworkChildren.push(<BatteryWidget key={`d${dBatt}`} type="d" />);

  indicators.forEach((ind, index) =>
    edgeworkChildren.push(<IndWidget key={`ind${index}`} ind={ind} />)
  );

  portPlates.forEach((plate, index) =>
    edgeworkChildren.push(<PortPlateWidget key={`plate${index}`} ports={plate} />)
  );

  if (serial) edgeworkChildren.push(<SerialWidget key="serial" sn={serial} />);

  return (
    <div className="bg-jet flex flex-wrap justify-center gap-2 min-w-[380px]">
      {edgeworkChildren}
    </div>
  );
};

export default Edgework;
