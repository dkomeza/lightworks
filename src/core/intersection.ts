import {
  Direction,
  type History,
  type IntersectionJson,
  type Command,
  LightState,
  TurnDirection,
} from "../../shared/types.js";

type Movement = {
  from: Direction;
  to: Direction;
  turn: TurnDirection;
};

type Candidate = {
  vehicle: Vehicle;
  from: Direction;
  to: Direction;
  turn: TurnDirection;
  score: number;
};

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
  public turn: TurnDirection; // The direction the vehicle will turn
  public from: Direction; // The direction the vehicle is coming from
  public to: Direction; // The direction the vehicle is going to

  public wait: number;
  public annoyance: number; // Represents the annoyance level of the vehicle

  constructor(id: string, from: Direction, destination: Direction) {
    this.id = id;
    this.from = from;
    this.to = destination;
    this.turn = this.computeDirection(from, destination);

    this.wait = 0; // Initialize wait time
    this.annoyance = 0; // Initialize annoyance level
  }

  private computeDirection(
    from: Direction,
    destination: Direction
  ): TurnDirection {
    const diff = (destination - from + 4) % 4; // Normalize to [0, 3]
    switch (diff) {
      case 0:
        throw new Error(
          `Invalid direction from ${Direction[from]} to ${Direction[destination]}`
        );
      case 1:
        return TurnDirection.LEFT;
      case 2:
        return TurnDirection.STRAIGHT;
      case 3:
        return TurnDirection.RIGHT; // Going from west to south is a left turn
      default:
        throw new Error(
          `Invalid direction from ${Direction[from]} to ${Direction[destination]}`
        );
    }
  }

  // This method is used if the vehicle does not move
  public step(): void {
    this.wait += 1;

    // Annoyance increases as an exponential function after 5 waits
    if (this.wait > 5) {
      this.annoyance = Math.pow(2, this.wait - 4) + 3; // Exponential increase in annoyance
    } else {
      this.annoyance = this.wait;
    }
  }
}

class Lane {
  id: string;
  vehicles: Vehicle[] = [];
  lightState: LightState = LightState.RED; // Default light state
  type: number;

  constructor(
    type: number = TurnDirection.STRAIGHT |
      TurnDirection.LEFT |
      TurnDirection.RIGHT
  ) {
    this.id = `lane-${crypto.randomUUID()}`;

    this.vehicles = [];
    this.type = type;
  }

  setLightState(state: LightState): void {
    this.lightState = state;
  }

  addVehicle(vehicle: Vehicle): void {
    this.vehicles.push(vehicle);
  }

  removeVehicle(vehicleId: string): void {
    this.vehicles = this.vehicles.filter((v) => v.id !== vehicleId);
  }
}

class Road {
  id: string;
  lanes: Lane[] = [];
  direction: Direction;

  constructor(direction: Direction) {
    this.id = `road-${crypto.randomUUID()}`;

    this.direction = direction;
    this.addLane();
  }

  /**
   * Adds a vehicle to the road.
   * @param vehicle - The vehicle to add.
   *
   * This method automatically adds the vehicle to the correct lane based on its turn direction.
   */
  addVehicle(vehicle: Vehicle): void {
    const laneType = vehicle.turn;
    let laneFound = false;

    for (const lane of this.lanes) {
      if ((lane.type & laneType) === laneType) {
        lane.addVehicle(vehicle);
        laneFound = true;
        break;
      }
    }
  }

  removeVehicle(vehicleId: string): void {
    for (const lane of this.lanes) {
      lane.removeVehicle(vehicleId);
    }
  }

  addLane(): void {
    if (this.lanes.length >= 3) {
      return;
    }

    this.lanes.push(new Lane()); // Add a new lane with the remaining types
    this.redoLaneMarks(); // Update the lane types after adding a new lane
  }

  removeLane(laneId: string): void {
    const laneIndex = this.lanes.findIndex((lane) => lane.id === laneId);
    if (laneIndex === -1) {
      return;
    }

    this.lanes.splice(laneIndex, 1);
    this.redoLaneMarks(); // Update the lane types after removing a lane
  }

  private redoLaneMarks(): void {
    let leftLaneTypes =
      TurnDirection.LEFT | TurnDirection.STRAIGHT | TurnDirection.RIGHT;

    for (let i = 0; i < this.lanes.length - 1; i++) {
      let newDirection = 0;
      if (leftLaneTypes & TurnDirection.LEFT) {
        newDirection = TurnDirection.LEFT;
      } else if (leftLaneTypes & TurnDirection.STRAIGHT) {
        newDirection = TurnDirection.STRAIGHT;
      }

      this.lanes[i].type = newDirection;
      leftLaneTypes &= ~this.lanes[i].type; // Remove the type of the lane from the available types
    }
    // Set the last lane to the remaining types
    if (this.lanes.length > 0) {
      this.lanes[this.lanes.length - 1].type = leftLaneTypes;
    }
  }
}

/**
 * Represents an intersection in the traffic simulation.
 * This class is responsible for processing commands related to the intersection.
 */
export default class Intersection {
  roads: Road[];
  history: History;
  constructor() {
    this.roads = [
      new Road(Direction.NORTH),
      new Road(Direction.EAST),
      new Road(Direction.SOUTH),
      new Road(Direction.WEST),
    ];
    this.history = { stepStatuses: [] };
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
        this.roads[startDirection].addVehicle(vehicle);
        break;
      }
      case "addLane": {
        const roadDirection = directionNameToEnum(command.road);
        this.addLane(roadDirection);
        break;
      }
      case "removeLane": {
        const roadDirection = directionNameToEnum(command.road);
        const laneId = command.laneId;
        this.removeLane(roadDirection, laneId);
        break;
      }
    }
  }

  public getHistory(): any {
    return this.history;
  }

  public json(): IntersectionJson {
    return {
      roads: this.roads.map((road) => ({
        id: road.id,
        direction: road.direction,
        lanes: road.lanes.map((lane) => ({
          id: lane.id,
          type: lane.type,
          light: lane.lightState,
          vehicles: lane.vehicles.map((vehicle) => ({
            id: vehicle.id,
            from: vehicle.from,
            to: vehicle.to,
            turn: vehicle.turn,
            wait: vehicle.wait,
            annoyance: vehicle.annoyance,
          })),
        })),
      })),
    };
  }

  public addLane(direction: Direction): void {
    const road = this.roads[direction];

    if (!road) {
      throw new Error(`Invalid direction: ${Direction[direction]}`);
    }

    road.addLane();
  }

  public removeLane(direction: Direction, lane: string): void {
    const road = this.roads[direction];

    if (!road) {
      throw new Error(`Invalid direction: ${Direction[direction]}`);
    }

    road.removeLane(lane);
  }

  /**
   * Checks if two movements can happen simultaneously without conflict.
   * @param a - The first movement.
   * @param b - The second movement.
   * @returns True if both movements can happen simultaneously, false otherwise.
   */
  public canBothGo(a: Movement, b: Movement): boolean {
    if (a.to === b.to) return false; // Same destination, conflict
    if (a.from === b.from) return true; // Same road, different lanes (always safe)

    // Check the straight movement
    if (
      a.turn === TurnDirection.STRAIGHT &&
      b.turn === TurnDirection.STRAIGHT
    ) {
      return a.to === b.from; // If both going straight, conflict only if they are crossing paths
    }

    // Check the right turn - this is safe because of the same destination check returns first
    if (a.turn === TurnDirection.RIGHT || b.turn === TurnDirection.RIGHT) {
      return true;
    }

    if (a.turn === TurnDirection.LEFT && b.turn === TurnDirection.LEFT) {
      return (a.from + 2) % 4 === b.from || (b.from + 2) % 4 === a.from; // Both turning left, conflict if they are crossing paths
    }

    return false;
  }

  private constructConnectionMatrix(candidates: Candidate[]) {
    const matrix = Array.from({ length: candidates.length }, () =>
      Array(candidates.length).fill(false)
    );

    for (let i = 0; i < candidates.length; i++) {
      for (let j = 0; j < candidates.length; j++) {
        if (i === j) continue; // Skip self-comparison
        matrix[i][j] = !this.canBothGo(
          {
            from: candidates[i].from,
            to: candidates[i].to,
            turn: candidates[i].turn,
          },
          {
            from: candidates[j].from,
            to: candidates[j].to,
            turn: candidates[j].turn,
          }
        );
      }
    }

    return matrix;
  }

  private selectMWIS(candidate: Candidate[], matrix: boolean[][]) {
    const n = candidate.length;
    let bestScore = 0;
    let bestSet: number[] = [];

    const isIndependent = (subset: number[]) => {
      for (let i = 0; i < subset.length; i++) {
        for (let j = i + 1; j < subset.length; j++) {
          if (matrix[subset[i]][subset[j]]) {
            return false; // Found a conflict
          }
        }
      }
      return true; // No conflicts found
    };

    for (let mask = 0; mask < 1 << n; mask++) {
      const subset: number[] = [];
      let totalWeight = 0;

      for (let i = 0; i < n; i++) {
        if ((mask >> i) & 1) {
          subset.push(i);
          totalWeight += candidate[i].score;
        }
      }

      if (
        isIndependent(subset) &&
        (totalWeight > bestScore ||
          (totalWeight === bestScore && subset.length > bestSet.length))
      ) {
        bestScore = totalWeight;
        bestSet = subset;
      }
    }

    return bestSet.map((index) => candidate[index]);
  }

  private selectGreenLanes() {
    const candidates: Candidate[] = [];

    for (const road of this.roads) {
      for (const lane of road.lanes) {
        if (lane.vehicles.length === 0) continue; // Skip empty lanes

        let score = 0;
        for (let i = 0; i < lane.vehicles.length; i++) {
          const vehicle = lane.vehicles[i];
          if (i < 3) {
            score += vehicle.annoyance; // Use annoyance as the score for the first 3 vehicles
          } else {
            score += vehicle.annoyance / (i - 2);
          }
        }

        const v = lane.vehicles[0];
        const candidate: Candidate = {
          vehicle: v,
          from: v.from,
          to: v.to,
          turn: v.turn,
          score: score, // Use annoyance as the score
        };
        candidates.push(candidate);
      }
    }

    const connectionMatrix = this.constructConnectionMatrix(candidates);

    const selectedCandidates = this.selectMWIS(candidates, connectionMatrix);

    // Set the green lanes for the roads
    for (const candidate of selectedCandidates) {
      const road = this.roads[candidate.from];
      const lane = road.lanes.find(
        (l) => (l.type & candidate.turn) === candidate.turn
      );
      if (!lane) continue; // Skip if no lane found for the movement
      lane.setLightState(LightState.GREEN); // Set the lane light to green
    }
  }

  private moveVehicles(): void {
    const leftVehicles: string[] = [];
    for (const road of this.roads) {
      for (const lane of road.lanes) {
        if (lane.lightState !== LightState.GREEN) continue; // Only move vehicles in green lanes

        const v = lane.vehicles.shift(); // Remove the first vehicle in the lane
        if (v) {
          leftVehicles.push(v.id); // Collect the ID of the vehicle that left
        }
      }
    }

    this.history.stepStatuses.push({
      leftVehicles: leftVehicles, // Store the IDs of vehicles that left this step
    });
  }

  private step(): void {
    // Clear the light states for all lanes
    for (const road of this.roads) {
      for (const lane of road.lanes) {
        lane.lightState = LightState.RED; // Reset all lanes to red
      }
    }

    this.selectGreenLanes();

    // Move vehicles based on the green lanes
    this.moveVehicles();

    // Process each vehicle in the roads (add annoyance and wait)
    for (const road of this.roads) {
      for (const lane of road.lanes) {
        for (const vehicle of lane.vehicles) {
          vehicle.step();
        }
      }
    }
  }
}
