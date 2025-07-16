import "./style.css";

import * as THREE from "three";

import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { gltfLoader } from "./utils/loader";
import Intersection from "./entities/Intersection";
import setupEnvironment from "./entities/Environment";
import Stats from "stats.js";
import gsap from "gsap";
import API from "./api/api";
import ui from "./ui";
import type { Command } from "@shared/types";

const raycaster = new THREE.Raycaster();
const stats = new Stats();

let intersection: Intersection | null = null;
let scene: THREE.Scene | null = null;

let commandQueue: Command[] = [
  {
    type: "addVehicle",
    vehicleId: "vehicle1",
    startRoad: "east",
    endRoad: "south",
  },
  // {
  //   type: "addVehicle",
  //   vehicleId: "vehicle2",
  //   startRoad: "west",
  //   endRoad: "north",
  // },
  // {
  //   type: "addVehicle",
  //   vehicleId: "vehicle2",
  //   startRoad: "north",
  //   endRoad: "west",
  // },
  // {
  //   type: "step",
  // },
  {
    type: "step",
  },
  // {
  //   type: "step",
  // },
  // {
  //   type: "addVehicle",
  //   vehicleId: "vehicle3",
  //   startRoad: "west",
  //   endRoad: "south",
  // },
  // {
  //   type: "addVehicle",
  //   vehicleId: "vehicle4",
  //   startRoad: "west",
  //   endRoad: "south",
  // },
  // {
  //   type: "step",
  // },
  // {
  //   type: "step",
  // },
];

function sceneSetup() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // softer shadows
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x87ceeb, 0.002); // light blue fog
  scene.background = new THREE.Color(0x87ceeb); // sky blue

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    500
  );
  camera.position.set(10, 20, 20);

  return { renderer, scene, camera };
}

function lightSetup(scene: THREE.Scene) {
  scene.add(new THREE.AmbientLight(0x444444));

  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(50, 100, 50);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 4096; // default
  directionalLight.shadow.mapSize.height = 4096; // default
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 500;
  directionalLight.shadow.camera.left = -50;
  directionalLight.shadow.camera.right = 50;
  directionalLight.shadow.camera.top = 50;
  directionalLight.shadow.camera.bottom = -50;
  scene.add(directionalLight);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5);
  hemi.position.set(20, 100, 0);
  scene.add(hemi);
}

function createGround(scene: THREE.Scene) {
  gltfLoader.load(
    "/models/environment/block-grass-overhang-large.glb",
    (gltf) => {
      const environment = gltf.scene;
      environment.traverse((child) => {
        // @ts-ignore
        if (child.isMesh) {
          child.castShadow = false; // Disable shadow casting for the environment meshes
          child.receiveShadow = true; // Enable shadow receiving for the environment meshes
        }
      });

      const envClone = environment.clone();
      envClone.position.set(0, -2.5, 0);
      envClone.scale.set(2.5, 2.5, 2.5);
      scene.add(envClone);
      const clones = 20;
      const offset = 3;
      for (let i = 0; i < clones; i++) {
        for (let j = 0; j < clones; j++) {
          const clone = envClone.clone();
          clone.position.set(
            i * offset - ((clones - 1) / 2) * offset,
            -2.5,
            j * offset - ((clones - 1) / 2) * offset
          );
          scene.add(clone);
        }
      }
    },
    undefined,
    (error) => {
      console.error(
        "An error occurred while loading the environment model:",
        error
      );
    }
  );

  const fogGeometry = new THREE.BoxGeometry(60, 60, 60);
  const fogMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uCenter: { value: new THREE.Vector3(0, 0, 0) },
      uRadius: { value: 50 },
      uMaxRadius: { value: 70 },
      uColor: { value: new THREE.Color(0xcccccc) },
    },
    vertexShader: `varying vec3 vPosition;
  void main() {
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`,
    fragmentShader: `varying vec3 vPosition;
  uniform vec3 uCenter;
  uniform float uRadius;
  uniform float uMaxRadius;
  uniform vec3 uColor;

  void main() {
    float dist = length(vPosition.xz - uCenter.xz);
    float fogFactor = smoothstep(uRadius, uMaxRadius, dist);
    gl_FragColor = vec4(uColor, fogFactor * 0.9);
  }`,
  });

  const fogSphere = new THREE.Mesh(fogGeometry, fogMaterial);
  fogSphere.position.set(0, 0, 0);
  scene.add(fogSphere);
}

function onClick(
  event: MouseEvent,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
) {
  const mouse = new THREE.Vector2();
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const intersects = raycaster.intersectObjects(scene.children, true);
  if (intersects.length > 0) {
    const object = intersects[0].object;
    if (object.userData.action) {
      object.userData.action(); // Call the action associated with the clicked object
    } else {
      console.log("Clicked on:", object.name || "Unnamed Object");
    }
  }
}

async function init() {
  const { renderer, scene: newScene, camera } = sceneSetup();
  scene = newScene; // Store the scene globally for later use

  document.body.appendChild(renderer.domElement);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  window.addEventListener(
    "click",
    (event) => {
      if (!scene) return; // Ensure scene is initialized
      onClick(event, scene, camera);
    },
    false
  );

  // Camera controls:
  new OrbitControls(camera, renderer.domElement);

  // Add lights to the scene
  lightSetup(scene);

  // Create ground
  createGround(scene);

  // Load environment
  setupEnvironment(scene);

  document.body.appendChild(stats.dom);
  stats.showPanel(0); // 0: fps, 1: ms, 2: memory

  window.addEventListener("keydown", (event) => {
    console.log(event);
    if (event.code === "Escape") {
      // Reset camera position on Escape key press
      gsap.to(camera.position, {
        x: 10,
        y: 20,
        z: 20,
        duration: 1,
      });
    } else if (event.code === "Space") {
      if (intersection) {
        simulationStep();
      }
    }
  });

  // Animation loop
  function animate() {
    stats.begin();
    if (scene && camera && renderer) {
      renderer.render(scene, camera);
    }
    stats.end();
    requestAnimationFrame(animate);
  }
  animate();

  await API.init();
  await API.reset();

  for (let i = 0; i < 1; i++) {
    await simulationStep();
  }

  ui.setCommands(commandQueue);
}

export function setIntersection(i: Intersection) {
  if (intersection) {
    scene?.remove(intersection.get());
  }

  intersection = i;
  if (scene) {
    scene.add(intersection.get());
  } else {
    console.warn("Scene is not initialized yet.");
  }
}

export function getIntersection(): Intersection | null {
  return intersection;
}

function handleFileUpload(event: Event) {
  event.preventDefault();
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];

  if (!file) {
    console.error("No file selected");
    return;
  }

  input.value = ""; // Clear the input value to allow re-uploading the same file

  const reader = new FileReader();
  reader.onload = (e) => {
    const content = e.target?.result as string;
    try {
      const jsonData = JSON.parse(content);
      commandQueue.push(...jsonData.commands);
      console.log("Commands loaded:", commandQueue);
      ui.setCommands(commandQueue);
    } catch (error) {
      console.error("Error parsing JSON:", error);
    }
  };
  reader.onerror = (error) => {
    console.error("Error reading file:", error);
  };
  reader.readAsText(file);
}

async function simulationStep() {
  if (!intersection || intersection.isBusy()) {
    return;
  }
  // Process commands from the queue
  if (commandQueue.length > 0) {
    const command = commandQueue.shift();
    console.log("Processing command:", command);
    if (command) {
      await API.sendCommand(command);
    }
    ui.setCommands(commandQueue);
  }
}

function resetSimulation() {
  API.reset();
}

declare global {
  interface Window {
    handleFileUpload: (event: Event) => void;
    simulationStep: () => void;
    resetSimulation: () => void;
  }
}

window.handleFileUpload = handleFileUpload;
window.simulationStep = simulationStep;
window.resetSimulation = resetSimulation;

init();
