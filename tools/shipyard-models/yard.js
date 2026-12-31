// Everything in the yard except the boat: hall, yard outside, work places, people and tools.
// Metres, y up; back wall z = 0, left wall x = 0. Each part is drawn into a named root,
// and export.js writes those roots to assets/shipyard.
import * as THREE from 'three';
import { V, beam, box, canvas, ctex, cyl, lerp, pipe, rbox, rng, tube } from './helpers.js';
import { buildBoat } from './boat.js';

const LAMPS = [
  [11.6, 4.6],
  [19.2, 4.6],
  [26.8, 4.6],
  [34.4, 4.6],
  [42, 4.6],
  [3.1, 13.2],
  [3.1, 19.8],
  [3.1, 26.4],
];
const W = 46,
  D = 33,
  H = 21;
export const LITE = new URLSearchParams(location.search).has('lite');
export const ROOTS = {};
let scene;
const into = (n, f) => {
  const p = scene;
  scene = ROOTS[n] ??= new THREE.Group();
  f();
  scene = p;
};
const R = rng(42);
const mats = {};
const MT = (c, r = 0.75, m = 0, x = {}) =>
  (mats[c + r + m + JSON.stringify(x)] ??= new THREE.MeshStandardMaterial({
    color: c,
    roughness: r,
    metalness: m,
    ...x,
  }));
const add = (g, m, p = scene, cast = true) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = cast;
  o.receiveShadow = true;
  p.add(o);
  return o;
};
const rb = (w, h, d, x, y, z, m, p = scene, r = 0.06) => add(rbox(w, h, d, x, y, z, r, LITE ? 1 : 3), m, p);
const bxm = (w, h, d, x, y, z, m, p = scene) => add(box(w, h, d, x, y, z), m, p);
const cy = (r1, r2, h, x, y, z, m, p = scene, s = 20) =>
  add(cyl(r1, r2, h, x, y, z, LITE ? Math.ceil(s * 0.6) : s), m, p);
const tb = (a, b, r, m, p = scene) => add(tube(V(...a), V(...b), r, LITE ? 5 : 10), m, p);
const STEEL = MT('#5d7480', 0.55, 0.35),
  STEELD = MT('#3d4c55', 0.6, 0.35),
  YEL = MT('#e9ad1c', 0.5, 0.1),
  WOOD = MT('#b98a52', 0.85),
  WOODD = MT('#8d6236', 0.85),
  CONC = MT('#b4b0a6', 0.95),
  RED_ = MT('#b3372b', 0.55),
  BLU = MT('#2c62a8', 0.5),
  BLK = MT('#24272a', 0.7),
  GAL = MT('#a9b0b4', 0.4, 0.6),
  GREY = MT('#7a8388', 0.6, 0.2),
  WHT = MT('#ecebe5', 0.6),
  GRN = MT('#3f7f47', 0.6),
  ORG = MT('#e0702a', 0.55);
const sign = (txt, w, h, x, y, z, ry, bg, fg) => {
  const t = ctex(
    canvas(1024, Math.round((1024 * h) / w), (c, W_, H_) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W_, H_);
      c.fillStyle = fg;
      c.font = `800 ${H_ * 0.56}px Arial`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(txt, W_ / 2, H_ * 0.53, W_ * 0.92);
    }),
  );
  const m = add(new THREE.BoxGeometry(w, h, 0.12), MT('#ffffff', 0.6));
  m.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  m.position.set(x, y, z);
  m.rotation.y = ry;
};
into('hall', () => {
  // ── floor ──
  {
    const t = ctex(
      canvas(LITE ? 1024 : 2048, LITE ? 735 : 1470, (c, w, h) => {
        const s = w / W;
        c.fillStyle = '#85847e';
        c.fillRect(0, 0, w, h);
        const r = rng(5);
        for (let i = 0; i < 2600; i++) {
          c.fillStyle = `rgba(${r() < 0.5 ? '70,66,60' : '225,222,212'},${0.02 + r() * 0.035})`;
          c.beginPath();
          c.ellipse(r() * w, r() * h, 8 + r() * 70, 6 + r() * 40, r() * 3, 0, 7);
          c.fill();
        }
        c.strokeStyle = 'rgba(60,58,54,.5)';
        c.lineWidth = 2.5;
        for (let x = 0; x <= W; x += 5.75) {
          c.beginPath();
          c.moveTo(x * s, 0);
          c.lineTo(x * s, h);
          c.stroke();
        }
        for (let z = 0; z <= D; z += 5.5) {
          c.beginPath();
          c.moveTo(0, z * s);
          c.lineTo(w, z * s);
          c.stroke();
        }
        for (let i = 0; i < 26; i++) {
          const x = r() * w,
            y = r() * h,
            q = 12 + r() * 42;
          const g = c.createRadialGradient(x, y, 0, x, y, q);
          g.addColorStop(0, 'rgba(45,38,32,.32)');
          g.addColorStop(1, 'rgba(45,38,32,0)');
          c.fillStyle = g;
          c.fillRect(x - q, y - q, 2 * q, 2 * q);
        }
        // dock zone: hazard edge and walkways
        const zx = 8.3 * s,
          zy = 8 * s,
          zw = 31.4 * s,
          zh = 17 * s;
        c.save();
        c.lineWidth = 0.42 * s;
        c.strokeStyle = '#e2ab22';
        c.strokeRect(zx, zy, zw, zh);
        c.setLineDash([0.42 * s, 0.42 * s]);
        c.strokeStyle = '#2c2c2a';
        c.strokeRect(zx, zy, zw, zh);
        c.restore();
        c.strokeStyle = 'rgba(240,238,228,.85)';
        c.lineWidth = 0.14 * s;
        for (const z of [27.0, 29.0]) {
          c.beginPath();
          c.moveTo(0, z * s);
          c.lineTo(w, z * s);
          c.stroke();
        }
        c.fillStyle = 'rgba(68,125,88,.35)';
        c.fillRect(0, 27.07 * s, w, 1.86 * s);
        c.fillStyle = 'rgba(240,238,228,.8)';
        c.font = `700 ${1.15 * s}px Arial`;
        c.textBaseline = 'middle';
        for (const x of [5, 20, 35]) c.fillText('➔', x * s, 28 * s);
      }),
    );
    t.anisotropy = 16;
    const f = add(
      new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2).translate(W / 2, 0, D / 2),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0.02 }),
    );
    bxm(W + 0.8, 1.3, D + 0.8, W / 2 - 0.0, -0.66, D / 2, MT('#6f6d68', 0.95));
    bxm(W + 0.82, 0.18, 0.1, W / 2, -0.12, D + 0.42, YEL);
    bxm(0.1, 0.18, D + 0.82, W + 0.42, -0.12, D / 2, YEL);
  }
  // ── hall: portal frames, sheet walls, glazing ──
  {
    const sheet = ctex(
      canvas(512, 64, (c, w, h) => {
        for (let x = 0; x < w; x += 32) {
          const g = c.createLinearGradient(x, 0, x + 32, 0);
          g.addColorStop(0, '#7f9297');
          g.addColorStop(0.3, '#a9b8ba');
          g.addColorStop(0.55, '#a2b1b4');
          g.addColorStop(0.85, '#74868b');
          g.addColorStop(1, '#7f9297');
          c.fillStyle = g;
          c.fillRect(x, 0, 32, h);
        }
      }),
      true,
      1,
    );
    const sm = (rx) => {
      const t = sheet.clone();
      t.repeat.set(rx, 1);
      t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.2 });
    };
    const brick = ctex(
      canvas(512, 256, (c, w, h) => {
        c.fillStyle = '#a08c7c';
        c.fillRect(0, 0, w, h);
        const r = rng(9);
        for (let j = 0; j < 16; j++)
          for (let i = -1; i < 13; i++) {
            const k = r();
            c.fillStyle = `hsl(${12 + k * 8},${32 + k * 12}%,${36 + k * 12}%)`;
            c.fillRect(i * 42 + (j % 2) * 21 + 1.5, j * 16 + 1.5, 39, 13);
          }
      }),
      true,
      1,
    );
    const bm = (rx) => {
      const t = brick.clone();
      t.repeat.set(rx, 1);
      t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 });
    };
    const glass = new THREE.MeshStandardMaterial({
      color: '#dbe9ee',
      emissive: '#cfe3ee',
      emissiveIntensity: 0.62,
      roughness: 0.2,
    });
    const pane = (...a) => into('glass', () => a[0](...a.slice(1)));
    const wall = (L, put, gap) => {
      // put(w,h,d,along,y,off,mat)
      for (const [a, b] of gap
        ? [
            [0, 2],
            [4.8, L],
          ]
        : [[0, L]]) {
        const l = b - a,
          m = (a + b) / 2;
        put(l, 3.2, 0.35, m, 1.6, -0.2, bm(l / 4));
        put(l, 0.22, 0.55, m, 3.28, -0.12, CONC);
        put(l, 1.7, 0.22, m, 4.15, -0.25, sm(l / 4));
      }
      put(L, 5.3, 0.22, L / 2, 7.65, -0.25, sm(L / 4));
      if (gap) {
        put(0.18, 5, 0.5, 1.95, 2.5, -0.15, YEL);
        put(0.18, 5, 0.5, 4.85, 2.5, -0.15, YEL);
        put(3.1, 0.3, 0.55, 3.4, 5.05, -0.12, YEL);
      }
      pane(put, L, 5.2, 0.1, L / 2, 12.9, -0.28, glass);
      put(L, 5.4, 0.22, L / 2, 18.2, -0.25, sm(L / 4));
      for (let x = 0; x <= L + 0.01; x += L / Math.round(L / 1.44))
        put(0.09, 5.2, 0.16, x, 12.9, -0.18, STEELD);
      for (const y of [10.35, 11.65, 12.95, 14.25, 15.5]) put(L, 0.1, 0.18, L / 2, y, -0.18, STEELD);
      for (const y of [5.9, 8.3, 17.4, 19.6]) put(L, 0.16, 0.14, L / 2, y, -0.06, STEEL);
      put(L + 0.5, 0.4, 0.7, L / 2, H + 0.05, -0.2, STEELD);
    };
    wall(W, (w, h, d, a, y, o, m) => bxm(w, h, d, a, y, o, m), 1);
    wall(D, (w, h, d, a, y, o, m) => bxm(d, h, w, o, y, a, m));
    // I-section columns and cut-away roof trusses
    const col = (x, z, rot) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rot;
      scene.add(g);
      bxm(0.62, H, 0.09, 0, H / 2, 0.34, STEEL, g);
      bxm(0.62, H, 0.09, 0, H / 2, -0.1, STEEL, g);
      bxm(0.09, H, 0.4, 0, H / 2, 0.12, STEEL, g);
      bxm(0.95, 0.12, 0.85, 0, 0.06, 0.12, STEELD, g);
      rb(0.8, 1.5, 0.75, 0, 0.75, 0.12, YEL, g, 0.04);
      for (const y of [0.4, 0.8, 1.2]) bxm(0.82, 0.18, 0.77, 0, y, 0.12, BLK, g);
    };
    const truss = (o, dir, len) => {
      const g = new THREE.Group();
      g.position.set(...o);
      g.rotation.y = dir;
      scene.add(g);
      const y0 = H - 2.0,
        y1 = H - 0.1,
        n = Math.round(len / 1.7);
      bxm(0.3, 0.24, len, 0, y1, len / 2, STEEL, g);
      bxm(0.3, 0.24, len - 1.5, 0, y0, len / 2 - 0.75, STEEL, g);
      for (let i = 0; i < n; i++) {
        const a = (i * len) / n,
          b = ((i + 1) * len) / n;
        if (b <= len - 1.4) tb([0, y0, b], [0, y1, b], 0.07, STEEL, g);
        tb([0, i % 2 ? y1 : y0, a], [0, i % 2 ? (b > len - 1.5 ? y1 - 0.2 : y0) : y1, b], 0.08, STEEL, g);
      }
    };
    for (let x = 0.2; x <= W; x += W / 6 - 0.03) {
      col(x, 0.12, 0);
      truss([x, 0, 0.1], 0, 6.2);
    }
    for (let z = D / 5; z <= D; z += D / 5 - 0.02) col(0.12, z, Math.PI / 2);
    for (const z of [(D / 5) * 2, (D / 5) * 3, (D / 5) * 4]) truss([0.1, 0, z], Math.PI / 2, 3.6);
    for (const z of [2.2, 4.6]) bxm(W, 0.18, 0.14, W / 2, H + 0.1, z, STEELD);
    // big yard door in the left wall, half open to daylight
    into('glass', () =>
      bxm(
        0.12,
        9.2,
        9.6,
        0.06,
        4.6,
        18.4,
        MT('#bfe0ee', 0.4, 0, { emissive: '#cfeaf6', emissiveIntensity: 0.75 }),
      ),
    );
    for (let i = 0; i < 4; i++)
      rb(0.22, 9.6, 2.3, 0.32, 4.8, 12.4 + i * 1.0, i % 2 ? BLU : MT('#275793', 0.5), scene, 0.05);
    for (let i = 0; i < 2; i++) rb(0.22, 9.6, 2.3, 0.32, 4.8, 23.0 + i * 1, BLU, scene, 0.05);
    bxm(0.4, 0.45, 16, 0.3, 9.8, 18.3, YEL);
  }
  // signs

  sign('SHIPYARD', 14, 1.7, 23, 7.0, 0.72, 0, '#1f4f8f', '#f5f3ea');
  sign('HALL 1', 4.2, 1.4, 0.12, 12.9, 6.9, Math.PI / 2, '#e9ad1c', '#22262a');
  sign('SAFETY FIRST', 5.2, 1.0, 38.5, 6.6, 0.72, 0, '#3f7f47', '#f5f3ea');
});
const KY = 6.35,
  TX = 24,
  TZ = 16.6;
into('tug', () => {
  const boat = buildBoat(LITE);
  boat.position.set(TX, 0, TZ);
  scene.add(boat);
});
into('hall', () => {
  // dry-dock blocks under the keel and bilge
  const block = (x, z, top, w = 1.5, d = 1.5) => {
    let y = 0;
    while (y < top - 0.75) {
      rb(w, 0.72, d, x, y + 0.36, z, CONC, scene, 0.05);
      y += 0.74;
    }
    bxm(w * 0.92, 0.2, d * 0.92, x, y + 0.1, z, WOODD);
    y += 0.2;
    const k = top - y;
    if (k > 0.02) bxm(w * 0.8, k, d * 0.8, x, y + k / 2, z, WOOD);
  };
  for (const x of [-5, -2.6, -0.2, 2.2, 4.6]) block(TX + x, TZ, KY - 3.52, 1.5, 1.9);
  for (const x of [-3.8, -0.8, 2.4]) for (const s of [-1, 1]) block(TX + x, TZ + s * 2.9, KY - 3.1, 1.3, 1.3);
});
into('hall', () => {
  const x = 6.2,
    y = 18.6;
  for (const o of [-0.75, 0.75]) {
    bxm(0.5, 1.15, D - 1.6, x + o, y, D / 2 - 0.2, YEL);
    bxm(0.7, 0.1, D - 1.6, x + o, y + 0.6, D / 2 - 0.2, YEL);
  }
  rb(3.6, 0.9, 0.7, x, 0.55, D - 1.4, YEL);
  for (const s of [-1, 1])
    add(beam(V(x + s * 1.5, 1, D - 1.4), V(x + s * 0.75, y - 0.5, D - 1.6), 0.55, 0.55), YEL);
  bxm(W - 1, 0.6, 0.5, W / 2, 17.6, 0.75, STEELD);
  for (let i = 0; i < 6; i++) bxm(0.45, 0.4, 0.9, (W / 6) * i + 0.4, 17.1, 0.5, STEELD);
  sign('10 t', 1.8, 0.8, x + 1.04, y, 24, Math.PI / 2, '#e9ad1c', '#22262a');
});
// trolley with hook and load, origin on the crane centre line (x 6.2, z 0)
into('trolley', () => {
  const y = 18.6;
  rb(2.4, 1, 2, 0, y + 1.15, 0, RED_);
  cy(0.45, 0.45, 1.5, 0, 0, 0, GREY)
    .geometry.rotateX(1.57)
    .translate(0, y + 1.9, 0);
  for (const q of [-0.18, 0.18]) tb([q, y, 0], [q, 10.6, 0], 0.045, BLK);
  rb(0.75, 0.9, 0.5, 0, 10.2, 0, YEL);
  add(new THREE.TorusGeometry(0.3, 0.09, 10, 20, 4.4), STEELD).position.set(0, 9.45, 0);
  for (const q of [-1.6, 1.6]) tb([0, 9.2, 0], [q * 0.6, 7.3, q], 0.035, BLK);
  const m = MT('#7d3a33', 0.7);
  bxm(2.4, 0.14, 4.2, 0, 7.2, 0, m);
  for (const q of [-1.4, -0.45, 0.5, 1.45]) bxm(2.3, 0.55, 0.1, 0, 6.9, q, m);
});
// ── props ──
const at = (x, z, ry, f) => {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  f(g);
  return g;
};
const bench = (x, z, ry = 0, c = BLU, board = 1) =>
  at(x, z, ry, (g) => {
    rb(3.4, 0.16, 1.2, 0, 1.12, 0, WOOD, g, 0.04);
    for (const a of [-1.5, 1.5]) for (const b of [-0.45, 0.45]) bxm(0.12, 1.05, 0.12, a, 0.53, b, STEELD, g);
    rb(1.1, 0.75, 1.05, 0.95, 0.66, 0, c, g, 0.05);
    for (const y of [0.5, 0.75]) bxm(0.5, 0.05, 0.06, 0.95, y + 0.03, 0.55, GAL, g);
    bxm(3.1, 0.08, 0.95, 0, 0.28, 0, STEELD, g);
    rb(0.36, 0.3, 0.5, -1.3, 1.36, 0.2, GRN, g, 0.05);
    bxm(0.34, 0.16, 0.1, -1.3, 1.56, 0.42, GAL, g);
    if (board) bxm(3.3, 1.5, 0.08, 0, 2.0, -0.58, MT('#c9b48d', 0.9), g);
    const r = rng((x * 7) | 0);
    for (let i = 0; i < (board ? 9 : 0); i++) {
      const q = -1.4 + i * 0.35;
      bxm(0.07, 0.45 + r() * 0.4, 0.05, q, 2.05, -0.5, [RED_, GAL, YEL, BLK][i % 4], g);
      bxm(0.18, 0.12, 0.06, q, 2.4, -0.5, GAL, g);
    }
    rb(0.5, 0.12, 0.3, 0.1, 1.26, 0.1, ORG, g, 0.04);
    cy(0.12, 0.12, 0.3, 0.6, 1.35, -0.2, RED_, g);
  });
const cart = (x, z, ry = 0, c = RED_) =>
  at(x, z, ry, (g) => {
    rb(1.35, 1.15, 0.8, 0, 0.85, 0, c, g, 0.07);
    for (let i = 0; i < 4; i++) {
      bxm(1.2, 0.02, 0.02, 0, 0.52 + i * 0.25, 0.41, BLK, g);
      bxm(0.55, 0.05, 0.06, 0, 0.6 + i * 0.25, 0.42, GAL, g);
    }
    rb(1.42, 0.08, 0.88, 0, 1.47, 0, BLK, g, 0.03);
    for (const a of [-0.5, 0.5])
      for (const b of [-0.28, 0.28]) {
        const w = cy(0.14, 0.14, 0.1, 0, 0, 0, BLK, g);
        w.geometry.rotateX(1.57).translate(a, 0.14, b);
      }
    tb([-0.8, 1.3, -0.3], [-0.8, 1.3, 0.3], 0.035, GAL, g);
    rb(0.4, 0.16, 0.25, 0.2, 1.6, 0, YEL, g, 0.04);
    bxm(0.5, 0.05, 0.07, -0.3, 1.54, 0.15, GAL, g);
  });
const rack = (x, z, ry = 0, n = 3, w = 4.4) =>
  at(x, z, ry, (g) => {
    for (const a of [-w / 2, 0, w / 2]) for (const b of [-0.55, 0.55]) bxm(0.12, 5, 0.12, a, 2.5, b, BLU, g);
    const r = rng((x * 13 + z) | 0);
    for (let l = 0; l < n; l++) {
      const y = 0.35 + l * 1.55;
      for (const b of [-0.55, 0.55]) bxm(w, 0.16, 0.08, 0, y, b, ORG, g);
      bxm(w, 0.05, 1.1, 0, y + 0.1, 0, GREY, g);
      let q = -w / 2 + 0.35;
      while (q < w / 2 - 0.5) {
        const k = 0.5 + r() * 0.5,
          h = 0.4 + r() * 0.65;
        if (r() < 0.72)
          rb(
            k,
            h,
            0.8,
            q + k / 2,
            y + 0.13 + h / 2,
            0,
            [WOOD, GRN, BLU, GREY, RED_, WOODD][(r() * 6) | 0],
            g,
            0.05,
          );
        else {
          cy(k / 2.3, k / 2.3, h, q + k / 2, y + 0.13 + h / 2, 0, [GAL, YEL][(r() * 2) | 0], g);
        }
        q += k + 0.12;
      }
    }
  });
const weldset = (x, z, ry = 0) =>
  at(x, z, ry, (g) => {
    rb(1.0, 0.95, 0.7, 0, 0.72, 0, ORG, g, 0.08);
    bxm(0.7, 0.4, 0.03, 0, 0.9, 0.36, BLK, g);
    cy(0.07, 0.07, 0.06, -0.2, 0.9, 0.38, WHT, g);
    bxm(1.1, 0.1, 1.3, 0, 0.2, -0.25, BLK, g);
    for (const a of [-0.25, 0.25]) {
      cy(0.2, 0.2, 1.7, a, 1.1, -0.62, a < 0 ? GRN : GREY, g);
      cy(0.08, 0.2, 0.2, a, 2.03, -0.62, a < 0 ? GRN : GREY, g);
    }
  });
const screen = (x, z, ry) =>
  at(x, z, ry, (g) => {
    const m = MT('#d9582a', 0.4, 0, { transparent: true, opacity: 0.72 });
    for (let i = 0; i < 3; i++) bxm(1.15, 2.1, 0.04, -1.2 + i * 1.2, 1.35, 0, m, g);
    for (let i = 0; i < 4; i++) tb([-1.8 + i * 1.2, 0, 0], [-1.8 + i * 1.2, 2.5, 0], 0.045, STEELD, g);
    tb([-1.8, 2.45, 0], [1.8, 2.45, 0], 0.045, STEELD, g);
  });
const plan = ctex(
  canvas(1024, 600, (c, w, h) => {
    c.fillStyle = '#2b5b94';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.14)';
    for (let i = 0; i < w; i += 32) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, h);
      c.stroke();
    }
    for (let i = 0; i < h; i += 32) {
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(w, i);
      c.stroke();
    }
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    c.strokeRect(24, 24, w - 48, h - 48);
    c.beginPath();
    c.moveTo(130, 230);
    c.lineTo(180, 340);
    c.lineTo(760, 340);
    c.quadraticCurveTo(860, 310, 900, 210);
    c.lineTo(130, 230);
    c.moveTo(330, 222);
    c.lineTo(330, 160);
    c.lineTo(620, 160);
    c.lineTo(640, 218);
    c.moveTo(420, 160);
    c.lineTo(400, 95);
    c.lineTo(560, 95);
    c.lineTo(545, 160);
    c.moveTo(480, 95);
    c.lineTo(480, 45);
    c.stroke();
    c.beginPath();
    c.ellipse(500, 460, 370, 75, 0, 0, 7);
    c.moveTo(130, 460);
    c.lineTo(870, 460);
    c.stroke();
    c.font = '700 30px Arial';
    c.fillStyle = '#fff';
    c.fillText('HARBOUR TUG', 700, 560);
  }),
);
const table = (x, z, ry) =>
  at(x, z, ry, (g) => {
    for (const a of [-1.3, 1.3]) {
      bxm(0.1, 1.1, 1.1, a, 0.55, 0, WOODD, g);
    }
    const t = rb(3.2, 0.1, 1.7, 0, 1.15, 0, WOOD, g, 0.03);
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 1.45).rotateX(-Math.PI / 2).translate(0, 1.215, 0),
      new THREE.MeshStandardMaterial({ map: plan, roughness: 0.8 }),
    );
    p.receiveShadow = true;
    g.add(p);
    for (let i = 0; i < 3; i++)
      add(
        cyl(0.06, 0.06, 1.3, 0, 0, 0, 10)
          .rotateZ(1.57)
          .translate(-0.3 + i * 0.1, 1.27 + i * 0.02, -0.72),
        WHT,
        g,
      );
    cy(0.09, 0.08, 0.2, 1.3, 1.32, 0.6, WHT, g);
  });
const saw = (x, z, ry) =>
  at(x, z, ry, (g) => {
    for (const a of [-1.1, 1.1]) {
      for (const b of [-1, 1]) add(beam(V(a, 1, 0), V(a + 0.1 * b, 0, 0.5 * b), 0.09, 0.09), WOODD, g);
      bxm(0.14, 0.14, 1.1, a, 1.0, 0, WOODD, g);
    }
    for (let i = 0; i < 3; i++) bxm(3.6, 0.09, 0.26, 0, 1.12, -0.32 + i * 0.31, WOOD, g);
  });
const plates = (x, z, ry) =>
  at(x, z, ry, (g) => {
    for (const a of [-1.4, 1.4]) bxm(0.2, 0.2, 2, a, 0.1, 0, WOODD, g);
    for (let i = 0; i < 7; i++)
      bxm(
        4 - 0.1 * (i % 3),
        0.07,
        2 - 0.08 * (i % 2),
        0.05 * (i % 3),
        0.24 + i * 0.08,
        0,
        i % 2 ? MT('#6d7478', 0.5, 0.5) : MT('#7c5a48', 0.75, 0.2),
        g,
      );
  });
const pipes = (x, z, ry) =>
  at(x, z, ry, (g) => {
    for (const a of [-1.6, 1.6]) {
      bxm(0.16, 1.3, 0.16, a, 0.65, -0.75, YEL, g);
      bxm(0.16, 1.3, 0.16, a, 0.65, 0.75, YEL, g);
      bxm(0.16, 0.14, 1.6, a, 0.12, 0, YEL, g);
    }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4 - (j % 2); i++)
        add(
          new THREE.CylinderGeometry(0.18, 0.18, 5, 16)
            .rotateZ(1.57)
            .translate(0, 0.38 + j * 0.31, -0.54 + i * 0.36 + (j % 2) * 0.18),
          j % 2 ? GAL : MT('#a1583b', 0.6, 0.2),
          g,
        );
  });

into('hall', () => {
  for (const [x, n] of [
    [13.4, 3],
    [18.4, 3],
    [33.0, 3],
    [38, 3],
  ])
    rack(x, 1.5, 0, n);
  bench(24.0, 1.8, 0);
  bench(28.2, 1.8, 0, RED_);
  cart(42.6, 2.4, 0.1);
  for (const [x, z, m] of [
    [44.4, 2.2, BLU],
    [45, 3.2, RED_],
    [44.0, 3.5, BLU],
    [9.7, 1.6, GRN],
    [10.5, 1.4, BLU],
    [9.5, 31.8, BLU],
    [10.4, 32, RED_],
  ]) {
    cy(0.42, 0.42, 1.2, x, 0.6, z, m);
    for (const y of [0.4, 0.8])
      add(new THREE.TorusGeometry(0.42, 0.03, 6, 24).rotateX(1.57).translate(x, y, z), m);
  }
  for (const [x, z] of [
    [8.5, 25.2],
    [39.6, 25.2],
    [39.6, 8.2],
    [8.5, 8.2],
    [24, 25.4],
  ]) {
    add(new THREE.ConeGeometry(0.22, 0.75, 18).translate(x, 0.42, z), ORG);
    bxm(0.5, 0.06, 0.5, x, 0.03, z, ORG);
    cy(0.12, 0.155, 0.14, x, 0.45, z, WHT);
  }
  plates(43.6, 7.6, Math.PI / 2);
  rack(44.8, 12.0, -Math.PI / 2, 2, 4);
  cart(36.6, 31.6, Math.PI - 0.2);
  cart(14.9, 31.8, Math.PI, BLU);
  for (const [a, c] of [
    [
      [
        [22.4, 0.05, 20.6],
        [21.4, 0.05, 21.7],
        [19.6, 0.05, 22.4],
        [18.4, 0.05, 21.6],
      ],
      BLK,
    ],
    [
      [
        [35.4, 0.05, 24.8],
        [33.4, 0.05, 25.2],
        [31, 0.05, 24.9],
        [30, 2, 24.5],
        [29.4, 4.3, 24.0],
      ],
      RED_,
    ],
    [
      [
        [30.8, 0.05, 2.8],
        [31.5, 0.05, 5.5],
        [29, 0.05, 7.4],
        [28, 0.05, 9.8],
      ],
      YEL,
    ],
  ])
    add(
      pipe(
        a.map((p) => V(...p)),
        0.05,
        8,
        false,
        60,
      ),
      c,
    );
  // ── scaffold along the near side of the bow and gangway tower at the stern ──
  const scaff = (x0, x1, z, w, levels, rail = 1) => {
    const g = new THREE.Group();
    scene.add(g);
    const n = Math.round((x1 - x0) / 2.4),
      top = levels.at(-1) + 1.15;
    for (let i = 0; i <= n; i++)
      for (const q of [0, w])
        tb([lerp(x0, x1, i / n), 0, z + q], [lerp(x0, x1, i / n), top, z + q], 0.055, GAL, g);
    for (const y of levels) {
      bxm(x1 - x0 + 0.2, 0.09, w + 0.1, (x0 + x1) / 2, y, z + w / 2, WOOD, g);
      for (const q of [0.55, 1.05])
        for (const s of [0, w]) if (s || rail) tb([x0, y + q, z + s], [x1, y + q, z + s], 0.035, YEL, g);
      for (const s of [0, w]) tb([x0, y - 0.1, z + s], [x1, y - 0.1, z + s], 0.045, GAL, g);
    }
    for (let i = 0; i < n; i += 2)
      tb([lerp(x0, x1, i / n), 0, z + w], [lerp(x0, x1, (i + 1) / n), levels[0], z + w], 0.035, GAL, g);
  };
  scaff(27.2, 34.4, 22.9, 1.4, [4.2], 0);
  // stair tower to the deck
  {
    const x0 = 14.6;
    for (let f = 0; f < 1; f++) {
      const a = V(18.3, 7.9, 24.4),
        b = V(10.6, 0.1, 24.4);
      const n = 26;
      for (const s of [-0.55, 0.55]) {
        add(beam(a.clone().add(V(0, 0, s)), b.clone().add(V(0, 0, s)), 0.09, 0.28), YEL);
        tb([a.x, a.y + 1.05, a.z + s], [b.x, b.y + 1.05, b.z + s], 0.04, YEL);
        for (let i = 0; i <= 5; i++) {
          const p = a.clone().lerp(b, i / 5);
          tb([p.x, p.y, p.z + s], [p.x, p.y + 1.05, p.z + s], 0.035, YEL);
        }
      }
      for (let i = 1; i < n; i++) {
        const p = a.clone().lerp(b, i / n);
        bxm(0.32, 0.05, 1.05, p.x, p.y, p.z, GAL);
      }
    }
    bxm(1.8, 0.12, 2.9, 19.1, 7.9, 23.6, GAL);
    for (const [x, z] of [
      [18.3, 24.9],
      [19.9, 24.9],
    ])
      bxm(0.14, 7.9, 0.14, x, 3.95, z, YEL);
    for (const y of [8.5, 9]) tb([18.3, y, 25], [20, y, 25], 0.035, YEL);
    tb([20, 7.9, 25], [20, 9, 25], 0.04, YEL);
    tb([20, 9, 25], [20, 9, 23.4], 0.035, YEL);
  }

  // stair to the hull scaffold, on its right end
  {
    const a = V(34.5, 4.25, 23.6),
      b = V(38.6, 0.1, 23.6),
      n = 14;
    for (const s of [-0.5, 0.5]) {
      add(beam(a.clone().add(V(0, 0, s)), b.clone().add(V(0, 0, s)), 0.08, 0.24), YEL);
      tb([a.x, a.y + 1.05, a.z + s], [b.x, b.y + 1.05, b.z + s], 0.04, YEL);
      for (let i = 0; i <= 3; i++) {
        const p = a.clone().lerp(b, i / 3);
        tb([p.x, p.y, p.z + s], [p.x, p.y + 1.05, p.z + s], 0.035, YEL);
      }
    }
    for (let i = 1; i < n; i++) {
      const p = a.clone().lerp(b, i / n);
      bxm(0.32, 0.05, 0.95, p.x, p.y, p.z, GAL);
    }
  }
  weldset(18.2, 21.0, 0.5);
  weldset(35.6, 25.6, -0.4);
  weldset(6.6, 19.0, 1.2);
  screen(8.9, 17.6, 0);
  screen(43.2, 12.2, -1.35);
});
into('door', () => {
  bxm(2.7, 4.85, 0.14, 0, 2.43, 0, BLU);
  for (const y of [0.8, 1.7, 2.6, 3.5, 4.3]) bxm(2.6, 0.07, 0.2, 0, y, 0, MT('#275793', 0.5));
  bxm(0.9, 0.8, 0.18, 0.6, 3.3, 0, MT('#cfe6ef', 0.2));
  bxm(0.1, 0.6, 0.26, -1.1, 2.2, 0, GAL);
});
into('lamps', () => {
  const e = new THREE.MeshStandardMaterial({ color: '#ffd79a', emissive: '#ffcf8a', emissiveIntensity: 1 });
  for (const [x, z] of LAMPS) {
    const d = add(new THREE.CircleGeometry(0.68, 24).rotateX(Math.PI / 2), e, scene, false);
    d.position.set(x, 15.29, z);
  }
});
into('hall', () => {
  for (const [x, z] of LAMPS) {
    cy(0.2, 0.75, 0.6, x, 15.6, z, STEELD, scene, 24);
    tb([x, 15.9, z], [x, H - 1.9, z], 0.03, BLK);
  }
});
// ── the yard outside: quay, water edge, containers, bollards ──
into('yard', () => {
  const Y = -1.3,
    q = MT('#8d8c86', 0.95);
  bxm(W + 34, 0.6, D + 26, W / 2, Y - 0.31, D / 2 - 2, q);
  for (let i = 0; i < 10; i++) bxm(0.06, 0.02, D + 26, -17 + i * 8.9, Y, D / 2 - 2, MT('#6f6e69', 0.95));
  for (let i = 0; i < 14; i++) cy(0.3, 0.36, 0.7, -14 + i * 5.6, Y + 0.35, D + 9.4, BLK);
  bxm(W + 34, 0.28, 0.5, W / 2, Y + 0.05, D + 10.6, YEL);
  const box_ = (x, z, l, c, y = 0, r = 0) =>
    at(x, z, r, (g) => {
      g.position.y = Y + y;
      rb(6.1, 2.6, 2.44, 0, 1.3, 0, c, g, 0.05);
      for (let i = 0; i < 20; i++)
        for (const s of [-1, 1]) bxm(0.13, 2.3, 0.05, -2.85 + i * 0.3, 1.3, s * 1.235, c, g);
    });
  box_(W + 9, 4, 0, BLU, 0, Math.PI / 2);
  box_(W + 9, 4, 0, ORG, 2.62, Math.PI / 2);
  box_(W + 12, 4, 0, GRN, 0, Math.PI / 2);
  box_(W + 9, 11.5, 0, RED_, 0, Math.PI / 2);
  box_(-9, 29, 0, GRN, 0, Math.PI / 2);
  box_(-9, 29, 0, YEL, 2.62, Math.PI / 2);
  box_(-9, 36.5, 0, BLU, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++)
    bxm(
      8 - 0.3 * i,
      0.16,
      2.4,
      W + 9.5,
      Y + 0.2 + i * 0.2,
      20 + (i % 2) * 0.1,
      i % 2 ? GAL : MT('#7c5a48', 0.75, 0.2),
    );
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3 - (i > 1); j++)
      add(
        new THREE.CylinderGeometry(0.5, 0.5, 7, 20, 1, true).translate(
          W + 7 + i * 1.05,
          Y + 0.5 + j * 0.0,
          31.5,
        ),
        MT('#8d6236', 0.7, 0, { side: THREE.DoubleSide }),
      );
  const w = add(
    new THREE.PlaneGeometry(160, 40).rotateX(-Math.PI / 2).translate(W / 2, Y - 1.6, D + 31),
    MT('#2f5a66', 0.18, 0.1),
    scene,
    false,
  );
  bxm(W + 34, 2.2, 0.3, W / 2, Y - 1.3, D + 11, MT('#5f5e5a', 0.95));
  for (const [x, z] of [
    [-5, D + 3],
    [W + 6, D + 3],
  ]) {
    cy(0.12, 0.16, 8, x, Y + 4, z, STEELD);
    bxm(1.6, 0.16, 0.5, x + 0.5, Y + 8, z, STEELD);
  }
});
// ── workstations: the worker stands at +z (about 1.3) and looks to −z ──
const S = (n, f) => into('st_' + n, () => f(scene));
S('carpentry', () => {
  bench(0, 0, 0, GRN, 0);
  for (let i = 0; i < 3; i++) bxm(2.2, 0.08, 0.24, -0.2, 1.25 + i * 0.085, -0.25 + i * 0.05, WOOD);
  rb(0.3, 0.2, 0.5, -1.2, 1.75, 0.1, ORG);
});
S('drill', () => {
  bench(0, 0, 0, BLU, 0);
  rb(0.7, 0.14, 0.8, 0.1, 1.27, 0, STEELD);
  cy(0.09, 0.09, 1.7, 0.1, 2.05, -0.25, GAL);
  rb(0.5, 0.6, 0.85, 0.1, 2.65, 0, GRN);
  cy(0.05, 0.03, 0.5, 0.1, 2.1, 0.18, GAL);
  rb(0.5, 0.1, 0.4, 0.1, 1.4, 0.15, GAL);
  for (const a of [0, 2.1, 4.2])
    tb([0.36, 2.5, 0.1], [0.36, 2.5 + 0.4 * Math.cos(a), 0.1 + 0.4 * Math.sin(a)], 0.025, BLK);
});
S('engine', () => {
  rb(3.6, 0.25, 1.5, 0, 0.2, 0, BLK);
  rb(2.6, 1.1, 1.0, 0, 0.95, 0, GREY, scene, 0.1);
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      rb(0.34, 0.4, 0.4, -1.0 + i * 0.4, 1.6, s * 0.3, MT('#4f7f8c', 0.5, 0.1), scene, 0.05);
  add(
    pipe([V(-1.2, 1.9, 0), V(0, 2.05, 0), V(1.4, 1.9, 0), V(1.6, 1.3, 0)], 0.13, 10),
    MT('#9a6a4a', 0.5, 0.5),
  );
  cy(0.6, 0.6, 0.22, 0, 0, 0, GAL, scene, 30).geometry.rotateZ(1.57).translate(-1.45, 0.95, 0);
  rb(0.6, 0.6, 0.6, 1.6, 0.7, 0, YEL);
});
S('propeller', () => {
  const b_ = MT('#c8993c', 0.28, 0.95);
  bxm(2, 0.25, 1.4, 0, 0.13, 0, WOODD);
  for (let k = 0; k < 4; k++) {
    const b = add(new THREE.SphereGeometry(1, 20, 14).scale(0.42, 0.95, 0.09), b_);
    b.position.set(Math.sin(k * 1.571 + 0.5) * 0.95, 1.75 + Math.cos(k * 1.571 + 0.5) * 0.95, 0);
    b.rotation.order = 'ZYX';
    b.rotation.set(0, 0.5, -(k * 1.571 + 0.5));
  }
  add(new THREE.CylinderGeometry(0.3, 0.36, 0.6, 24).rotateX(1.57), b_).position.y = 1.75;
  for (const s of [-1, 1]) add(beam(V(s * 0.8, 0.2, 0), V(s * 0.2, 1.5, 0), 0.16, 0.16), STEELD);
});
S('weldtable', () => {
  for (const a of [-1.1, 1.1]) for (const b of [-0.45, 0.45]) bxm(0.12, 1.05, 0.12, a, 0.52, b, STEELD);
  bxm(2.6, 0.12, 1.2, 0, 1.08, 0, GREY);
  const m = MT('#7d3a33', 0.7);
  bxm(1.7, 0.08, 0.7, -0.1, 1.18, 0, m);
  bxm(1.6, 0.5, 0.08, -0.1, 1.45, 0, m);
  bxm(0.08, 0.5, 0.6, 0.3, 1.45, 0, m);
  rb(0.3, 0.2, 0.3, 1.05, 1.24, 0.3, YEL);
});
S('plate', () => {
  for (const a of [-1.3, 0, 1.3]) bxm(0.14, 0.95, 1.5, a, 0.47, 0, STEELD);
  for (let i = 0; i < 9; i++) bxm(3.2, 0.12, 0.05, 0, 0.98, -0.7 + i * 0.175, STEELD);
  bxm(3.0, 0.08, 1.5, 0, 1.08, 0, MT('#6d7478', 0.5, 0.5));
  rb(0.5, 0.3, 0.35, 0.1, 1.3, 0.1, YEL);
});
S('hullkit', () => {
  rb(0.7, 0.4, 0.45, 1.3, 0.2, 0.9, RED_);
  bxm(0.5, 0.05, 0.08, 1.3, 0.44, 0.9, GAL);
});
S('deckkit', () => {
  rb(0.55, 0.35, 0.35, 0.9, 0.18, 0.3, RED_);
  bxm(0.4, 0.05, 0.07, 0.9, 0.38, 0.3, GAL);
  cy(0.16, 0.14, 0.32, -0.8, 0.16, 0.3, WHT);
});
S('winch', () => {
  rb(1.7, 0.2, 0.9, 0, 0.1, 0, STEELD);
  for (const s of [-1, 1])
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 28).rotateZ(1.57), GRN).position.set(s * 0.6, 0.65, 0);
  add(new THREE.CylinderGeometry(0.34, 0.34, 1.1, 24).rotateZ(1.57), MT('#d8c79a', 0.95)).position.set(
    0,
    0.65,
    0,
  );
  rb(0.4, 0.5, 0.5, 1.0, 0.4, 0, GREY);
});
// role stations, front face to +z
S('drawings', () => table(0, 0, 0));
S('theodolite', () => {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5;
    tb([0, 1.35, 0], [Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62], 0.045, YEL);
  }
  cy(0.16, 0.18, 0.1, 0, 1.4, 0, STEELD);
  rb(0.34, 0.36, 0.3, 0, 1.64, 0, YEL);
  add(new THREE.CylinderGeometry(0.09, 0.11, 0.6, 18).rotateX(1.57), BLK).position.set(0, 1.66, -0.05);
  add(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 18).rotateX(1.57), MT('#7fb6d8', 0.1, 0.2)).position.set(
    0,
    1.66,
    -0.36,
  );
});
S('goodsin', () => {
  for (const a of [-0.75, 0.75]) bxm(0.12, 1.9, 0.12, a, 0.95, -0.3, BLU);
  for (const y of [0.35, 1.1]) bxm(1.7, 0.08, 1, 0, y, 0, GREY);
  rb(0.7, 0.55, 0.7, -0.4, 0.68, 0, WOOD);
  rb(0.55, 0.4, 0.6, 0.42, 0.6, 0, GRN);
  rb(0.6, 0.4, 0.6, 0.3, 1.36, 0, WOODD);
  rb(1.7, 0.5, 0.08, 0, 2.05, -0.3, YEL);
  sign('GOODS IN', 1.6, 0.42, 0, 2.05, -0.2, 0, '#e9ad1c', '#22262a');
});
S('parts', () => {
  for (let i = 0; i < 3; i++) bxm(0.16, 0.14, 1.4, -0.9 + i * 0.9, 0.07, 0, WOODD);
  for (let i = 0; i < 5; i++) bxm(2.2, 0.05, 0.22, 0, 0.17, -0.56 + i * 0.28, WOOD);
  rb(1, 0.8, 0.9, -0.5, 0.6, 0, WOOD);
  rb(0.8, 0.55, 0.8, 0.55, 0.48, 0, BLU);
  rb(0.7, 0.5, 0.6, -0.45, 1.26, 0, GRN);
  cy(0.3, 0.3, 0.18, 0.55, 0.86, 0, GAL);
  cy(0.13, 0.13, 0.5, 0.55, 1.0, 0, GAL);
});
S('plotter', () => {
  bxm(1.9, 0.1, 0.8, 0, 0.95, 0, GREY);
  for (const a of [-0.8, 0.8]) bxm(0.1, 0.9, 0.7, a, 0.45, 0, STEELD);
  rb(1.8, 0.42, 0.6, 0, 1.22, 0, WHT);
  bxm(1.5, 0.03, 0.5, 0, 1.16, 0.4, MT('#2b5b94', 0.7));
  bxm(1.5, 0.5, 0.03, 0, 0.9, 0.62, MT('#2b5b94', 0.7));
  bxm(0.4, 0.03, 0.25, 0.5, 1.45, 0.1, BLK);
  for (let i = 0; i < 4; i++) cy(0.06, 0.06, 0.9, -0.6 + i * 0.17, 0.5, 0, WHT);
});
S('canteen', () => {
  rb(2.7, 1.05, 1.2, 0, 0.55, 0, YEL);
  rb(2.8, 0.1, 1.35, 0, 1.12, 0, WOOD);
  rb(0.75, 0.8, 0.6, -0.75, 1.57, -0.1, RED_);
  bxm(0.5, 0.2, 0.05, -0.75, 1.75, 0.22, BLK);
  cy(0.09, 0.07, 0.16, -0.75, 1.25, 0.3, WHT);
  cy(0.24, 0.26, 0.55, 0.15, 1.44, -0.1, GAL);
  for (let i = 0; i < 4; i++) cy(0.075, 0.06, 0.14, 0.6 + i * 0.17, 1.24, 0.2, [WHT, BLU, WHT, ORG][i]);
  rb(0.6, 0.22, 0.4, 0.85, 1.29, -0.25, WOODD);
  for (const a of [-1.2, 1.2]) for (const z of [-0.6, 0.6]) bxm(0.08, 2.4, 0.08, a, 1.6, z, STEELD);
  for (let i = 0; i < 6; i++) bxm(0.5, 0.06, 1.6, -1.25 + i * 0.5, 2.82, 0, i % 2 ? WHT : BLU);
});
S('cooler', () => {
  rb(0.8, 1.1, 0.65, 0, 0.55, 0, WHT);
  cy(0.27, 0.3, 0.6, 0, 1.42, 0, MT('#8fc9de', 0.15, 0, { transparent: true, opacity: 0.75 }));
  bxm(0.3, 0.2, 0.1, 0, 0.85, 0.34, BLK);
});
S('skip', () => {
  const g = add(
    new THREE.CylinderGeometry(1.05, 0.75, 1.1, 4, 1, true).rotateY(Math.PI / 4),
    MT('#3f7f47', 0.6, 0.1, { side: THREE.DoubleSide }),
  );
  g.position.y = 0.6;
  bxm(1.05, 0.06, 1.05, 0, 0.08, 0, GRN);
  const r = rng(3);
  for (let i = 0; i < 12; i++) {
    const m = bxm(
      0.5 + r() * 0.4,
      0.07,
      0.14,
      (r() - 0.5) * 0.5,
      0.75 + r() * 0.35,
      (r() - 0.5) * 0.5,
      [GAL, STEELD, MT('#7c5a48', 0.75, 0.2)][i % 3],
    );
    m.rotation.set(r(), r() * 3, r() * 0.8);
  }
});
S('hatrack', () => {
  bxm(2.2, 1.9, 0.1, 0, 1.5, -0.25, WOOD);
  for (const y of [1.1, 1.75, 2.3]) bxm(2.1, 0.07, 0.34, 0, y, -0.08, WOODD);
  for (const a of [-1.02, 1.02]) bxm(0.1, 2.4, 0.12, a, 1.2, -0.25, STEELD);
  sign('HARD HATS', 1.7, 0.3, 0, 2.62, -0.2, 0, '#1f4f8f', '#f5f3ea');
});
S('hat', () => {
  const q = MT('#2b7be0', 0.28);
  add(new THREE.SphereGeometry(0.24, 18, 9, 0, 7, 0, 1.57).scale(1, 0.88, 1.05), q);
  add(new THREE.CylinderGeometry(0.27, 0.275, 0.035, 18), q);
});
S('breakbench', () => {
  for (const a of [-1.7, 0, 1.7]) {
    bxm(0.12, 0.62, 0.6, a, 0.31, -0.25, STEELD);
    bxm(0.12, 0.9, 0.08, a, 1.0, -0.58, STEELD);
  }
  for (let i = 0; i < 3; i++) bxm(4.2, 0.08, 0.22, 0, 0.66, -0.02 - i * 0.24, WOOD);
  for (let i = 0; i < 2; i++) bxm(4.2, 0.2, 0.07, 0, 1.05 + i * 0.28, -0.52, WOOD);
  rb(0.5, 0.3, 0.3, 1.9, 0.85, -0.2, BLU);
});
const SKIN = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 });
SKIN.userData.tag = 'skin';
const OV = MT('#2f64b0', 0.8),
  OVD = MT('#26528f', 0.85),
  HAT = MT('#2b7be0', 0.28),
  BOOT = MT('#2b2622', 0.75),
  SOLE = MT('#a07a45', 0.8),
  BELT = MT('#7a4a25', 0.7),
  TAPE = MT('#e9ecd8', 0.35, 0, { emissive: '#dfe6b0', emissiveIntensity: 0.18 }),
  GLOVE = MT('#d8b06a', 0.8);

const LS = 0.86,
  WK = (n, sy, f) =>
    into('w_' + n, () => {
      const g = new THREE.Group();
      g.scale.y = sy;
      scene.add(g);
      const p = scene;
      scene = g;
      f(g);
      scene = p;
    });
WK('thigh', LS, (g) => rb(0.29, 0.56, 0.32, 0, -0.25, 0, OV, g, 0.11));
WK('shin', LS, (g) => {
  rb(0.27, 0.5, 0.29, 0, -0.2, 0, OV, g, 0.1);
  rb(0.285, 0.07, 0.305, 0, -0.2, 0, TAPE, g, 0.03);
  rb(0.3, 0.22, 0.46, 0, -0.38, 0.07, BOOT, g, 0.09);
  rb(0.31, 0.06, 0.48, 0, -0.46, 0.07, SOLE, g, 0.025);
});
WK('trunk', 1.07, (t) => {
  rb(0.74, 0.92, 0.5, 0, 0.48, 0, OV, t, 0.17);
  rb(0.76, 0.075, 0.52, 0, 0.42, 0, TAPE, t, 0.03);
  for (const s of [-0.2, 0.2]) rb(0.075, 0.46, 0.52, s, 0.66, 0, TAPE, t, 0.03);
  rb(0.8, 0.13, 0.56, 0, 0.08, 0, BELT, t, 0.05);
  rb(0.2, 0.26, 0.14, 0.33, -0.03, 0.2, BELT, t, 0.05);
  rb(0.2, 0.22, 0.14, -0.34, -0.02, 0.18, BELT, t, 0.05);
  tb([0.36, 0.02, 0.2], [0.36, 0.22, 0.2], 0.03, YEL, t);
  tb([-0.3, 0.0, 0.2], [-0.3, 0.2, 0.2], 0.025, RED_, t);
  bxm(0.1, 0.09, 0.04, 0, 0.08, 0.29, GAL, t);
  rb(0.24, 0.16, 0.24, 0, 0.98, 0, OVD, t, 0.05);
});
WK('patch', 1, (g) => {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
  m.userData.tag = 'team';
  rb(0.17, 0.12, 0.04, 0.21, 0.86, 0.255, m, g, 0.02);
  rb(0.4, 0.13, 0.04, 0, 0.86, -0.255, m, g, 0.02);
});
WK('upper', 1.05, (g) => {
  rb(0.23, 0.5, 0.25, 0, -0.18, 0, OV, g, 0.1);
});
WK('fore', 1.05, (g) => {
  rb(0.21, 0.42, 0.22, 0, -0.15, 0, OV, g, 0.09);
  rb(0.22, 0.06, 0.23, 0, -0.26, 0, TAPE, g, 0.02);
  rb(0.2, 0.2, 0.21, 0, -0.4, 0, GLOVE, g, 0.08);
});
WK('head', 1, (h) => {
  rb(0.56, 0.54, 0.54, 0, 0, 0, SKIN, h, 0.17);
});
WK('face', 1, (h) => {
  for (const s of [-0.12, 0.12]) add(new THREE.SphereGeometry(0.036, 10, 8).translate(s, 0.0, 0.27), BLK, h);
});
WK('glasses', 1, (h) =>
  rb(0.44, 0.12, 0.05, 0, 0.0, 0.275, MT('#dff0f5', 0.1, 0, { transparent: true, opacity: 0.5 }), h, 0.03),
);
WK('beard', 1, (h) => {
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.9 });
  m.userData.tag = 'hair';
  rb(0.38, 0.15, 0.14, 0, -0.19, 0.21, m, h, 0.05);
});
WK('hair', 1, (h) => {
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.9 });
  m.userData.tag = 'hair';
  rb(0.58, 0.3, 0.3, 0, -0.02, -0.17, m, h, 0.1);
});
WK('hairlong', 1, (h) => {
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.9 });
  m.userData.tag = 'hair';
  rb(0.6, 0.34, 0.32, 0, -0.02, -0.17, m, h, 0.1);
  rb(0.2, 0.5, 0.18, 0, -0.3, -0.34, m, h, 0.08);
});
WK('hat', 1, (h) => {
  add(
    new THREE.SphereGeometry(0.365, 28, 14, 0, 7, 0, 1.57).scale(1, 0.88, 1.05).translate(0, 0.13, 0),
    HAT,
    h,
  );
  add(new THREE.CylinderGeometry(0.4, 0.41, 0.05, 28).scale(1, 1, 1.08).translate(0, 0.14, 0.03), HAT, h);
  rb(0.09, 0.07, 0.6, 0, 0.43, 0, HAT, h, 0.03);
  rb(0.42, 0.05, 0.2, 0, 0.14, 0.4, HAT, h, 0.02);
});
WK('mask', 1, (h) => {
  rb(0.52, 0.54, 0.16, 0, -0.02, 0.31, BLK, h, 0.07);
  bxm(0.32, 0.14, 0.02, 0, 0.05, 0.395, MT('#3e6b46', 0.1, 0.3), h);
});
const TL = (n, f) => into('tool_' + n, () => f([scene, scene]));
TL('torch', () => {
  tb([0, -0.05, 0], [0, -0.28, 0.12], 0.035, BLK);
});
TL('hammer', () => {
  tb([0, 0.05, 0], [0, -0.1, 0.45], 0.03, WOOD);
  rb(0.12, 0.12, 0.3, 0, -0.1, 0.5, GAL, scene, 0.03);
});
TL('drill', () => {
  rb(0.14, 0.2, 0.36, 0, -0.12, 0.1, YEL, scene, 0.05);
  tb([0, -0.1, 0.25], [0, -0.1, 0.55], 0.025, GAL);
});
TL('grinder', () => {
  rb(0.15, 0.16, 0.42, 0, -0.12, 0.08, ORG, scene, 0.05);
  add(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 20), GAL).position.set(0, -0.22, 0.3);
});
TL('wrench', () => {
  tb([0, -0.02, -0.1], [0, -0.1, 0.62], 0.035, GAL);
  rb(0.16, 0.07, 0.17, 0, -0.1, 0.66, GAL, scene, 0.03);
});
TL('clipboard', () => {
  rb(0.44, 0.03, 0.56, 0.14, -0.1, 0.1, WOOD, scene, 0.01);
  bxm(0.38, 0.015, 0.48, 0.14, -0.075, 0.1, WHT);
});
TL('tape', () => {
  rb(0.16, 0.16, 0.1, 0, -0.1, 0, YEL, scene, 0.04);
  bxm(0.03, 0.9, 0.01, 0, 0.35, 0.04, YEL);
});
TL('brush', () => {
  tb([0, 0.05, 0], [0, -0.12, 0.4], 0.025, WOOD);
  rb(0.2, 0.06, 0.16, 0, -0.15, 0.47, WHT, scene, 0.02);
});
