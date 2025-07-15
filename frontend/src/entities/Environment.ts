import * as THREE from "three";
import { gltfLoader } from "../utils/loader";

const MAX_DIST = 30;
const CENTER_CLEARANCE = 5; // Center area to leave clear

type EnvironmentItem = {
  file: string;
  count: number;
  randomSize: boolean;
};

const environment: EnvironmentItem[] = [
  {
    file: "grass",
    count: 300,
    randomSize: true,
  },
  {
    file: "flowers",
    count: 100,
    randomSize: true,
  },
  {
    file: "flowers-tall",
    count: 50,
    randomSize: true,
  },
  {
    file: "tree",
    count: 50,
    randomSize: true,
  },
  {
    file: "tree-pine",
    count: 50,
    randomSize: true,
  },
  {
    file: "tree-pine-small",
    count: 50,
    randomSize: true,
  },
  {
    file: "rocks",
    count: 50,
    randomSize: true,
  },
  {
    file: "plant",
    count: 200,
    randomSize: true,
  },
];

export default function setupEnvironment(scene: THREE.Scene) {
  return;
  const environmentGroup = new THREE.Group();
  environmentGroup.name = "Environment";

  for (const env of environment) {
    const { file, count, randomSize } = env;
    gltfLoader.load(
      `/models/environment/${file}.glb`,
      (gltf) => {
        const model = gltf.scene;
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        placeRandomly(scene, model, count, randomSize);
      },
      undefined,
      (error) => {
        console.error(`An error occurred while loading ${env}:`, error);
      }
    );
  }

  scene.add(environmentGroup);
}

function placeRandomly(
  scene: THREE.Scene,
  obj: THREE.Group,
  count: number = 100,
  randomSize: boolean = true
) {
  for (let i = 0; i < count; i++) {
    const clone = obj.clone();

    const offsetX =
      Math.random() * (MAX_DIST - CENTER_CLEARANCE) + CENTER_CLEARANCE; // Random offset for x
    const offsetZ =
      Math.random() * (MAX_DIST - CENTER_CLEARANCE) + CENTER_CLEARANCE; // Random offset for z

    const multiplierX = Math.random() < 0.5 ? 1 : -1; // Randomly choose direction
    const multiplierZ = Math.random() < 0.5 ? 1 : -1; // Randomly choose direction

    const x = multiplierX * offsetX; // Random x position
    const z = multiplierZ * offsetZ; // Random z position

    clone.position.set(x, 0, z);
    clone.rotation.y = Math.random() * Math.PI * 2; // Random rotation

    if (randomSize) {
      const scale = Math.random() * 0.5 + 0.5; // Random scale between 0.5 and 1.0
      clone.scale.set(scale, scale, scale);
    }
    scene.add(clone);
  }
}
