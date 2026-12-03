import {
  ACESFilmicToneMapping,
  OrthographicCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createExamplePart } from "./examplePart";

/* ══════════════════════════════════════════════════════════════════════════
   THE SECTION STAGE — the landing’s one WebGL moment (opt-in)

   Loaded only by `host.ts`, behind every gate it lists, as its own async
   chunk on top of `vendor-three`. What WebGL adds over the shipped CSS/SVG
   stage is exactly two things: the example part lit as steel, and a ±2°
   in-scene sway toward the pointer. The section itself stays what it is in
   the CSS stage — static clip windows and the 2D sweep — so there is no GL
   clipping, no stencil and no per-frame work: the stage renders once after
   `compileAsync`, then only when the sway or the size changes, at most once
   per animation frame.

   A context that the browser would emulate in software is refused
   (`failIfMajorPerformanceCaveat`): a CI runner or a blocklisted GPU gets
   `null`, deterministically, and the CSS stage stays.
   ══════════════════════════════════════════════════════════════════════════ */

const SWAY_RAD = (2 * Math.PI) / 180;
/** A three-quarter view that shows the bore face and the 68 mm depth. */
const BASE_TILT_X = -0.38;
const BASE_TURN_Y = 0.62;
/** Vertical extent framed by the orthographic camera, in part millimetres. */
const FRAME_MM = 150;

export interface SectionStage {
  /** Pointer position over the hero, each axis −1…1. */
  sway: (x: number, y: number) => void;
  resize: () => void;
  dispose: () => void;
}

export interface StageColors {
  steel: string;
  edge: string;
}

export async function createSectionStage(frame: HTMLElement, colors: StageColors): Promise<SectionStage | null> {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: true,
    });
  } catch {
    return null;
  }
  if (!renderer.capabilities.isWebGL2) {
    renderer.dispose();
    renderer.forceContextLoss();
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  scene.environment = environment;

  const part = createExamplePart(colors.steel, colors.edge);
  part.group.rotation.set(BASE_TILT_X, BASE_TURN_Y, 0);
  scene.add(part.group);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 1000);
  camera.position.set(0, 0, 400);
  camera.lookAt(0, 0, 0);

  const canvas = renderer.domElement;
  canvas.className = "tl-stage-canvas";
  canvas.setAttribute("aria-hidden", "true");

  let frameRequest = 0;
  const render = () => {
    frameRequest = 0;
    renderer.render(scene, camera);
  };
  const requestRender = () => {
    if (!frameRequest) frameRequest = window.requestAnimationFrame(render);
  };

  const resize = () => {
    const width = Math.max(1, frame.clientWidth);
    const height = Math.max(1, frame.clientHeight);
    const aspect = width / height;
    camera.top = FRAME_MM / 2;
    camera.bottom = -FRAME_MM / 2;
    camera.left = (-FRAME_MM * aspect) / 2;
    camera.right = (FRAME_MM * aspect) / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  };

  resize();
  await renderer.compileAsync(scene, camera);
  /* Directly above the photograph, which stays as the poster underneath;
     the chips, the dimension lines and the link stay above the canvas. */
  const poster = frame.querySelector("img");
  if (poster) poster.after(canvas);
  else frame.prepend(canvas);
  render();

  return {
    sway: (x, y) => {
      part.group.rotation.y = BASE_TURN_Y + x * SWAY_RAD;
      part.group.rotation.x = BASE_TILT_X + y * SWAY_RAD;
      requestRender();
    },
    resize,
    dispose: () => {
      if (frameRequest) window.cancelAnimationFrame(frameRequest);
      canvas.remove();
      scene.remove(part.group);
      part.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
