// Small geometry and drawing helpers for the shipyard models. Metres, y up.
import * as THREE from 'three';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;

/** Repeatable random numbers (mulberry32, public domain). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w, h, draw) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d'), w, h);
  return el;
}

export function ctex(source, srgb = true, repeat = false) {
  const t = new THREE.CanvasTexture(source);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const cyl = (top, bottom, h, x = 0, y = 0, z = 0, sides = 16) => new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y, z);

/** A box with soft edges: every point is pulled onto a ball rolled round an inner box. */
export function rbox(w, h, d, x = 0, y = 0, z = 0, radius = 0.05, steps = 2) {
  const r = Math.min(radius, w / 2.01, h / 2.01, d / 2.01);
  const n = steps * 2 + 1;
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, n);
  const p = g.attributes.position;
  const half = [w / 2 - r, h / 2 - r, d / 2 - r];
  const normal = g.attributes.normal;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    // Each axis: the outer rows round the corner, the middle pair spans the flat.
    const grid = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round((v + 1) / 2 * n));
    const side = grid.map((k) => (k <= steps ? -1 : 1));
    const turn = grid.map((k) => (k <= steps ? (steps - k) / steps : (k - steps - 1) / steps));
    const dir = turn.map((t, a) => side[a] * Math.tan(t * Math.PI / 4));
    c.set(...dir).normalize();
    normal.setXYZ(i, c.x, c.y, c.z);
    p.setXYZ(i, side[0] * half[0] + c.x * r + x, side[1] * half[1] + c.y * r + y, side[2] * half[2] + c.z * r + z);
  }
  return g;
}

const UP = new THREE.Vector3(0, 1, 0);

/** A round bar from a to b. */
export function tube(a, b, r = 0.03, sides = 8) {
  const along = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r, r, along.length(), sides, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, along.normalize()));
  const mid = a.clone().lerp(b, 0.5);
  return g.translate(mid.x, mid.y, mid.z);
}

/** A flat bar from a to b, standing upright as far as it can. */
export function beam(a, b, w, h) {
  const along = b.clone().sub(a);
  const steep = Math.abs(along.y) / along.length() > 0.98;
  const g = new THREE.BoxGeometry(w, h, along.length());
  g.applyMatrix4(new THREE.Matrix4().lookAt(b, a, steep ? V(1, 0, 0) : UP));
  const mid = a.clone().lerp(b, 0.5);
  return g.translate(mid.x, mid.y, mid.z);
}

/** A bent pipe or hose through these points. */
export const pipe = (points, r = 0.03, sides = 8) => new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(points, false, 'centripetal'), points.length * 6, r, sides, false,
);
