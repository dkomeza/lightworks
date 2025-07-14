import Intersection from "@/entities/Intersection";
import { getIntersection, setIntersection } from "@/main";
import type { Direction } from "@shared/types";

async function fetchIntersectionData() {
  try {
    const response = await fetch("/api/");
    if (!response.ok) {
      throw new Error("Network response was not ok");
    }
    const data = await response.json();
    console.log("Intersection data fetched:", data);
    return data;
  } catch (error) {
    console.error("There was a problem with the fetch operation:", error);
  }
}

export default async function initAPI() {
  const data = await fetchIntersectionData();

  setIntersection(new Intersection(data));
}

export async function createNewLane(road: Direction) {
  try {
    const response = await fetch("/api/lane", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ road }),
    });

    if (!response.ok) {
      throw new Error("Network response was not ok");
    }

    const result = await response.json();
    const intersection = getIntersection();
    if (intersection) {
      intersection.updateState(result);
    }
  } catch (error) {
    console.error("There was a problem with the create lane operation:", error);
  }
}
