import type { Result } from "./index.js";

type CLIArgs = {
  input: string;
  output: string;
};
/**
 * Validates whether the provided command line arguments are valid for the CLI.
 * @param args - The command line arguments to validate.
 * @returns A Result object containing the parsed CLI arguments or an error message.
 */
export function parseCliArgs(args: string[]): Result<CLIArgs, string> {
  if (args.length < 2) {
    return {
      data: null,
      error: "Not enough arguments provided.",
    };
  }

  // Check only the required arguments
  const input = args[0].trim();
  const output = args[1].trim();
  if (!input || !output) {
    return {
      data: null,
      error: "Input and output arguments cannot be empty.",
    };
  }
  return {
    data: {
      input,
      output,
    },
    error: null,
  };
}
