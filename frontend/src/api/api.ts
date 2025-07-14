import Intersection from "@/entities/Intersection";
import { getIntersection, setIntersection } from "@/main";
import type { Command, Direction } from "@shared/types";
import { directionToRoadName } from "@shared/utils";

export default class API {
  static async init() {
    const data = await this.fetchIntersection();

    setIntersection(new Intersection(data));
  }

  static async fetchIntersection() {
    try {
      const response = await fetch("/api/");
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("There was a problem with the fetch operation:", error);
    }
  }

  static async newLane(road: Direction) {
    const command: Command = {
      type: "addLane",
      road: directionToRoadName(road),
    };

    await this.sendCommand(command);
  }

  static async sendCommand(command: Command) {
    try {
      const response = await fetch("/api/command", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ command }),
      });

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      const result = await response.json();
      console.log(result);
      const intersection = getIntersection();
      if (intersection) {
        intersection.updateState(result);
      }
    } catch (error) {
      console.error(
        "There was a problem with the send command operation:",
        error
      );
    }
  }

  static async reset() {
    try {
      const response = await fetch("/api/reset", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      const data = await response.json();
      setIntersection(new Intersection(data));
    } catch (error) {
      console.error("There was a problem with the reset operation:", error);
    }
  }
}
