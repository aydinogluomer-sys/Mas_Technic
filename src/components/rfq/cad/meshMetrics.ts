/* Surface area and enclosed volume of a triangle mesh, read from its positions.
   Volume is the divergence-theorem sum of signed tetrahedra against the origin:
   exact for a closed surface whatever its tessellation, and it needs no shared
   vertices (STL and OCCT output are triangle soups). The sum depends on the
   origin by exactly `origin · Σn / 6`, where Σn is the vector sum of the
   triangle normals, and Σn vanishes only for a closed surface. So Σn is the
   closedness test: an open surface encloses nothing, and its volume is
   reported as `null` rather than as a number that would move with the origin. */

export type MeshMetrics = {
  triangles: number;
  /** mm² */
  area: number;
  /** mm³, or `null` when the surface is not closed. */
  volume: number | null;
};

/** Σn may be this share of Σ|n| and still count as closed (float rounding). */
const CLOSED_TOLERANCE = 1e-4;

export function measureMesh(positions: ArrayLike<number>, index: ArrayLike<number> | null): MeshMetrics {
  const triangles = (index ? index.length : positions.length / 3) / 3;
  let doubleArea = 0;
  let signed = 0;
  let sumX = 0, sumY = 0, sumZ = 0;

  for (let t = 0; t < triangles; t += 1) {
    const a = 3 * (index ? index[3 * t] : 3 * t);
    const b = 3 * (index ? index[3 * t + 1] : 3 * t + 1);
    const c = 3 * (index ? index[3 * t + 2] : 3 * t + 2);
    const ax = positions[a], ay = positions[a + 1], az = positions[a + 2];
    const bx = positions[b], by = positions[b + 1], bz = positions[b + 2];
    const cx = positions[c], cy = positions[c + 1], cz = positions[c + 2];

    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    doubleArea += Math.hypot(nx, ny, nz);
    sumX += nx; sumY += ny; sumZ += nz;
    signed += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }

  const closed = doubleArea > 0 && Math.hypot(sumX, sumY, sumZ) <= doubleArea * CLOSED_TOLERANCE;
  const volume = closed && signed !== 0 ? Math.abs(signed) / 6 : null;
  return { triangles, area: doubleArea / 2, volume };
}
