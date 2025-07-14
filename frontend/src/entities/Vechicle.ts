import { gltfLoader } from "@/utils/loader";
import * as THREE from "three";
import { Direction, type VehicleState, TurnDirection } from "@shared/types";
import gsap from "gsap";
import Intersection from "./Intersection";
import { Lane } from "./Road";

export class Vehicle {
  id: string;
  entity: THREE.Object3D;
  target: Direction;
  turn: TurnDirection = TurnDirection.STRAIGHT; // Default to straight turn
  from: Direction = Direction.NORTH; // Default from direction, can be set later

  constructor(state: VehicleState) {
    this.id = state.id;
    this.entity = new THREE.Object3D();
    this.target = state.to;
    this.turn = state.turn;
    this.from = state.from;

    this.loadModel();
  }

  async loadModel(): Promise<void> {
    try {
      const gltf = await gltfLoader.loadAsync("/models/cars/sedan.glb");
      gltf.scene.traverse((child) => {
        // @ts-ignore
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      const car = gltf.scene;
      const box = new THREE.Box3().setFromObject(car);
      const size = new THREE.Vector3();
      box.getSize(size);

      this.entity.position.z -= size.z / 2; // Center the car on the Z-axis
      this.entity.add(car);
      this.entity.rotation.y = Math.PI;
    } catch (error) {
      console.error(
        "An error occurred while loading the vehicle model:",
        error
      );
    }
  }

  get(): THREE.Object3D {
    return this.entity;
  }

  animate(intersection: Intersection, lane: Lane, callback: () => void): void {
    // Calculate the target position based on the direction
    const destination = intersection.roads.find(
      (road) => road.direction === this.target
    );
    if (!destination) {
      console.error(`No road found for direction: ${this.target}`);
      return;
    }

    const targetLane = destination.lanes.find((lane) => lane.type === 0);
    if (!targetLane) {
      console.error(`No return lane found for road: ${destination.id}`);
      return;
    }

    const start = this.entity.getWorldPosition(new THREE.Vector3());
    const endOfLane = lane.getPosition().start;
    const target = targetLane.getPosition().start;
    const end = targetLane.getPosition().end;

    const startToEndOfLane = new THREE.Vector3().subVectors(endOfLane, start);
    const endOfLaneToTarget = new THREE.Vector3().subVectors(target, endOfLane);
    const targetToEnd = new THREE.Vector3().subVectors(end, target);

    switch (this.from) {
      case Direction.SOUTH:
        startToEndOfLane.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
        endOfLaneToTarget.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
        targetToEnd.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
        break;
      case Direction.WEST:
        startToEndOfLane.applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          -Math.PI / 2
        );
        endOfLaneToTarget.applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          -Math.PI / 2
        );
        targetToEnd.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
        break;
      case Direction.EAST:
        startToEndOfLane.applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          Math.PI / 2
        );
        endOfLaneToTarget.applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          Math.PI / 2
        );
        targetToEnd.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
        break;
      // Default case is NORTH, no rotation needed
      default:
        // No rotation needed for NORTH
        break;
    }

    const localEndOfLane = new THREE.Vector3().addVectors(
      this.entity.position,
      startToEndOfLane
    );
    const localTarget = new THREE.Vector3().addVectors(
      localEndOfLane,
      endOfLaneToTarget
    );
    const localEnd = new THREE.Vector3().addVectors(localTarget, targetToEnd);

    const P0 = this.entity.position.clone();
    const P1 = localEndOfLane.clone();
    const P2 = localTarget.clone();
    const P3 = localEnd.clone();

    const T1 = new THREE.Vector3().subVectors(P1, P0).normalize();
    const T2 = new THREE.Vector3().subVectors(P2, P3).normalize();

    let scalar = 0.45; // Slightly shorter handle for turning left
    switch (this.turn) {
      case TurnDirection.RIGHT:
        scalar = 0.5; // Adjust for right turn
        break;
    }

    const curveLength = P1.distanceTo(P2);
    const handleLength = curveLength * scalar; // Adjust the handle length as needed

    const C1 = new THREE.Vector3().addVectors(
      P1,
      T1.clone().multiplyScalar(handleLength)
    );
    const C2 = new THREE.Vector3().addVectors(
      P2,
      T2.clone().multiplyScalar(handleLength)
    );

    P1.y = P0.y;
    P2.y = P0.y;
    P3.y = P0.y;
    C1.y = P0.y;
    C2.y = P0.y;

    const path = new THREE.CurvePath<THREE.Vector3>();
    path.add(new THREE.LineCurve3(P0, P1));
    path.add(new THREE.CubicBezierCurve3(P1, C1, C2, P2));
    path.add(new THREE.LineCurve3(localTarget, localEnd));
    const t = { value: 0 };

    gsap.to(t, {
      value: 1,
      duration: 2,
      ease: "power1.in",
      onUpdate: () => {
        const point = path.getPointAt(t.value);
        const tangent = path.getTangentAt(t.value).normalize();
        // const axis = new THREE.Vector3(0, 1, 0); // up direction
        const angle = Math.atan2(tangent.x, tangent.z); // rotation around Y
        this.entity.rotation.y = angle;
        this.entity.position.copy(point);
      },
      onComplete: () => {
        this.entity.position.copy(localEnd);
        callback();
      },
    });
  }
}
