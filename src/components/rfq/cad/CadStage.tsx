import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Grid, OrbitControls } from "@react-three/drei";
import { loadOcct } from "@/lib/occt";
import { useTranslation } from "react-i18next";
import * as THREE from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { getCSSVar } from "@/utils/cssVar";
import { useTheme } from "@/hooks/use-theme";
import { ShellLoading, ShellMetaRow } from "@/components/shell";
import type { CadPreviewKind, Dimensions } from "../rfq-model";
import { measureMesh, type MeshMetrics } from "./meshMetrics";

/* ══════════════════════════════════════════════════════════════════════════
   THE CAD STAGE — "SİZİN PARÇANIZ"

   The landing's RFQ band says the next measurement point is the reader's
   part; this is where that part is read. It is drawn in the landing's own
   drawing language — orthographic views, ink edges, an A-A section the reader
   moves, hatched at 45° — and measured: bounding box, surface area and, for a
   closed surface, volume (`meshMetrics.ts`). Every accepted format is read
   here: STEP and IGES by OCCT (WebAssembly), STL, OBJ and 3MF by three's
   loaders. Nothing leaves the browser for the preview; the quote upload is a
   separate step.

   THE ONLY module on the public route that imports `three` (with one opt-in
   exception: the landing's flagged section stage,
   `technical-landing/webgl/section-stage/`, reached only by a dynamic
   `import()` behind `data-stage="three"` — see its `host.ts`). `/teklif-al`
   reaches it through `CadStageHost`'s `React.lazy`, so the renderer is
   fetched the first time a reader asks to see a model, never on page load.
   NOTHING outside this folder may import `three` at value position.

   OCCT and the 3MF loader are a second boundary inside the first: an STL
   never fetches either (e2e/qa-p09a-rfq-form.spec.ts holds that for OCCT).

   `useLoader` used to throw on a corrupt model with no boundary before
   `ShellRouteBoundary`, so one unreadable STL replaced the whole quote form.
   Reading is now an awaited function whose failure is reported beside the
   control, and `StageErrorBoundary` still guards the render.
   ══════════════════════════════════════════════════════════════════════════ */

export type CadStageProps = {
  file: File;
  kind: CadPreviewKind;
  /** Bounding-box reading, published to the page for the review summary. */
  onDimensions: (dimensions: Dimensions | null) => void;
  onParseError: (message: string | null) => void;
  onClose: () => void;
};

type Part = {
  /** Display space: centred, the file's +Z turned to three's +Y. */
  geometry: THREE.BufferGeometry;
  edges: THREE.EdgesGeometry | null;
  /** File-space centre and size, so a section reads in the file's own coordinates. */
  centre: THREE.Vector3;
  size: THREE.Vector3;
  metrics: MeshMetrics;
};

type Mode = "drawing" | "steel";
type View = "iso" | "front" | "top" | "side";
type Axis = 0 | 1 | 2;
type Section = { axis: Axis; depth: number };
type Palette = { ink: THREE.Color; field: THREE.Color; surface: THREE.Color; steel: THREE.Color; rule: THREE.Color; ruleSoft: THREE.Color };

/** CAD files are Z-up; the stage is Y-up. One rotation, used for every format. */
const FILE_TO_STAGE = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
const toStage = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(FILE_TO_STAGE);

/** Above this the edge pass costs more than it shows; the shaded surface stays. */
const EDGE_TRIANGLE_LIMIT = 600_000;
/** Faces meeting at more than this are a drawn edge; tangent blends are not. */
const EDGE_ANGLE = 30;

/** Drawing views, in file axes: front looks along +Y, the side view from +X. */
const PROJECTIONS: Record<View, { eye: [number, number, number]; up: [number, number, number] }> = {
  iso: { eye: [1, -1, 1], up: [0, 0, 1] },
  front: { eye: [0, -1, 0], up: [0, 0, 1] },
  top: { eye: [0, -0.001, 1], up: [0, 1, 0] },
  side: { eye: [1, 0, 0], up: [0, 0, 1] },
};
/** The side of each file axis the views look from, so a section always faces the reader. */
const AXIS_SIDE: Record<Axis, 1 | -1> = { 0: 1, 1: -1, 2: 1 };
const AXIS_NAME = ["X", "Y", "Z"] as const;

/* ── Reading ──────────────────────────────────────────────────────────────*/
function triangleSoup(object: THREE.Object3D): THREE.BufferGeometry {
  object.updateMatrixWorld(true);
  const chunks: ArrayLike<number>[] = [];
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const flat = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    flat.applyMatrix4(mesh.matrixWorld);
    chunks.push(flat.getAttribute("position").array);
    flat.dispose();
  });
  const positions = new Float32Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    positions.set(chunk, offset);
    offset += chunk.length;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

async function tessellate(buffer: ArrayBuffer, kind: "step" | "iges"): Promise<THREE.BufferGeometry> {
  const occt = await loadOcct();
  const bytes = new Uint8Array(buffer);
  const result = kind === "step" ? occt.ReadStepFile(bytes, null) : occt.ReadIgesFile(bytes, null);

  const vertices: number[] = [];
  const indices: number[] = [];
  for (const mesh of result.meshes) {
    const offset = vertices.length / 3;
    for (const value of mesh.attributes.position.array) vertices.push(value);
    if (mesh.index) for (const value of mesh.index.array) indices.push(value + offset);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  if (indices.length > 0) geometry.setIndex(indices);
  return geometry;
}

async function readPart(file: File, kind: CadPreviewKind): Promise<Part> {
  const buffer = await file.arrayBuffer();
  let geometry: THREE.BufferGeometry;
  if (kind === "stl") geometry = new STLLoader().parse(buffer);
  else if (kind === "obj") geometry = triangleSoup(new OBJLoader().parse(new TextDecoder().decode(buffer)));
  else if (kind === "3mf") {
    const { ThreeMFLoader } = await import("three/examples/jsm/loaders/3MFLoader.js");
    geometry = triangleSoup(new ThreeMFLoader().parse(buffer));
  } else geometry = await tessellate(buffer, kind);

  const position = geometry.getAttribute("position");
  if (!position || position.count < 3) {
    geometry.dispose();
    throw new Error("Dosyada çizilebilir yüzey bulunamadı.");
  }
  const metrics = measureMesh(position.array, geometry.index ? geometry.index.array : null);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox as THREE.Box3;
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  geometry.translate(-centre.x, -centre.y, -centre.z);
  geometry.applyMatrix4(FILE_TO_STAGE);
  geometry.deleteAttribute("normal");
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const edges = metrics.triangles <= EDGE_TRIANGLE_LIMIT ? new THREE.EdgesGeometry(geometry, EDGE_ANGLE) : null;
  return { geometry, edges, centre, size, metrics };
}

/* ── Tokens ───────────────────────────────────────────────────────────────
   The drawing takes the plate's own surface tokens, so it is ink on paper on
   a paper surface and light lines on graphite on a dark one. Each value is
   resolved by the browser (a token may be a `color-mix()`), then read back as
   sRGB through a 1×1 canvas. */
function readPalette(host: HTMLElement): Palette {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const probe = document.createElement("span");
  host.appendChild(probe);
  const read = (token: string) => {
    probe.style.color = `var(${token})`;
    const css = getComputedStyle(probe).color;
    if (!context) return new THREE.Color(css);
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = css;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  };
  const ink = read("--sf-ink");
  const field = read("--sf-field");
  const palette = {
    ink,
    field,
    surface: field.clone().lerp(ink, 0.1),
    steel: new THREE.Color(getCSSVar("--material-chrome", "#b8bcc2")),
    rule: read("--sf-rule"),
    ruleSoft: read("--sf-rule-soft"),
  };
  probe.remove();
  return palette;
}

/* ── Formatting ───────────────────────────────────────────────────────────*/
const NUMBER = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
/** Thousands are grouped with a narrow space, never a dot or a comma: mm values
 *  already carry a decimal point, and a "2.000" would read as two. */
const grouped = (value: number) => NUMBER.format(value).replace(/,/g, " ");
const mm = (value: number) => value.toFixed(2);

/* ── Scene ────────────────────────────────────────────────────────────────*/
function Rig({ view, longest, radius }: { view: View; longest: number; radius: number }) {
  const camera = useThree((state) => state.camera) as THREE.OrthographicCamera;
  const controls = useThree((state) => state.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const { eye, up } = PROJECTIONS[view];
    camera.position.copy(toStage(...eye).normalize().multiplyScalar(longest * 4));
    camera.up.copy(toStage(...up));
    camera.near = longest / 100;
    camera.far = longest * 10;
    camera.lookAt(0, 0, 0);
    if (controls) {
      controls.target.set(0, 0, 0);
      controls.update();
    }
    invalidate();
  }, [view, longest, camera, controls, invalidate]);

  /* Framed on the bounding sphere, so the part fits from every view, the
     isometric diagonal included, with a margin for the sheet. */
  useEffect(() => {
    camera.zoom = Math.min(width, height) / (radius * 2.4);
    camera.updateProjectionMatrix();
    invalidate();
  }, [view, width, height, radius, camera, invalidate]);

  return null;
}

const HATCH_VERTEX = /* glsl */ `
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/* Section hatching as a draughtsman draws it: 45° lines at a fixed pitch on
   the sheet, whatever the part's size or zoom — so the pitch is in device
   pixels, read from the fragment's own window position. */
const HATCH_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uField;
uniform float uPitch;
uniform float uWeight;
void main() {
  float d = abs(mod(gl_FragCoord.x + gl_FragCoord.y, uPitch) - 0.5 * uPitch);
  float line = 1.0 - smoothstep(0.5 * uWeight - 0.5, 0.5 * uWeight + 0.5, d);
  gl_FragColor = vec4(mix(uField, uInk, line), 1.0);
  #include <colorspace_fragment>
}`;

const stencilCounter = (side: THREE.Side, operation: THREE.StencilOp, plane: THREE.Plane) =>
  new THREE.MeshBasicMaterial({
    side,
    clippingPlanes: [plane],
    depthWrite: false,
    depthTest: false,
    colorWrite: false,
    stencilWrite: true,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilFail: operation,
    stencilZFail: operation,
    stencilZPass: operation,
  });

/* The A-A cap. Back faces behind the plane add one to the stencil, front faces
   take one away, so the count is non-zero exactly where the plane passes
   through material; the hatched cap is drawn only there and resets the count.
   This is three's own clipping-stencil technique (webgl_clipping_stencil). */
function SectionCap({
  part,
  plane,
  axis,
  offset,
  palette,
}: {
  part: Part;
  plane: THREE.Plane;
  axis: Axis;
  /** Where the plane cuts the file axis, measured from the part's centre. */
  offset: number;
  palette: Palette;
}) {
  const dpr = useThree((state) => state.viewport.dpr);
  const capRef = useRef<THREE.Mesh>(null);
  const counters = useMemo(
    () => ({
      back: stencilCounter(THREE.BackSide, THREE.IncrementWrapStencilOp, plane),
      front: stencilCounter(THREE.FrontSide, THREE.DecrementWrapStencilOp, plane),
    }),
    [plane],
  );
  const hatch = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: HATCH_VERTEX,
        fragmentShader: HATCH_FRAGMENT,
        uniforms: {
          uInk: { value: palette.ink },
          uField: { value: palette.field },
          uPitch: { value: 7 * dpr },
          uWeight: { value: 1.1 * dpr },
        },
        side: THREE.DoubleSide,
        stencilWrite: true,
        stencilRef: 0,
        stencilFunc: THREE.NotEqualStencilFunc,
        stencilFail: THREE.ReplaceStencilOp,
        stencilZFail: THREE.ReplaceStencilOp,
        stencilZPass: THREE.ReplaceStencilOp,
      }),
    [palette, dpr],
  );
  useEffect(() => () => {
    counters.back.dispose();
    counters.front.dispose();
  }, [counters]);
  useEffect(() => () => hatch.dispose(), [hatch]);

  const longest = Math.max(part.size.x, part.size.y, part.size.z);
  useEffect(() => {
    const cap = capRef.current;
    if (!cap) return;
    const unit = new THREE.Vector3().setComponent(axis, 1);
    const through = unit.clone().multiplyScalar(offset).applyMatrix4(FILE_TO_STAGE);
    const towardReader = unit.multiplyScalar(AXIS_SIDE[axis]).applyMatrix4(FILE_TO_STAGE);
    cap.position.copy(through);
    cap.lookAt(through.clone().add(towardReader));
  }, [axis, offset]);

  return (
    <>
      <mesh geometry={part.geometry} material={counters.back} renderOrder={1} />
      <mesh geometry={part.geometry} material={counters.front} renderOrder={1} />
      <mesh ref={capRef} material={hatch} renderOrder={2}>
        <planeGeometry args={[longest * 3, longest * 3]} />
      </mesh>
    </>
  );
}

function PartModel({ part, mode, palette, planes }: { part: Part; mode: Mode; palette: Palette; planes: THREE.Plane[] }) {
  return (
    <>
      <mesh geometry={part.geometry} renderOrder={3}>
        {mode === "drawing" ? (
          <meshStandardMaterial
            key="drawing"
            color={palette.surface}
            roughness={1}
            metalness={0}
            side={THREE.DoubleSide}
            clippingPlanes={planes}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        ) : (
          <meshStandardMaterial
            key="steel"
            color={palette.steel}
            roughness={0.35}
            metalness={0.6}
            side={THREE.DoubleSide}
            clippingPlanes={planes}
          />
        )}
      </mesh>
      {mode === "drawing" && part.edges && (
        <lineSegments geometry={part.edges} renderOrder={4}>
          <lineBasicMaterial color={palette.ink} clippingPlanes={planes} />
        </lineSegments>
      )}
    </>
  );
}

/** 1, 2 or 5 × 10ⁿ: a grid step a draughtsman would choose. */
function gridStep(span: number) {
  const raw = span / 20;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit < 2 ? 1 : unit < 5 ? 2 : 5) * power;
}

/* ── The local boundary ───────────────────────────────────────────────────*/
class StageErrorBoundary extends Component<
  { onError: (message: string) => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    /* The exception itself goes to the console, never to the page. */
    console.error("[rfq] CAD stage failed", error, info.componentStack);
    this.props.onError("Model çizilirken dosya okunamadı. Dosya bozuk veya eksik olabilir.");
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function CadStage({ file, kind, onDimensions, onParseError, onClose }: CadStageProps) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const figureRef = useRef<HTMLElement>(null);
  const [part, setPart] = useState<Part | null>(null);
  const [reading, setReading] = useState(true);
  const [palette, setPalette] = useState<Palette | null>(null);
  const [mode, setMode] = useState<Mode>("drawing");
  const [view, setView] = useState<View>("iso");
  const [showGrid, setShowGrid] = useState(true);
  const [section, setSection] = useState<Section | null>(null);
  const plane = useMemo(() => new THREE.Plane(), []);
  const [invalidateStage, setInvalidateStage] = useState<(() => void) | null>(null);

  /* Reported UP rather than drawn here: `RfqUploadStep` owns the one
     `ShellNotice tone="error"` for this step, so a parse failure is announced
     exactly once instead of by two `role="alert"` nodes carrying the same
     sentence. */
  const report = onParseError;

  useEffect(() => {
    let cancelled = false;
    let read: Part | null = null;
    setReading(true);
    setPart(null);
    readPart(file, kind)
      .then((next) => {
        if (cancelled) {
          next.geometry.dispose();
          next.edges?.dispose();
          return;
        }
        read = next;
        setPart(next);
        onDimensions({ x: +next.size.x.toFixed(2), y: +next.size.y.toFixed(2), z: +next.size.z.toFixed(2) });
        report(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("[rfq] CAD read failed", error);
        report(
          kind === "step" || kind === "iges"
            ? `${kind.toUpperCase()} dosyası çözümlenemedi. Dosya bozuk olabilir; yine de teklif talebine ekleyebilirsiniz — ` +
                "mühendislerimiz dosyayı kendi CAD yazılımlarında açar."
            : "Model çizilirken dosya okunamadı. Dosya bozuk veya eksik olabilir.",
        );
      })
      .finally(() => {
        if (!cancelled) setReading(false);
      });
    return () => {
      cancelled = true;
      read?.geometry.dispose();
      read?.edges?.dispose();
    };
  }, [file, kind, onDimensions, report]);

  /* Runtime tokens, re-read on theme change. */
  useEffect(() => {
    if (figureRef.current) setPalette(readPalette(figureRef.current));
  }, [theme]);

  /* The section plane is one object the materials hold on to; moving the
     section changes its numbers, never the materials. */
  const sectionAt = useMemo(() => {
    if (!part || !section) return null;
    const side = AXIS_SIDE[section.axis];
    const half = part.size.getComponent(section.axis) / 2;
    const offset = side * (half - section.depth * 2 * half);
    const keep = new THREE.Vector3().setComponent(section.axis, -side);
    plane.normal.copy(toStage(keep.x, keep.y, keep.z));
    plane.constant = side * offset;
    return { offset, fileCoordinate: part.centre.getComponent(section.axis) + offset };
  }, [part, section, plane]);
  useEffect(() => invalidateStage?.(), [sectionAt, invalidateStage]);

  const planes = useMemo(() => (section ? [plane] : []), [section, plane]);
  const longest = part ? Math.max(part.size.x, part.size.y, part.size.z) || 1 : 1;
  const step = gridStep(longest);
  const readsUnits = kind === "stl" || kind === "obj";

  const readout = part
    ? [
        { label: t("ÇİZİM NO"), value: t("SİZİN PARÇANIZ") },
        { label: t("SINIRLAYICI KUTU"), value: `${mm(part.size.x)} × ${mm(part.size.y)} × ${mm(part.size.z)} mm` },
        { label: t("HACİM"), value: part.metrics.volume != null ? `${grouped(part.metrics.volume)} mm³` : t("AÇIK YÜZEY — ÖLÇÜLMEDİ") },
        { label: t("YÜZEY ALANI"), value: `${grouped(part.metrics.area)} mm²` },
        { label: t("ÜÇGEN"), value: grouped(part.metrics.triangles) },
        ...(section && sectionAt
          ? [{ label: t("KESİT A-A"), value: `${AXIS_NAME[section.axis]} ${mm(sectionAt.fileCoordinate)} mm` }]
          : []),
      ]
    : [];

  const segment = (pressed: boolean, label: string, onClick: () => void) => (
    <li key={label}>
      <button type="button" className="shell-segment" aria-pressed={pressed} onClick={onClick}>
        <span className="shell-segment-code">{label}</span>
      </button>
    </li>
  );

  return (
    <div className="shell-stack" data-gap="sm">
      <div className="shell-stack" data-gap="sm">
        <ul className="shell-segments" aria-label={t("Çizim kipi")}>
          {segment(mode === "drawing", t("ÇİZİM"), () => setMode("drawing"))}
          {segment(mode === "steel", t("ÇELİK"), () => setMode("steel"))}
          {segment(showGrid, t("IZGARA"), () => setShowGrid((value) => !value))}
          <li>
            <button type="button" className="shell-segment" onClick={onClose}>
              <span className="shell-segment-code">{t("ÖNİZLEMEYİ KAPAT")}</span>
            </button>
          </li>
        </ul>
        <ul className="shell-segments" aria-label={t("Görünüş")}>
          {segment(view === "iso", t("İZO"), () => setView("iso"))}
          {segment(view === "front", t("ÖN"), () => setView("front"))}
          {segment(view === "top", t("ÜST"), () => setView("top"))}
          {segment(view === "side", t("YAN"), () => setView("side"))}
        </ul>
        <ul className="shell-segments" aria-label={t("Kesit")}>
          {segment(section !== null, t("KESİT A-A"), () =>
            setSection((current) => (current ? null : { axis: 2, depth: 0.5 })),
          )}
          {section &&
            ([0, 1, 2] as const).map((axis) =>
              segment(section.axis === axis, AXIS_NAME[axis], () => setSection({ axis, depth: section.depth })),
            )}
        </ul>
        {section && sectionAt && (
          <label className="shell-field-hint" style={{ display: "grid", gap: "var(--tl-s2)" }}>
            {t("Kesit derinliği")}
            <input
              type="range"
              min={1}
              max={99}
              step={1}
              value={Math.round(section.depth * 100)}
              aria-valuetext={`${AXIS_NAME[section.axis]} ${mm(sectionAt.fileCoordinate)} mm`}
              onChange={(event) => setSection({ axis: section.axis, depth: Number(event.target.value) / 100 })}
              style={{ accentColor: "var(--sf-accent)" }}
            />
          </label>
        )}
      </div>

      <figure className="shell-plate" ref={figureRef}>
        <div className="shell-plate-frame">
          {reading ? (
            <ShellLoading
              label={kind === "step" ? t("STEP ÇÖZÜMLENİYOR") : kind === "iges" ? t("IGES ÇÖZÜMLENİYOR") : t("MODEL OKUNUYOR")}
              detail={
                kind === "step" || kind === "iges"
                  ? t("Dosya tarayıcıda tesselasyona çevriliyor.")
                  : t("Dosya tarayıcıda okunuyor.")
              }
              fullHeight={false}
            />
          ) : (
            part &&
            palette && (
              <Canvas
                orthographic
                /* `demand` rather than `always`: the scene is static between
                   interactions, and a permanent rAF loop on a form page costs
                   battery for nothing. */
                frameloop="demand"
                camera={{ position: [1, 1, 1], zoom: 1, near: 0.1, far: 1000 }}
                gl={{ antialias: true, alpha: true, stencil: true }}
                onCreated={({ gl, invalidate }) => {
                  gl.localClippingEnabled = true;
                  setInvalidateStage(() => invalidate);
                }}
                style={{ background: "transparent" }}
              >
                <Suspense fallback={null}>
                  <StageErrorBoundary onError={report}>
                    <ambientLight intensity={0.6} />
                    <directionalLight position={[5, 8, 5]} intensity={1} />
                    <directionalLight position={[-3, 2, -3]} intensity={0.3} />
                    {section && sectionAt && (
                      <SectionCap part={part} plane={plane} axis={section.axis} offset={sectionAt.offset} palette={palette} />
                    )}
                    <PartModel part={part} mode={mode} palette={palette} planes={planes} />
                    {showGrid && (
                      <Grid
                        args={[longest * 6, longest * 6]}
                        cellSize={step}
                        cellThickness={0.5}
                        cellColor={palette.ruleSoft}
                        sectionSize={step * 5}
                        sectionThickness={1}
                        sectionColor={palette.rule}
                        fadeDistance={longest * 5}
                        fadeStrength={1}
                        followCamera={false}
                        position={[0, -part.size.z / 2 - longest * 0.002, 0]}
                      />
                    )}
                    <OrbitControls
                      makeDefault
                      /* Damping needs a frame every tick to settle, which
                         contradicts `frameloop="demand"` and is inertia the
                         reader did not ask for under `prefers-reduced-motion`.
                         Rotation itself stays available at every setting: it is
                         direct manipulation, not an animation. */
                      enableDamping={false}
                    />
                    <Rig view={view} longest={longest} radius={part.size.length() / 2 || 1} />
                  </StageErrorBoundary>
                </Suspense>
              </Canvas>
            )
          )}
        </div>
        <figcaption>
          <span className="shell-plate-no">{t("PLAKA 3B")}</span>
          <span className="shell-plate-caption">
            {part
              ? `X ${mm(part.size.x)} · Y ${mm(part.size.y)} · Z ${mm(part.size.z)} mm (sınırlayıcı kutu)`
              : `${file.name} — sürükleyerek döndürün`}
          </span>
        </figcaption>
      </figure>

      {part && (
        <div aria-live="polite" className="shell-stack" data-gap="sm">
          <ShellMetaRow items={readout} />
          {readsUnits && <p className="shell-field-hint">{t("Bu biçim birim taşımaz; değerler mm kabul edilir.")}</p>}
        </div>
      )}
    </div>
  );
}
