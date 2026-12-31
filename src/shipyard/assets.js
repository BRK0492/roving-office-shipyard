// The baked shipyard models: one compressed binary with named roots, in a full and a
// lighter version for phones. Built by the bake script in the shipyard-preview folder.
import * as THREE from 'three';

const asked = new URLSearchParams(window.location.search).get('lite');
export const LITE = asked != null
  ? asked !== '0'
  : window.matchMedia?.('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600;

const DIR = '/assets/shipyard/';
const name = LITE ? 'lite' : 'full';

async function ok(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`shipyard model ${url}: ${res.status}`);
  return res;
}

async function unpack(res) {
  const raw = await res.arrayBuffer();
  const head = new Uint8Array(raw, 0, 2);
  // Some servers already undo the compression on the way here.
  if (head[0] !== 0x1f || head[1] !== 0x8b) return raw;
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

const [manifest, bin] = await Promise.all([
  ok(`${DIR}${name}.json`).then((r) => r.json()),
  ok(`${DIR}${name}.bin.gz`).then(unpack),
]);

const loader = new THREE.TextureLoader();
const textures = manifest.imgs.map((file) => {
  const t = loader.load(DIR + file);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = LITE ? 4 : 8;
  t.__shared = true;
  return t;
});

const materials = manifest.mats.map((s) => {
  const common = {
    vertexColors: true,
    side: s.s ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!s.t,
    opacity: s.o,
    depthWrite: !(s.t && s.x < 0),
  };
  if (s.x >= 0) {
    common.map = textures[s.x];
    if (s.w) textures[s.x].wrapS = textures[s.x].wrapT = THREE.RepeatWrapping;
  }
  if (s.d) Object.assign(common, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = s.e
    ? new THREE.MeshBasicMaterial(common)
    : new THREE.MeshStandardMaterial({ ...common, roughness: s.r, metalness: s.m });
  m.userData.shared = true;
  m.userData.tag = s.g || null;
  return m;
});

const geometries = new Map();
function geometryOf(root, i, l) {
  const key = `${root}/${i}`;
  let g = geometries.get(key);
  if (g) return g;
  g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bin, l.p, l.n * 4), 4, true));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, l.r, l.n * 4), 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(bin, l.c, l.n * 4), 4, true));
  if (l.u >= 0) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, l.u, l.n * 2), 2));
  g.setIndex(new THREE.BufferAttribute(new (l.w === 2 ? Uint16Array : Uint32Array)(bin, l.i, l.k), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.sqrt(3));
  g.userData.shared = true;
  geometries.set(key, g);
  return g;
}

/** A fresh group of meshes for one baked root; geometry and materials are shared. */
export function model(root, { cast = true, receive = true } = {}) {
  const parts = manifest.roots[root];
  if (!parts) throw new Error(`no shipyard model called ${root}`);
  const group = new THREE.Group();
  group.name = `yard:${root}`;
  parts.forEach((l, i) => {
    const mesh = new THREE.Mesh(geometryOf(root, i, l), materials[l.m]);
    mesh.position.fromArray(l.e);
    mesh.scale.setScalar(l.z);
    const s = manifest.mats[l.m];
    mesh.castShadow = cast && !!s.c && !s.t && !s.e;
    mesh.receiveShadow = receive && !s.e;
    group.add(mesh);
  });
  return group;
}

/** Give the parts of a model with this tag their own colour. */
export function tint(group, tag, colour) {
  let own = null;
  group.traverse((o) => {
    if (o.material?.userData.tag !== tag) return;
    if (!own) {
      own = o.material.clone();
      own.userData = { tag, own: true };
    }
    o.material = own;
  });
  own?.color.setHex(colour);
  return own;
}
