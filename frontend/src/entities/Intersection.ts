import * as THREE from "three";
import Road from "./Road";
import { textureLoader } from "@/utils/loader";
import { type IntersectionJson } from "@shared/types";

export default class Intersection {
  entity: THREE.Group;
  roads: Road[] = []; // Array to hold roads connected to the intersection

  private intersectionMaterial: THREE.MeshStandardMaterial | null = null; // Cached material for the intersection mesh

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
    if (this.intersectionMaterial) {
      return this.intersectionMaterial; // Return cached material if available
    }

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

      this.intersectionMaterial = asphaltMaterial; // Cache the material for reuse
      return asphaltMaterial;
    } catch (error) {
      console.error("Error loading road textures:", error);
      throw error;
    }
  }

  private generateIntersectionGeometry(): THREE.ExtrudeGeometry {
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

    geometry.rotateX(Math.PI / 2); // Rotate to align with the ground plane
    geometry.rotateZ(Math.PI); // Rotate to face the correct direction

    return geometry;
  }

  private createIntersectionMesh(): THREE.Object3D {
    const material = this.loadTextures();
    const geometry = this.generateIntersectionGeometry();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true; // Enable shadow receiving for the intersection mesh
    mesh.name = "Intersection Mesh";

    return mesh;
  }

  get(): THREE.Group {
    return this.entity;
  }

  public updateState(state: IntersectionJson): void {
    let roadsChanged = false;

    // Update roads based on the new state
    this.roads.forEach((road) => {
      const roadData = state.roads.find((r) => r.direction === road.direction);
      if (roadData) {
        const res = road.updateState(roadData);
        if (res) {
          roadsChanged = true;
        }
      }
    });

    // If roads have changed, update the intersection mesh
    if (roadsChanged) {
      const oldMesh = this.entity.getObjectByName("Intersection Mesh");
      const newMesh = this.createIntersectionMesh();
      this.entity.add(newMesh);
      if (oldMesh) {
        // Remove the old mesh after adding the new one to prevent flickering
        this.entity.remove(oldMesh);
      }
    }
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
