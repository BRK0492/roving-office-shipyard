// A small, made-up harbour tug, built from scratch for this yard. It is no real ship.
// Local x runs aft (-) to bow (+), z to the sides; y is the height above the hall floor.
import * as THREE from 'three';
import { V, beam, box, cyl, pipe, rbox, tube } from './helpers.js';

const AFT = -11.6;
const FORE = 12.4;
const DECK = 7.7;
const KEEL = 2.85;

const paint = (c, r = 0.5, m = 0.05, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x });
const NAVY = paint('#1f3f78'), RED = paint('#8f2f2a', 0.6), CREAM = paint('#f3eddc'), YELLOW = paint('#f0b429');
const DECKING = paint('#5d6f66', 0.85), BLACK = paint('#202326', 0.8), STEEL = paint('#a7afb5', 0.4, 0.55);
const BRONZE = paint('#c08a3a', 0.3, 0.85), GLASS = paint('#23384a', 0.15, 0.35), ORANGE = paint('#e4672b'), WOOD = paint('#a9743f', 0.8);

/** Half the width at the deck, the underside, and the deck edge, along the boat. */
const breadth = (x) => {
  if (x > 1.5) return 6.2 * Math.sqrt(Math.max(0, 1 - ((x - 1.5) / (FORE + 0.02 - 1.5)) ** 2.5));
  if (x < -4) return 6.2 * (1 - 0.26 * ((-4 - x) / 7.6) ** 2.6);
  return 6.2;
};
const underside = (x) => {
  if (x < -4.5) return KEEL + 2.5 * ((-4.5 - x) / 7.1) ** 1.5;
  if (x > 6) return KEEL + 2.6 * ((x - 6) / 6.4) ** 2;
  return KEEL;
};
const deckEdge = (x) => DECK + 1.1 * Math.max(0, (x - 5) / 7.4) ** 2;
const halfAt = (x, y) => {
  const u = Math.min(1, Math.max(0, (y - underside(x)) / (deckEdge(x) - underside(x))));
  return breadth(x) * (1 - (1 - u) ** 2.6) ** (1 / 2.6);
};

export function buildBoat(lite = false) {
  const boat = new THREE.Group();
  const add = (g, m, cast = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = true;
    boat.add(o);
    return o;
  };
  const bar = (a, b, r = 0.035, m = CREAM) => add(tube(V(...a), V(...b), r, lite ? 5 : 8), m);
  const block = (w, h, d, x, y, z, m, r = 0.1) => add(rbox(w, h, d, x, y, z, r, lite ? 1 : 3), m);
  const sides = lite ? 14 : 28;

  // --- hull -------------------------------------------------------------------
  const nx = lite ? 40 : 84;
  const xs = Array.from({ length: nx + 1 }, (_, i) => AFT + (FORE - AFT) * Math.sin((i / nx) * Math.PI / 2) ** 0.92);
  const strip = (yOf, rows, zOf, m) => {
    for (const side of [-1, 1]) {
      const pos = [];
      const ids = [];
      xs.forEach((x) => {
        for (let j = 0; j <= rows; j += 1) {
          const y = yOf(x, j / rows);
          pos.push(x, y, side * zOf(x, y));
        }
      });
      const w = rows + 1;
      for (let i = 0; i < nx; i += 1) {
        for (let j = 0; j < rows; j += 1) {
          const a = i * w + j, b = a + w;
          if (side > 0) ids.push(a, b, a + 1, b, b + 1, a + 1);
          else ids.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(ids);
      g.computeVertexNormals();
      add(g, m);
    }
  };
  const mix = (a, b, t) => a + (b - a) * t;
  const line = (x) => Math.max(5.55, underside(x) + 0.05);
  const band = (x) => line(x) + 0.28;
  // Rows bunch up near the bottom, where the hull curves most.
  strip((x, t) => mix(underside(x), line(x), t ** 2.2), lite ? 8 : 16, halfAt, RED);
  strip((x, t) => mix(line(x), band(x), t), 1, halfAt, CREAM);
  strip((x, t) => mix(band(x), deckEdge(x), t), 4, halfAt, NAVY);

  // Stern plate and deck.
  const stern = new THREE.Shape();
  const rows = 18;
  stern.moveTo(0, underside(AFT));
  for (let j = 1; j <= rows; j += 1) { const y = mix(underside(AFT), DECK, (j / rows) ** 2); stern.lineTo(halfAt(AFT, y), y); }
  for (let j = rows; j >= 1; j -= 1) { const y = mix(underside(AFT), DECK, (j / rows) ** 2); stern.lineTo(-halfAt(AFT, y), y); }
  add(new THREE.ShapeGeometry(stern).rotateY(-Math.PI / 2).translate(AFT, 0, 0), NAVY);
  const deckAt = [];
  const deckIds = [];
  xs.forEach((x, i) => {
    deckAt.push(x, deckEdge(x) - 0.01, -breadth(x), x, deckEdge(x) - 0.01, breadth(x));
    if (i < nx) deckIds.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  });
  const deck = new THREE.BufferGeometry();
  deck.setAttribute('position', new THREE.Float32BufferAttribute(deckAt, 3));
  deck.setIndex(deckIds);
  deck.computeVertexNormals();
  add(deck, DECKING);

  // Bulwark, open on the near side where the gangway comes aboard, and a rubber fender.
  const edge = (from, to, n, side, out, up) => Array.from({ length: n + 1 }, (_, i) => {
    const x = mix(from, to, i / n);
    return V(x, deckEdge(x) + up, side * Math.max(0, breadth(x) + out));
  });
  const wall = (from, to, side) => {
    const n = lite ? 14 : 30;
    const a = edge(from, to, n, side, 0, 0), b = edge(from, to, n, side, 0.02, 0.85);
    const pos = [];
    const ids = [];
    a.forEach((p, i) => { pos.push(...p.toArray(), ...b[i].toArray()); if (i < n) { const k = i * 2; ids.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ids);
    g.computeVertexNormals();
    add(g, paint('#1f3f78', 0.5, 0.05, { side: THREE.DoubleSide }));
    add(pipe(b.filter((_, i) => i % 3 === 0 || i === n), 0.09, lite ? 5 : 8), CREAM);
  };
  wall(AFT, -6.1, 1);
  wall(-3.7, FORE - 0.1, 1);
  wall(AFT, FORE - 0.1, -1);
  add(beam(V(AFT, DECK + 0.42, -breadth(AFT)), V(AFT, DECK + 0.42, breadth(AFT)), 0.08, 0.85), NAVY);
  for (const side of [-1, 1]) {
    const run = edge(-9.5, FORE - 0.05, lite ? 14 : 26, side, 0.12, -0.42);
    add(pipe(run, 0.24, lite ? 7 : 12), BLACK);
    for (let x = -8; x < 6; x += 2.4) {
      add(new THREE.TorusGeometry(0.46, 0.17, lite ? 6 : 10, lite ? 12 : 22).translate(x, DECK - 1.15, side * (halfAt(x, DECK - 1.15) + 0.2)), BLACK);
      bar([x, DECK - 0.75, side * (breadth(x) + 0.2)], [x, DECK + 0.8, side * (breadth(x) + 0.06)], 0.025, STEEL);
    }
  }
  add(new THREE.CapsuleGeometry(0.75, 3.4, 6, sides).rotateX(Math.PI / 2).translate(FORE - 0.35, deckEdge(FORE) - 0.55, 0), BLACK);

  // --- propellers under the stern ----------------------------------------------
  for (const side of [-1, 1]) {
    const z = side * 2.6;
    add(cyl(0.34, 0.28, 1.6, -7.8, 3.0, z, sides), RED);
    block(1.7, 0.62, 0.62, -7.7, 2.05, z, RED, 0.28);
    add(new THREE.CylinderGeometry(1.12, 1.0, 0.85, sides, 1, true).rotateZ(Math.PI / 2).translate(-8.75, 2.05, z), paint('#8f2f2a', 0.6, 0.05, { side: THREE.DoubleSide }));
    add(new THREE.TorusGeometry(1.1, 0.08, 8, sides).rotateY(Math.PI / 2).translate(-8.33, 2.05, z), RED);
    for (let k = 0; k < 4; k += 1) {
      const blade = new THREE.SphereGeometry(1, 14, 10).scale(0.07, 0.46, 0.27).rotateY(0.6).translate(0, 0.5, 0).rotateX(k * Math.PI / 2 + 0.3);
      add(blade.translate(-8.75, 2.05, z), BRONZE);
    }
    add(new THREE.SphereGeometry(0.2, 14, 10).scale(1.5, 1, 1).translate(-8.75, 2.05, z), BRONZE);
  }

  // --- deckhouse and wheelhouse --------------------------------------------------
  block(8.6, 2.5, 5.8, 1.6, DECK + 1.2, 0, CREAM, 0.3);
  block(9.0, 0.18, 6.2, 1.6, DECK + 2.5, 0, YELLOW, 0.08);
  for (const side of [-1, 1]) {
    const z = side * 2.92;
    for (const x of [-1.2, 2.2, 4.4]) {
      add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, sides).rotateX(Math.PI / 2).translate(x, DECK + 1.5, z), BRONZE);
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.12, sides).rotateX(Math.PI / 2).translate(x, DECK + 1.5, z), GLASS);
    }
    block(0.95, 1.95, 0.1, 0.5, DECK + 1.05, z, NAVY, 0.05);
    add(new THREE.TorusGeometry(0.36, 0.1, 8, sides).translate(3.3, DECK + 1.3, side * 2.98), ORANGE);
  }
  const top = DECK + 2.6;
  const house = add(new THREE.CylinderGeometry(2.35, 2.05, 2.3, 8, 1).rotateY(Math.PI / 8).scale(1.12, 1, 1).translate(2.9, top + 1.15, 0), CREAM);
  house.geometry = house.geometry.toNonIndexed();
  house.geometry.computeVertexNormals();
  for (let k = 0; k < 8; k += 1) {
    const a = k * Math.PI / 4;
    const pane = rbox(1.45, 1.0, 0.1, 0, 0, 0, 0.06, 1).rotateX(0.12).translate(0, 0, 2.08).rotateY(a).scale(1.12, 1, 1);
    add(pane.translate(2.9, top + 1.42, 0), GLASS);
  }
  add(new THREE.CylinderGeometry(2.75, 2.6, 0.22, 8).rotateY(Math.PI / 8).scale(1.12, 1, 1).translate(2.9, top + 2.4, 0), NAVY);

  // Funnels, mast and lights.
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.42, 0.5, 2.2, sides).translate(-1.5, top + 1.05, side * 1.6), YELLOW);
    add(new THREE.CylinderGeometry(0.43, 0.43, 0.4, sides).translate(-1.5, top + 1.95, side * 1.6), BLACK);
  }
  const roof = top + 2.5;
  bar([2.3, roof, -0.5], [2.6, roof + 3.4, 0], 0.07);
  bar([2.3, roof, 0.5], [2.6, roof + 3.4, 0], 0.07);
  bar([3.5, roof, 0], [2.6, roof + 3.4, 0], 0.07);
  bar([2.6, roof + 3.4, 0], [2.6, roof + 4.6, 0], 0.05);
  for (const y of [1.6, 2.5]) bar([2.55, roof + y, -0.9], [2.55, roof + y, 0.9], 0.045);
  block(0.2, 0.16, 1.7, 2.6, roof + 3.5, 0, CREAM, 0.05);
  for (const [y, m] of [[1.75, RED], [2.65, CREAM], [4.65, ORANGE]]) add(new THREE.SphereGeometry(0.14, 12, 8).translate(2.6, roof + y, 0), m);
  for (const side of [-1, 1]) add(new THREE.CylinderGeometry(0.2, 0.26, 0.35, 14).rotateZ(-1.3).translate(4.6, roof + 0.25, side * 1.2), STEEL);

  // Rail round the top of the deckhouse.
  const rail = [[-2.6, -2.9], [5.8, -2.9], [5.8, 2.9], [-2.6, 2.9], [-2.6, -2.9]];
  for (let i = 0; i < 4; i += 1) {
    const [a, b] = [rail[i], rail[i + 1]];
    for (const y of [0.5, 0.95]) bar([a[0], top + y, a[1]], [b[0], top + y, b[1]], 0.03);
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4);
    for (let k = 0; k < n; k += 1) { const x = mix(a[0], b[0], k / n), z = mix(a[1], b[1], k / n); bar([x, top, z], [x, top + 0.95, z], 0.03); }
  }

  // --- working deck ----------------------------------------------------------------
  // Towing winch on the foredeck, hook aft, bollards, hatch, coiled rope.
  for (const s of [-1, 1]) block(1.3, 1.5, 0.16, 8.1, deckEdge(8.1) + 0.75, s * 1.35, NAVY, 0.06);
  add(new THREE.CylinderGeometry(0.62, 0.62, 2.5, sides).rotateX(Math.PI / 2).translate(8.1, deckEdge(8.1) + 0.9, 0), WOOD);
  for (let i = 0; i < 11; i += 1) add(new THREE.TorusGeometry(0.64, 0.07, 6, sides).translate(8.1, deckEdge(8.1) + 0.9, -1.1 + i * 0.22), paint('#d9c594', 0.9));
  block(0.7, 0.8, 0.6, 8.1, deckEdge(8.1) + 0.5, 1.85, YELLOW, 0.08);
  bar([10.2, deckEdge(10.2), -0.7], [10.2, deckEdge(10.2) + 1.2, -0.7], 0.16, NAVY);
  bar([10.2, deckEdge(10.2), 0.7], [10.2, deckEdge(10.2) + 1.2, 0.7], 0.16, NAVY);
  bar([10.2, deckEdge(10.2) + 1.0, -1.05], [10.2, deckEdge(10.2) + 1.0, 1.05], 0.13, NAVY);
  block(1.0, 0.9, 0.8, -4.3, DECK + 0.45, 0, NAVY, 0.1);
  add(new THREE.TorusGeometry(0.36, 0.11, 8, 18, 4.6).rotateX(Math.PI / 2).translate(-5.1, DECK + 0.75, 0), YELLOW);
  block(1.5, 0.3, 1.5, -9.4, DECK + 0.14, -2.4, YELLOW, 0.06);
  for (const [x, z] of [[-10.2, 3.7], [-10.2, -3.9], [6.8, 4.3], [6.8, -4.3]]) {
    const y = deckEdge(x);
    for (const d of [-0.25, 0.25]) { add(cyl(0.15, 0.15, 0.6, x + d, y + 0.3, z, 14), BLACK); add(cyl(0.2, 0.2, 0.07, x + d, y + 0.62, z, 14), BLACK); }
  }
  for (let i = 0; i < 3; i += 1) add(new THREE.TorusGeometry(0.55 - i * 0.06, 0.07, 6, 20).rotateX(Math.PI / 2).translate(-9.0, DECK + 0.08 + i * 0.12, 0.2), paint('#d9c594', 0.9));
  add(box(0.05, 0.05, 0.05, 0, KEEL, 0), RED, false);
  return boat;
}
