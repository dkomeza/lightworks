export enum Direction {
  NORTH = 0,
  EAST = 1,
  SOUTH = 2,
  WEST = 3,
}

export enum TurnDirection {
  LEFT = 0x01,
  RIGHT = 0x02,
  STRAIGHT = 0x04,
}

export enum LightState {
  RED = 1,
  YELLOW = 2,
  GREEN = 4,
}

export type History = {
  stepStatuses: {
    leftVehicles: string[]; // IDs of vehicles that left the intersection
  }[];
};

export type RoadType = "north" | "east" | "south" | "west";

export type Command =
  | {
      type: "step";
    }
  | {
      type: "addVehicle";
      vehicleId: string;
      startRoad: RoadType;
      endRoad: RoadType;
    }
  | {
      type: "addLane";
      road: RoadType;
    }
  | {
      type: "removeLane";
      road: RoadType;
      laneId: string;
    };

export type VehicleState = {
  id: string;
  from: Direction;
  to: Direction;
  turn: TurnDirection;
  wait: number; // Wait time
  annoyance: number; // Annoyance level
};

export type LaneState = {
  id: string;
  type: number; // Bitmask of TurnDirection
  light: LightState;
  vehicles: VehicleState[];
};

export type RoadState = {
  id: string;
  direction: Direction;
  lanes: LaneState[];
};

export type IntersectionJson = {
  roads: RoadState[];
};
