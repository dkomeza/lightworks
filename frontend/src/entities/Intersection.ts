import * as THREE from "three";
import Road from "./Road";
import { Vehicle } from "./Vechicle";
import { textureLoader } from "@/utils/loader";
import { type IntersectionJson } from "@shared/types";

export default class Intersection {
  entity: THREE.Group;
  roads: Road[] = []; // Array to hold roads connected to the intersection

  constructor(state: IntersectionJson) {
    this.entity = new THREE.Group();
    this.entity.name = "Intersection";

    state.roads.forEach((roadData) => {
      const road = new Road(roadData);
      this.roads.push(road);
      this.entity.add(road.get()); // Add the road to the intersection entity
    });

    const intersectionMesh = this.createIntersectionMesh();
    this.entity.add(intersectionMesh);
  }

  private loadTextures(): THREE.MeshStandardMaterial {
    try {
      const diffuseMap = textureLoader.load(
        "/models/asphalt/asphalt_01_diff_1k.jpg"
      );

      diffuseMap.wrapS = THREE.RepeatWrapping;
      diffuseMap.wrapT = THREE.RepeatWrapping;
      diffuseMap.repeat.set(1, 1);

      const asphaltMaterial = new THREE.MeshStandardMaterial({
        map: diffuseMap,
        color: 0x686868, // Default gray color
      });

      return asphaltMaterial;
    } catch (error) {
      console.error("Error loading road textures:", error);
      throw error;
    }
  }

  private createIntersectionMesh(): THREE.Object3D {
    const shape = new THREE.Shape();
    const points: THREE.Vector3[] = [];

    for (let i = 0; i < 5; i++) {
      const ind = i % 4;
      const rotation = (i * Math.PI) / 2;

      const road = this.roads[ind];
      const roadWidth = road.lanes.length * 2;

      const startVec = new THREE.Vector3(-roadWidth / 2, 0, 5);
      const endVec = new THREE.Vector3(roadWidth / 2, 0, 5);

      startVec.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
      endVec.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);

      if (i > 0) {
        const prevEnd = points[points.length - 1];
        const middleVec =
          i % 2 != 0
            ? new THREE.Vector3(prevEnd.x, 0, startVec.z)
            : new THREE.Vector3(startVec.x, 0, prevEnd.z);

        const curve = new THREE.QuadraticBezierCurve3(
          points[points.length - 1],
          middleVec,
          startVec
        );
        points.push(...curve.getPoints(20)); // Add points along the curve
      }

      points.push(startVec);

      if (i < 4) {
        points.push(endVec);
      }
    }

    const points2D = points.map((p) => new THREE.Vector2(p.x, p.z));
    shape.setFromPoints(points2D);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.1, // Slightly raised above the ground
      bevelEnabled: false,
    });
    const material = this.loadTextures();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true; // Enable shadow receiving for the intersection mesh
    mesh.rotateX(Math.PI / 2);
    mesh.rotateY(Math.PI);

    return mesh;
  }

  get(): THREE.Group {
    return this.entity;
  }

  // addVehicle(vehicle: Vehicle, road: Direction) {
  //   const roadInstance = this.roads.find((r) => r.direction === road);
  //   if (roadInstance) {
  //     roadInstance.addVehicle(vehicle);
  //   } else {
  //     console.warn(`No road found in direction: ${road}`);
  //   }
  // }

  step(): void {
    // Update vehicles in all roads
    for (const road of this.roads) {
      for (const vehicle of road.vehicles) {
      }
    }
  }
}
