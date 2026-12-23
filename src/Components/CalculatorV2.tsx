// Height of the page's tab bar
const HIDDEN_TOP = 43;

/**
 * Text-Field Calculator v2, embedded from its site.
 *
 * The page can't be styled from here (it's on another origin), so the iframe is made taller than
 * its container and shifted up, clipping off everything but the text field.
 */
const CalculatorV2 = () => (
  <div className="relative h-full w-full overflow-hidden bg-[#1e1e1e]">
    <iframe
      src="https://samfundev.github.io/TextFieldCalculator/Calculator-v2.html?embed"
      title="Text-Field Calculator v2"
      className="absolute left-0 w-full border-0"
      style={{
        top: -HIDDEN_TOP,
        height: `calc(100% + ${HIDDEN_TOP}px)`,
      }}
    />
  </div>
);

export default CalculatorV2;
