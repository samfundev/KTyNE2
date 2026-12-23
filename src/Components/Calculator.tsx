/**
 * The original Text-Field Calculator, embedded from its site (so it works exactly the same, with a
 * result for each line).
 */
const Calculator = () => {
  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      <iframe
        src="https://samfundev.github.io/TextFieldCalculator/Calculator.html?embed"
        title="Text-Field Calculator"
        className="absolute left-0 w-full h-full border-0"
      />
    </div>
  );
};

export default Calculator;
