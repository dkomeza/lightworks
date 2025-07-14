import { saveOutput } from "@/core/parser";
import Intersection from "@/core/intersection";
import type { Command } from "@shared/types";

let static_intersection: Intersection | null = null;

export default function startSimultaion(commands: Command[], output: string) {
  const intersection = new Intersection();
  for (const command of commands) {
    intersection.feed(command);
  }

  const result = intersection.getHistory();

  saveOutput(output, result || "");
}

export function getIntersection(): Intersection {
  if (!static_intersection) {
    static_intersection = new Intersection();
  }
  return static_intersection;
}

export function resetIntersection() {
  static_intersection = null;

  static_intersection = new Intersection();
  return static_intersection;
}
