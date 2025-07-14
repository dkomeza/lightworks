import type VolatileFile from "formidable/VolatileFile";
import * as fs from "fs";
import { Writable } from "stream";
import type { Command } from "@shared/types";

type ParserResult = {
  commands: Command[];
  error?: string;
};

/**
 * Parses the input file and returns a structured result.
 * @param filePath - The path to the input file.
 * @returns An object containing the parsed commands or an error message.
 */
export function parseFile(filePath: string): ParserResult {
  if (!fs.existsSync(filePath)) {
    return {
      commands: [],
      error: `File not found: ${filePath}`,
    };
  }

  try {
    const content = fs.readFileSync(filePath, "utf-8");

    const data = JSON.parse(content)["commands"] as Command[];
    if (!Array.isArray(data)) {
      return {
        commands: [],
        error: "Invalid format: 'commands' should be an array.",
      };
    }

    return {
      commands: data,
    };
  } catch (error) {
    return {
      commands: [],
      error: `Error reading file: ${
        error instanceof Error ? error.message : String(error)
      }`,
    };
  }
}

export function parseInput(input: string): ParserResult {
  try {
    const data = JSON.parse(input)["commands"] as Command[];
    if (!Array.isArray(data)) {
      return {
        commands: [],
        error: "Invalid format: 'commands' should be an array.",
      };
    }

    return {
      commands: data,
    };
  } catch (error) {
    return {
      commands: [],
      error: `Error parsing input: ${
        error instanceof Error ? error.message : String(error)
      }`,
    };
  }
}

export class ResultWritable extends Writable {
  public result?: ParserResult;
  private chunks: Buffer[] = [];

  _write(
    chunk: any,
    encoding: BufferEncoding,
    callback: (error?: Error | null) => void
  ) {
    this.chunks.push(Buffer.from(chunk, encoding));
    callback();
  }

  _final(callback: (error?: Error | null) => void) {
    const buffer = Buffer.concat(this.chunks);
    const content = buffer.toString("utf-8");
    this.result = parseInput(content);
    callback();
  }
}

export function fileHandler(file?: VolatileFile): ResultWritable {
  return new ResultWritable();
}

export function saveOutput(filePath: string, data: any): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error(`Error writing to file: ${filePath}`, error);
  }
}
