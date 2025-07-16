import { describe, expect, it } from "bun:test";

import Intersection from "@/core/intersection";
import { TurnDirection, Direction } from "@shared/types";

describe("Intersection collision detection", () => {
  it("should handle straight movements correctly", () => {
    const intersection = new Intersection();

    // No conflict when both vehicles are going straight on opposite roads
    for (let i = 0; i < 4; i++) {
      const from = i;
      const to = (i + 2) % 4;

      expect(
        intersection.canBothGo(
          { from, to, turn: TurnDirection.STRAIGHT },
          { from: to, to: from, turn: TurnDirection.STRAIGHT }
        )
      ).toBe(true);
    }

    // Conflict when not opposite roads
    for (let i = 0; i < 4; i++) {
      const fromA = i;
      const toA = (i + 2) % 4;

      for (let j = -1; j <= 1; j += 2) {
        const fromB = (i + j + 4) % 4; // Ensure we don't go out of bounds
        const toB = (fromB + 2) % 4;

        expect(
          intersection.canBothGo(
            { from: fromA, to: toA, turn: TurnDirection.STRAIGHT },
            { from: fromB, to: toB, turn: TurnDirection.STRAIGHT }
          )
        ).toBe(false);
      }
    }

    // Check for conflict when both going straight on the same road
    expect(
      intersection.canBothGo(
        {
          from: Direction.NORTH,
          to: Direction.SOUTH,
          turn: TurnDirection.STRAIGHT,
        },
        {
          from: Direction.NORTH,
          to: Direction.SOUTH,
          turn: TurnDirection.STRAIGHT,
        }
      )
    ).toBe(false);
  });

  it("should handle right turns correctly", () => {
    const intersection = new Intersection();

    // Right turns should never conflict with each other
    for (let i = 0; i < 4; i++) {
      const from = (i + 0) % 4;
      const to = (i + 1) % 4;

      expect(
        intersection.canBothGo(
          { from, to, turn: TurnDirection.RIGHT },
          { from: to, to: (to + 1) % 4, turn: TurnDirection.RIGHT }
        )
      ).toBe(true);
    }
  });

  it("should handle left turns correctly", () => {
    const intersection = new Intersection();

    // Left turns should conflict if they are crossing paths
    expect(
      intersection.canBothGo(
        { from: Direction.NORTH, to: Direction.EAST, turn: TurnDirection.LEFT },
        { from: Direction.EAST, to: Direction.SOUTH, turn: TurnDirection.LEFT }
      )
    ).toBe(false);

    expect(
      intersection.canBothGo(
        { from: Direction.NORTH, to: Direction.EAST, turn: TurnDirection.LEFT },
        { from: Direction.WEST, to: Direction.NORTH, turn: TurnDirection.LEFT }
      )
    ).toBe(false);

    expect(
      intersection.canBothGo(
        { from: Direction.NORTH, to: Direction.EAST, turn: TurnDirection.LEFT },
        { from: Direction.SOUTH, to: Direction.WEST, turn: TurnDirection.LEFT }
      )
    ).toBe(true);
  });

  it("should handle mixed movements correctly", () => {
    const intersection = new Intersection();

    // Straight and right turn should not conflict
    expect(
      intersection.canBothGo(
        {
          from: Direction.NORTH,
          to: Direction.SOUTH,
          turn: TurnDirection.STRAIGHT,
        },
        { from: Direction.EAST, to: Direction.NORTH, turn: TurnDirection.RIGHT }
      )
    ).toBe(true);

    expect(
      intersection.canBothGo(
        {
          from: Direction.NORTH,
          to: Direction.SOUTH,
          turn: TurnDirection.STRAIGHT,
        },
        { from: Direction.WEST, to: Direction.SOUTH, turn: TurnDirection.RIGHT }
      )
    ).toBe(false);

    // Straight and left turn should conflict if crossing paths
    expect(
      intersection.canBothGo(
        {
          from: Direction.NORTH,
          to: Direction.SOUTH,
          turn: TurnDirection.STRAIGHT,
        },
        { from: Direction.WEST, to: Direction.NORTH, turn: TurnDirection.LEFT }
      )
    ).toBe(false);
  });


});
