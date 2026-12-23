export const NEAR = .16;
export const room = { half: 3.4, far: 8, height: 3, minZ: .35, maxZ: 5.25 };
export const npc = { x: .45, z: 5.9 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function project([x, y, z], camera, width = 960, height = 540) {
  const depth = z - camera.z;
  if (depth < NEAR - 1e-9) return null;
  const f = width * .71 / depth;
  return [width / 2 + (x - camera.x) * f, height * .49 + (1.53 - y) * f];
}

export function clipNear(points, z) {
  const plane = z + NEAR;
  return points.flatMap((b, i) => {
    const a = points[(i + points.length - 1) % points.length];
    const inside = b[2] >= plane;
    const result = [];
    if ((a[2] >= plane) !== inside) {
      const t = (plane - a[2]) / (b[2] - a[2]);
      result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, plane]);
    }
    if (inside) result.push(b);
    return result;
  });
}

export function advance(camera, x, z, seconds) {
  const length = Math.max(1, Math.hypot(x, z));
  const step = clamp(seconds, 0, .05) * 2.6 / length;
  return { x: clamp(camera.x + x * step, -2.6, 2.6),
    z: clamp(camera.z + z * step, room.minZ, room.maxZ) };
}

export function viewFrame(sector) {
  const octant = ((sector % 8) + 8) % 8;
  return { variant: octant <= 4 ? octant : 8 - octant, mirror: octant > 4 };
}

export function facing(camera, yaw) {
  return Math.round((Math.atan2(camera.x - npc.x, npc.z - camera.z) - yaw) * 4 / Math.PI);
}
