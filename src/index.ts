import { parseCliArgs } from "./utils/validate-cli.js";
import { parseFile } from "./core/parser.js";
import startSimultaion from "./core/core.js";
import createApi from "./api/api.js";

const args = process.argv.slice(2);

const { data, error } = parseCliArgs(args);

if (data) {
  const { input, output } = data;

  const { commands, error } = parseFile(input);
  if (error) {
    console.error(`Error parsing input file: ${error}`);
    process.exit(1);
  }

  if (commands.length === 0) {
    console.error("No commands found in the input file.");
    process.exit(1);
  }

  startSimultaion(commands, output);
} else {
  console.log(
    "The user did not provide valid arguments. Assume they want to have the GUI."
  );
  createApi();
}
