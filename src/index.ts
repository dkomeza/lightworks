import { parseCliArgs } from "./utils/validate-cli";
import { parseInput } from "./core/parser";
import startSimultaion from "./core/core";

const args = process.argv.slice(2);

const { data, error } = parseCliArgs(args);

if (data) {
  const { input, output } = data;

  const { commands, error } = parseInput(input);
  if (error) {
    console.error(`Error parsing input file: ${error}`);
    process.exit(1);
  }

  if (commands.length === 0) {
    console.error("No commands found in the input file.");
    process.exit(1);
  }

  startSimultaion(commands);
} else {
  console.log(
    "The user did not provide valid arguments. Assume they want to have the GUI."
  );
  process.exit(0);
}
