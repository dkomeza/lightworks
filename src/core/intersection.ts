import type { Command } from "./parser";

enum Direction {
  NORTH = 0,
  EAST = 1,
  SOUTH = 2,
  WEST = 3,
}

function directionNameToEnum(direction: string): Direction {
  switch (direction.toLowerCase()) {
    case "north":
      return Direction.NORTH;
    case "east":
      return Direction.EAST;
    case "south":
      return Direction.SOUTH;
    case "west":
      return Direction.WEST;
    default:
      throw new Error(`Invalid direction: ${direction}`);
  }
}

class Vehicle {
  id: string;
  from: Direction;
  destination: Direction;
  constructor(id: string, from: Direction, destination: Direction) {
    this.id = id;
    this.from = from;
    this.destination = destination;
  }
}

/**
 * Represents an intersection in the traffic simulation.
 * This class is responsible for processing commands related to the intersection.
 */
export default class Intersection {
  roads: Vehicle[][] = [];
  constructor() {
    this.roads = Array.from({ length: 4 }, () => []);
  }

  feed(command: Command): void {
    switch (command.type) {
      case "step":
        this.step();
        break;
      case "addVehicle": {
        const { vehicleId, startRoad, endRoad } = command;
        const startDirection = directionNameToEnum(startRoad);
        const endDirection = directionNameToEnum(endRoad);
        const vehicle = new Vehicle(vehicleId, startDirection, endDirection);
        this.roads[startDirection].push(vehicle); // Assume that the road is a queue
      }
    }
  }

  getHistory(): any {}

  state(): { road: string; vehicles: string[] }[] {
    const state = this.roads.map((road, index) => ({
      road: Direction[index],
      vehicles: road.map((vehicle) => vehicle.id),
    }));
    return state;
  }

  private step(): void {
    
  }
}
