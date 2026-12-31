// The tug on the dock blocks, read back from tug/ as plain meshes. It was modelled
// elsewhere and is kept here as its finished shape: a full version and a lighter one for
// phones, in the same format as assets/shipyard. To dock another ship, return a group of
// your own from buildTug: metres, bow towards +x, keel about 2.8 above the floor.
import * as THREE from 'three';

const DIR = '/tools/shipyard-models/tug/';

export async function buildTug(lite) {
  const name = lite ? 'lite' : 'full';
  const get = async (file) => {
    const res = await fetch(DIR + file);
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    return res;
  };
  const manifest = await (await get(`${name}.json`)).json();
  const packed = (await get(`${name}.bin.gz`)).body.pipeThrough(new DecompressionStream('gzip'));
  const bin = await new Response(packed).arrayBuffer();
  const maps = await Promise.all(manifest.imgs.map(async (file) => {
    const map = await new THREE.TextureLoader().loadAsync(DIR + file);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }));

  const tug = new THREE.Group();
  for (const part of manifest.roots.tug) {
    const s = manifest.mats[part.m];
    const common = {
      vertexColors: true,
      side: s.s ? THREE.DoubleSide : THREE.FrontSide,
      transparent: !!s.t,
      opacity: s.o,
      polygonOffset: !!s.d,
    };
    if (s.x >= 0) {
      common.map = maps[s.x];
      if (s.w) maps[s.x].wrapS = maps[s.x].wrapT = THREE.RepeatWrapping;
    }
    const material = new THREE.MeshStandardMaterial({ ...common, roughness: s.r, metalness: s.m });
    if (s.e) material.userData.surf = 'glow';

    const three = (Type, at, scale) => {
      const from = new Type(bin, at, part.n * 4);
      const to = new Float32Array(part.n * 3);
      for (let i = 0; i < part.n; i++) for (let a = 0; a < 3; a++) to[i * 3 + a] = from[i * 4 + a] / scale;
      return new THREE.BufferAttribute(to, 3);
    };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', three(Int16Array, part.p, 32767));
    g.setAttribute('normal', three(Int8Array, part.r, 127));
    g.setAttribute('color', three(Uint16Array, part.c, 65535));
    if (part.u >= 0) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, part.u, part.n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(new (part.w === 2 ? Uint16Array : Uint32Array)(bin, part.i, part.k), 1));

    const mesh = new THREE.Mesh(g, material);
    mesh.position.fromArray(part.e);
    mesh.scale.setScalar(part.z);
    mesh.castShadow = !!s.c;
    tug.add(mesh);
  }
  return tug;
}
