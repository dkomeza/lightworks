import { Vehicle } from "./Vechicle";
import { gltfLoader, svgLoader, textureLoader } from "@/utils/loader";
import * as THREE from "three";
import {
  Direction,
  LightState,
  TurnDirection,
  type IntersectionJson,
  type LaneState,
  type VehicleState,
} from "@shared/types";
import API from "@/api/api";
import gsap from "gsap";
import type Intersection from "./Intersection";

const LANE_WIDTH = 2; // Width of a single lane

class RoadLights {
  lanes: Lane[]; // Reference to the lanes in the road
  entity: THREE.Group;

  constructor(lanes: Lane[]) {
    this.lanes = lanes;
    this.entity = new THREE.Group();
  }

  render() {
    this.entity.position.set(0, -0.05, 0);

    if (this.entity.getObjectByName("Handler")) {
      const handler = this.entity.getObjectByName("Handler") as THREE.Mesh;
      handler.geometry.computeBoundingBox();
      if (!handler.geometry.boundingBox) {
        return;
      }

      const width =
        handler.geometry.boundingBox.max.z - handler.geometry.boundingBox.min.z;
      const targetWidth = LANE_WIDTH * this.lanes.length + 2; // Width of the light based on the number of lanes
      const scale = targetWidth / width;

      gsap.to(handler.scale, {
        duration: 0.2,
        x: scale,
        z: scale,
        ease: "power1.inOut",
      });
    } else {
      gltfLoader.load("/models/roads/sign-highway-wide.glb", (gltf) => {
        const lightMesh = gltf.scene.children[0] as THREE.Mesh;
        lightMesh.rotation.y = Math.PI / 2; // Rotate the light to face upwards
        lightMesh.castShadow = true; // Enable shadow casting for the light mesh

        lightMesh.name = "Handler";
        lightMesh.geometry.computeBoundingBox();

        if (!lightMesh.geometry.boundingBox) {
          return;
        }

        const width =
          lightMesh.geometry.boundingBox.max.z -
          lightMesh.geometry.boundingBox.min.z;

        const targetWidth = LANE_WIDTH * this.lanes.length + 2; // Width of the light based on the number of lanes

        const scale = targetWidth / width;
        lightMesh.scale.set(scale, 4, scale); // Scale the light mesh to fit the
        this.entity.add(lightMesh);
      });
    }
  }
}

const LANE_START_OFFSET = 3;

export class Lane {
  id: string;
  parent: Road; // Reference to the parent road
  type: number;
  entity: THREE.Object3D;
  vehicles: Vehicle[] = [];

  size = {
    width: LANE_WIDTH,
    height: 0.1, // Height of the lane
    length: 26, // Length of the lane segment
  };
  light: LightState = LightState.RED;

  constructor(
    state: IntersectionJson["roads"][number]["lanes"][number],
    parent: Road
  ) {
    this.id = state.id;
    this.type = state.type;
    this.light = state.light;
    this.entity = this.render();
    this.updateArrow(); // Update the arrow based on the lane type
    this.updateLightState(this.light); // Update the light state based on the initial state

    state.vehicles.forEach((vehicle, i) => {
      const newVehicle = new Vehicle(vehicle);
      this.vehicles.push(newVehicle); // Add the new vehicle to the lane
      this.entity.add(newVehicle.get()); // Add the vehicle mesh to the lane
      newVehicle.entity.position.set(
        this.size.width / 2,
        0.05,
        3 * i + LANE_START_OFFSET
      ); // Position the vehicle at the start of the lane
    });

    this.parent = parent; // Set the parent road reference
  }

  private loadTextures(): THREE.MeshStandardMaterial {
    try {
      const diffuseMap = textureLoader.load(
        "/models/asphalt/asphalt_01_diff_1k.jpg"
      );

      diffuseMap.wrapS = THREE.RepeatWrapping;
      diffuseMap.wrapT = THREE.RepeatWrapping;
      diffuseMap.repeat.set(1, 13);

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

  private createLightMesh(): void {
    if (this.type === 0) {
      return;
    }

    gltfLoader.load("/models/roads/traffic-light.glb", (gltf) => {
      const lightMesh = gltf.scene;
      lightMesh.traverse((child) => {
        // @ts-ignore
        if (child.isMesh) {
          child.castShadow = true; // Enable shadow casting for the light mesh
          // child.receiveShadow = true; // Enable shadow receiving for the light mesh
        }
      });
      lightMesh.rotation.y = -Math.PI / 2;
      lightMesh.scale.set(0.4, 0.4, 0.4); // Scale the light mesh to fit the road
      lightMesh.traverse((child) => {
        // @ts-ignore
        if (child.isMesh) {
          let material;
          if (child.name === "Icosphere") {
            material = new THREE.MeshStandardMaterial({
              color: 0x00cc00, // Default yellow color for the light
              emissive: 0x00ff00, // Add emissive color for the yellow light
              emissiveIntensity: this.light === LightState.GREEN ? 1 : 0, // Adjust emissive intensity for better visibility
            });
            child.name = "Bulb Green"; // Rename the bulb mesh
          } else if (child.name === "Icosphere001") {
            material = new THREE.MeshStandardMaterial({
              color: 0xcc0000, // Default yellow color for the light
              emissive: 0xff0000, // Add emissive color for the yellow light
              emissiveIntensity: this.light === LightState.RED ? 1 : 0, // Adjust emissive intensity for better visibility
            });
            child.name = "Bulb Red"; // Rename the bulb mesh
          } else if (child.name === "Icosphere002") {
            material = new THREE.MeshStandardMaterial({
              color: 0xcccc00, // Default yellow color for the light
              emissive: 0xffff00, // Add emissive color for the yellow light
              emissiveIntensity: this.light === LightState.YELLOW ? 1 : 0, // Adjust emissive intensity for better visibility
            });
            child.name = "Bulb Yellow"; // Rename the bulb mesh
          } else {
            // @ts-ignore
            material = new THREE.MeshStandardMaterial({
              color: 0x3a3a3a, // Default white color
            });
          }

          // @ts-ignore
          child.material = material;
        }
      });

      lightMesh.name = "traffic-light"; // Name the light mesh
      this.entity.add(lightMesh); // Add the light mesh to the lane entity
      lightMesh.position.set(this.size.width / 2, 2.05, 0.4); // Position the light mesh above the lane
    });
  }

  private bulbNameToState(name: string): LightState {
    switch (name) {
      case "Bulb Green":
        return LightState.GREEN;
      case "Bulb Red":
        return LightState.RED;
      case "Bulb Yellow":
        return LightState.YELLOW;
      default:
        console.warn(`Unknown bulb name: ${name}`);
        return LightState.RED; // Default to RED if unknown
    }
  }

  private async updateLightState(light: LightState): Promise<void> {
    const lightMesh = this.entity.getObjectByName(
      "traffic-light"
    ) as THREE.Mesh;
    if (!lightMesh) {
      this.createLightMesh();
      return;
    }

    const steps: { lights: number; duration: number }[] = [];

    if (this.light !== light) {
      switch (light) {
        case LightState.GREEN:
          steps.push({
            lights: LightState.RED | LightState.YELLOW,
            duration: 0.5,
          }); // Transition to RED and YELLOW
          break;
        case LightState.RED:
          steps.push({ lights: LightState.YELLOW, duration: 1 }); // Transition to GREEN and YELLOW
      }
    }
    steps.push({
      lights: light,
      duration: 0,
    });

    for (const step of steps) {
      const lightState = step.lights;
      const duration = step.duration;

      const container = lightMesh.children[0];
      if (!container) {
        console.warn("No container found for the light mesh.");
        return;
      }

      container.children.forEach((child) => {
        if (child.name.startsWith("Bulb")) {
          const bulbState = this.bulbNameToState(child.name);
          const intensity = bulbState & lightState ? 1 : 0; // Check if the bulb state matches the light state

          (
            (child as THREE.Mesh).material as THREE.MeshStandardMaterial
          ).emissiveIntensity = intensity; // Set emissive intensity based on the light state
        }
      });

      if (duration > 0) {
        await new Promise((resolve) => {
          setTimeout(() => {
            resolve(true);
          }, duration * 1000);
        });
      }
    }

    this.light = light;
  }

  private updateArrow(): void {
    const oldArrow = this.entity.getObjectByName("arrow");
    if (oldArrow) {
      this.entity.remove(oldArrow); // Remove the old arrow if it exists
    }

    // Render lane arrows
    let filePath = "";
    switch (this.type) {
      case TurnDirection.LEFT:
        filePath = "/assets/arrow-left.svg";
        break;
      case TurnDirection.LEFT | TurnDirection.STRAIGHT:
        filePath = "/assets/arrow-straight-left.svg";
        break;
      case TurnDirection.STRAIGHT:
        filePath = "/assets/arrow-straight.svg";
        break;
      case TurnDirection.STRAIGHT | TurnDirection.RIGHT:
        filePath = "/assets/arrow-straight-right.svg";
        break;
      case TurnDirection.RIGHT:
        filePath = "/assets/arrow-right.svg";
        break;
      case TurnDirection.LEFT | TurnDirection.RIGHT | TurnDirection.STRAIGHT:
        filePath = "/assets/arrow-straight-every.svg";
        break;
    }

    if (this.type !== 0 && filePath) {
      svgLoader.load(filePath, (v) => {
        const paths = v.paths;
        if (paths.length === 0) {
          console.warn(`No paths found in SVG file: ${filePath}`);
          return;
        }
        const path = paths[0]; // Assuming we only need the first path for the arrow
        const material = new THREE.MeshBasicMaterial({
          color: 0xffffff, // White color for the arrow
          side: THREE.DoubleSide,
        });
        const shapes = path.toShapes(true);
        const geometry = new THREE.ShapeGeometry(shapes[0]);
        geometry.computeBoundingBox();
        if (geometry.boundingBox) {
          const center = new THREE.Vector3();
          geometry.boundingBox.getCenter(center);
          geometry.translate(-center.x, -center.y, 0);
        }
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = "arrow"; // Name the arrow mesh
        mesh.scale.set(0.03, 0.03, 0.03);
        mesh.rotation.x = Math.PI / 2; // Rotate the arrow to face upwards
        mesh.position.set(this.size.width / 2, this.size.height + 0.01, 1); // Position the arrow
        this.entity.add(mesh); // Add the arrow group to the lane mesh
      });
    }
  }

  private async updateVehicles(state: VehicleState[]): Promise<void> {
    const vehiclesToRemove = this.vehicles.filter(
      (v) => !state.some((sv) => sv.id === v.id)
    );

    const vehiclesToAdd = state.filter(
      (sv) => !this.vehicles.some((v) => v.id === sv.id)
    );

    for (const vehicle of vehiclesToAdd) {
      const newVehicle = new Vehicle(vehicle);
      this.vehicles.push(newVehicle); // Add the new vehicle to the lane
      this.entity.add(newVehicle.get()); // Add the vehicle mesh to the lane
      newVehicle.entity.position.set(
        this.size.width / 2,
        0.05,
        3 * (this.vehicles.length - 1) + LANE_START_OFFSET
      ); // Position the vehicle at the end of the lane
    }

    for (const vehicle of vehiclesToRemove) {
      const index = this.vehicles.findIndex((v) => v.id === vehicle.id);
      if (index !== -1) {
        const removedVehicle = this.vehicles.splice(index, 1)[0];
        const intersection = this.parent.parent;

        removedVehicle.animate(intersection, this, () => {
          this.entity.remove(removedVehicle.get()); // Remove the vehicle mesh from the lane
        }); // Animate the vehicle before removing it
      }
    }

    this.vehicles.forEach((v, i) => {
      gsap.to(v.entity.position, {
        duration: 0.8,
        z: 3 * i + LANE_START_OFFSET, // Update the position of each vehicle in the lane
        ease: "power1.inOut",
      });
    });
  }

  private render(): THREE.Object3D {
    const asphaltMaterial = this.loadTextures();

    const width = LANE_WIDTH; // Width of a single lane
    const height = 0.1; // Height of the road
    const length = 26; // Length of the road segment

    const roadGeometry = new THREE.BoxGeometry(width, height, length);
    roadGeometry.translate(width / 2, 0, length / 2); // Center the geometry

    const laneMesh = new THREE.Mesh(roadGeometry, asphaltMaterial);

    laneMesh.receiveShadow = true; // Enable shadow receiving for the lane mesh

    if (this.type === 0) {
      // No type means it's a return lane
      laneMesh.name = "Return Lane";
    }

    const startMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ transparent: true })
    );
    startMesh.position.set(width / 2, height / 2, 0.1); // Position the start mesh at the beginning of the lane
    const endMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ transparent: true })
    );
    endMesh.position.set(width / 2, height / 2, length - 0.1); // Position the end mesh at the end of the lane

    startMesh.visible = false; // Hide the start mesh
    endMesh.visible = false; // Hide the end mesh

    startMesh.name = "Start Position"; // Name the start mesh
    endMesh.name = "End Position"; // Name the end mesh

    laneMesh.add(startMesh); // Add the start mesh to the lane mesh
    laneMesh.add(endMesh); // Add the end mesh to the lane mesh

    return laneMesh; // Return the road group with the lane mesh
  }

  public getPosition() {
    const start = new THREE.Vector3();
    const end = new THREE.Vector3();
    const startMesh = this.entity.getObjectByName("Start Position");
    const endMesh = this.entity.getObjectByName("End Position");

    if (startMesh) {
      startMesh.getWorldPosition(start);
    } else {
      console.warn("Start Position mesh not found in lane entity.");
    }

    if (endMesh) {
      endMesh.getWorldPosition(end);
    } else {
      console.warn("End Position mesh not found in lane entity.");
    }

    return { start, end };
  }

  get(): THREE.Object3D {
    return this.entity;
  }

  public async updateState(state: LaneState): Promise<void> {
    if (this.light !== state.light) {
      await this.updateLightState(state.light); // Update the light state if it has changed
    }
    if (this.type !== state.type) {
      this.type = state.type;
      this.updateArrow(); // Update the arrow if the type has changed
    }

    await this.updateVehicles(state.vehicles); // Update vehicles based on the new state
  }
}

export default class Road {
  id: string;
  lanes: Lane[] = []; // Start with a return lane
  direction: Direction;
  entity: THREE.Group;
  initialized = false;
  lights: RoadLights; // Reference to the road lights
  parent: Intersection;

  constructor(state: IntersectionJson["roads"][number], parent: Intersection) {
    this.id = state.id;
    this.direction = state.direction;
    this.parent = parent; // Set the parent intersection reference

    this.entity = new THREE.Group();
    this.entity.name = `Road-${state.direction}`;

    this.lanes.push(
      new Lane(
        {
          id: `return-lane-${crypto.randomUUID()}`,
          type: 0,
          vehicles: [],
          light: LightState.RED, // Default light state for the return lane
        },
        this
      )
    ); // Add a return lane by default

    for (const lane of state.lanes) {
      this.lanes.push(new Lane(lane, this)); // Add lanes based on the state
    }

    // Leave some space for the intersection in the center
    const intersectionSpace = 5; // Space for the intersection
    const yOffset = 0.05; // (0.05) to account for the intersection mesh height
    switch (state.direction) {
      case Direction.NORTH:
        this.entity.position.set(0, yOffset, intersectionSpace);
        break;
      case Direction.SOUTH:
        this.entity.position.set(0, yOffset, -intersectionSpace);
        this.entity.rotation.y = Math.PI;
        break;
      case Direction.EAST:
        this.entity.position.set(-intersectionSpace, yOffset, 0);
        this.entity.rotation.y = -Math.PI / 2;
        break;
      case Direction.WEST:
        this.entity.position.set(intersectionSpace, yOffset, 0);
        this.entity.rotation.y = Math.PI / 2;
        break;
      default:
        break;
    }

    this.lights = new RoadLights(this.lanes); // Initialize road lights
    this.entity.add(this.lights.entity); // Add road lights to the road entity
    this.renderRoad();
  }

  get(): THREE.Group {
    return this.entity;
  }

  public async updateState(
    state: IntersectionJson["roads"][number]
  ): Promise<boolean> {
    let roadChanged = false;

    for (const lane of state.lanes) {
      const existingLane = this.lanes.find((l) => l.id === lane.id);
      if (existingLane) {
        existingLane.updateState(lane); // Update the existing lane with new state
      } else {
        const newLane = new Lane(lane, this);
        this.lanes.push(newLane); // Add the new lane to the road
        this.entity.add(newLane.get()); // Add the new lane mesh to the road entity
        roadChanged = true; // Mark that the road has changed
      }
    }

    if (roadChanged) {
      this.renderRoad(); // Re-render the road if it has changed
    }

    return roadChanged;
  }

  private drawLaneMarkings(): void {
    const returnLaneOffset = -(this.lanes.length * LANE_WIDTH) / 2 + LANE_WIDTH; // Offset for the return lane markings
    if (this.entity.getObjectByName("marking-return")) {
      const returnLaneMarking = this.entity.getObjectByName(
        "marking-return"
      ) as THREE.Mesh;
      returnLaneMarking.position.x = returnLaneOffset; // Update position of the return lane marking
    } else {
      const returnLaneMarking = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.01, 26),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      returnLaneMarking.position.set(returnLaneOffset, 0.05, 13);
      returnLaneMarking.castShadow = false; // Disable shadow casting for the lane marking
      returnLaneMarking.receiveShadow = true; // Enable shadow receiving for the lane marking
      returnLaneMarking.name = "marking-return"; // Name the return lane marking
      this.entity.add(returnLaneMarking);
    }

    for (let i = 2; i < this.lanes.length; i++) {
      const laneOffset = -(this.lanes.length * LANE_WIDTH) / 2 + i * LANE_WIDTH; // Offset for the lane markings

      const dashLength = 0.4;
      const gapLength = 0.4;
      const totalLength = 26; // Total length of dashed line
      const dashCount = Math.ceil(totalLength / (dashLength + gapLength));

      if (this.entity.getObjectByName(`marking-lane-${i}`)) {
        const laneMarking = this.entity.getObjectByName(
          `marking-lane-${i}`
        ) as THREE.InstancedMesh;
        laneMarking.position.x = laneOffset; // Update position of the lane marking
      } else {
        // Base geometry: a thin rectangular box
        const boxGeometry = new THREE.BoxGeometry(0.15, 0.05, dashLength);
        const material = new THREE.MeshBasicMaterial({ color: 0xffffff });

        // InstancedMesh
        const instancedMesh = new THREE.InstancedMesh(
          boxGeometry,
          material,
          dashCount
        );
        instancedMesh.position.set(laneOffset, 0.05, dashLength / 2); // Position the dashes along the lane
        instancedMesh.name = `marking-lane-${i}`; // Name the lane marking
        this.entity.add(instancedMesh);

        // Fill each dash
        const tempMatrix = new THREE.Matrix4();
        for (let i = 0; i < dashCount; i++) {
          const offset = i * (dashLength + gapLength);
          tempMatrix.makeTranslation(0, 0, offset); // dashes along X axis
          instancedMesh.setMatrixAt(i, tempMatrix);
        }
      }
    }
  }

  public hoverAddButton(): void {}

  private drawAddButton(): void {
    const existingButton = this.entity.getObjectByName("NewLaneButton");

    if (this.lanes.length >= 4) {
      if (existingButton) {
        this.entity.remove(existingButton); // Remove the existing button if it exists
      }
      return;
    }

    const x = (this.lanes.length * LANE_WIDTH) / 2 + 0.8; // Position the button based on the number of lanes

    if (existingButton) {
      existingButton.position.x = x; // Update position of the existing button
      return; // Exit if the button already exists
    }

    const buttonTexture = textureLoader.load("/assets/x-button.png");

    const buttonGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 32);
    const materials = [
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        opacity: 1,
        transparent: true,
      }),
      new THREE.MeshBasicMaterial({ map: buttonTexture, color: 0xa0a0a0 }),

      new THREE.MeshBasicMaterial({
        color: 0x000000,
        opacity: 1,
        transparent: true,
      }),
    ];

    const buttonMesh = new THREE.Mesh(buttonGeometry, materials);
    buttonMesh.rotateY(Math.PI / 4);

    buttonMesh.position.set(x, 0.01, 1);
    buttonMesh.castShadow = true; // Enable shadow casting for the button mesh
    buttonMesh.name = "NewLaneButton"; // Name the button mesh

    buttonMesh.userData = {
      action: () => {
        API.newLane(this.direction);
      },
    };

    this.entity.add(buttonMesh);
  }

  private renderRoad(): void {
    const width = LANE_WIDTH; // Width of a single lane
    const totalWidth = width * this.lanes.length; // Total width of the road based on the number of lanes
    let offset = -totalWidth / 2; // Offset to center the road

    this.lights.render();

    for (const lane of this.lanes) {
      const laneMesh = lane.get();
      laneMesh.position.x = offset; // Center the lane on the road

      if (!this.entity.getObjectById(laneMesh.id)) {
        this.entity.add(laneMesh);
      }
      offset += width; // Move the offset for the next lane
    }

    this.drawLaneMarkings(); // Draw lane markings on the road
    this.drawAddButton(); // Draw the add button if there are less than 3 lanes

    this.initialized = true; // Mark the road as initialized
  }
}
