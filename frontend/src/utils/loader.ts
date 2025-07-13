import { TextureLoader } from "three";
import { GLTFLoader } from "three/examples/jsm/Addons.js";
import { SVGLoader } from "three/examples/jsm/Addons.js";

export const gltfLoader = new GLTFLoader();
export const textureLoader = new TextureLoader();
export const svgLoader = new SVGLoader();
