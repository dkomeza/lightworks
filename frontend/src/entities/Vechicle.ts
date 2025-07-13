import { gltfLoader } from "@/utils/loader";
import * as THREE from "three";
import { type Direction } from "./Road";

export class Vehicle {
  entity: THREE.Object3D;
  target: Direction;

  constructor(target: Direction = "north") {
    this.entity = new THREE.Object3D();
    this.target = target;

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

      car.translateZ(-size.z / 2); // Make sure that (0,0,0) is at the front center of the car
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
}
