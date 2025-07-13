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
  RED = 0,
  YELLOW = 1,
  GREEN = 2,
}

export type History = {
  stepStatuses: {
    leftVehicles: string[]; // IDs of vehicles that left the intersection
  }[];
};

export type IntersectionJson = {
  roads: {
    direction: Direction;
    lanes: {
      type: number; // Bitmask of TurnDirection
      vehicles: {
        id: string;
        from: Direction;
        to: Direction;
        turn: TurnDirection;
        wait: number; // Wait time
        annoyance: number; // Annoyance level
      }[];
    }[];
  }[];
  history: History;
};
