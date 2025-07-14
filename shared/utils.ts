import { Direction, type RoadType } from "@shared/types";

export const roadDirectionToEnum = (road: RoadType): Direction => {
  switch (road) {
    case "north":
      return Direction.NORTH;
    case "east":
      return Direction.EAST;
    case "south":
      return Direction.SOUTH;
    case "west":
      return Direction.WEST;
    default:
      throw new Error(`Invalid road type: ${road}`);
  }
};

export const directionToRoadName = (direction: Direction): RoadType => {
  switch (direction) {
    case Direction.NORTH:
      return "north";
    case Direction.EAST:
      return "east";
    case Direction.SOUTH:
      return "south";
    case Direction.WEST:
      return "west";
    default:
      throw new Error(`Invalid direction: ${direction}`);
  }
};
