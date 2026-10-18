import {
  Color,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  Path,
  Shape,
} from "three";

/* ══════════════════════════════════════════════════════════════════════════
   THE EXAMPLE PART — the passport's ÖRNEK PARÇA, built from its own numbers

   120 × 72 front face, 68 deep, a Ø28 through-bore and four Ø6 holes: the
   dimensions the passport already prints (ÖLÇÜLER, Ø 28.000) and the front
   view `PartDrawing` draws. Nothing here is a capability claim; it is the
   same labelled example part, lit as steel instead of drawn as lines.

   Units are millimetres; the stage frames the part, so scale is free.
   ══════════════════════════════════════════════════════════════════════════ */

const WIDTH = 120;
const HEIGHT = 72;
const DEPTH = 68;
const BORE_RADIUS = 14;
const HOLE_RADIUS = 3;
const HOLE_INSET_X = 12;
const HOLE_INSET_Y = 10;

export interface ExamplePart {
  group: Group;
  dispose: () => void;
}

export function createExamplePart(steel: string, edge: string): ExamplePart {
  const shape = new Shape();
  shape.moveTo(-WIDTH / 2, -HEIGHT / 2);
  shape.lineTo(WIDTH / 2, -HEIGHT / 2);
  shape.lineTo(WIDTH / 2, HEIGHT / 2);
  shape.lineTo(-WIDTH / 2, HEIGHT / 2);
  shape.closePath();

  const bore = new Path();
  bore.absarc(0, 0, BORE_RADIUS, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    const hole = new Path();
    hole.absarc(
      sx * (WIDTH / 2 - HOLE_INSET_X),
      sy * (HEIGHT / 2 - HOLE_INSET_Y),
      HOLE_RADIUS,
      0,
      Math.PI * 2,
      true,
    );
    shape.holes.push(hole);
  }

  const geometry = new ExtrudeGeometry(shape, {
    depth: DEPTH,
    curveSegments: 48,
    bevelEnabled: true,
    bevelThickness: 0.8,
    bevelSize: 0.8,
    bevelSegments: 2,
  });
  geometry.center();

  const body = new MeshStandardMaterial({ color: new Color(steel), metalness: 1, roughness: 0.42 });
  const lines = new LineBasicMaterial({ color: new Color(edge), transparent: true, opacity: 0.7 });
  const edges = new EdgesGeometry(geometry, 28);

  const group = new Group();
  group.add(new Mesh(geometry, body), new LineSegments(edges, lines));

  return {
    group,
    dispose: () => {
      geometry.dispose();
      edges.dispose();
      body.dispose();
      lines.dispose();
    },
  };
}
