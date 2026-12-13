import { useEffect, useRef, useState } from "react";

/**
 * How much of the page to hide at the top (its header, with the page's margin) and bottom (its
 * footer), which wrap onto more lines in narrow tabs (measured in Chromium).
 */
const getHiddenHeights = (width: number) => ({
  top: width < 475 ? 98 : 58,
  bottom: width < 290 ? 90 : 50,
});

/**
 * The original Text-Field Calculator, embedded from its site (so it works exactly the same, with a
 * result for each line).
 *
 * Like v2, the page can't be styled from here (it's on another origin), so the iframe is made
 * taller than its container and shifted up, clipping off its header and footer.
 */
const Calculator = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width)
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const hidden = getHiddenHeights(width);

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden bg-white">
      <iframe
        src="https://samfundev.github.io/TextFieldCalculator/Calculator.html"
        title="Text-Field Calculator"
        className="absolute left-0 w-full border-0"
        style={{
          top: -hidden.top,
          height: `calc(100% + ${hidden.top + hidden.bottom}px)`,
        }}
      />
    </div>
  );
};

export default Calculator;
