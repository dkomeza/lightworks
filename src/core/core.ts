import { type Command, saveOutput } from "@/core/parser";
import Intersection from "@/core/intersection";

export default function startSimultaion(commands: Command[]) {
  const intersection = new Intersection();
  for (const command of commands) {
    intersection.feed(command);
  }

  const result = intersection.getHistory();

  saveOutput("output.json", result || "");
}
