// Merges every named root per material and writes one binary file plus a manifest.
import * as THREE from 'three';
import { V } from './helpers.js';
import { LITE, ROOTS } from './yard.js';

(async () => {
  const post = (p, b) => fetch(p, { method: 'POST', body: b });
  const chunks = [];
  let off = 0;
  const put = (a) => {
    const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
      pad = (4 - (u.length % 4)) % 4,
      o = off;
    chunks.push(u);
    if (pad) chunks.push(new Uint8Array(pad));
    off += u.length + pad;
    return o;
  };
  const mats = [],
    imgs = [],
    imgId = new Map(),
    matId = new Map(),
    man = { roots: {}, mats, imgs };
  const q = (v, l) => l.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  const save = async (im, alpha) => {
    if (imgId.has(im)) return imgId.get(im);
    const id = imgs.length,
      M = LITE ? 1024 : 2048,
      k = Math.min(1, M / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * k));
    c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const ty = alpha ? 'image/webp' : 'image/webp';
    const b = await new Promise((r) => c.toBlob(r, ty, 0.86));
    const n = `${LITE ? 'lite' : 'full'}-${id}.webp`;
    imgs.push(n);
    imgId.set(im, id);
    await post('/save/' + n, b);
    return id;
  };
  const blank = (im) => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const x = c.getContext('2d');
      x.drawImage(im, 0, 0, 32, 32);
      const d = x.getImageData(0, 0, 32, 32).data;
      for (let i = 3; i < d.length; i += 4) if (d[i]) return false;
      return true;
    } catch {
      return false;
    }
  };
  const info = {};
  let T = 0;
  for (const [name, root] of Object.entries(ROOTS)) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(),
      B = new Map();
    const ms = [];
    root.traverseVisible((o) => {
      if (o.isMesh && !o.material.isShaderMaterial) ms.push(o);
    });
    for (const o of ms) {
      const m = o.material,
        g = o.geometry,
        P = g.attributes.position,
        N = g.attributes.normal || (g.computeVertexNormals(), g.attributes.normal),
        UV = g.attributes.uv,
        AC = g.attributes.aC,
        CO = m.vertexColors ? g.attributes.color : null;
      if (m.map && blank(m.map.image)) continue;
      const cut = m.transparent && !m.map,
        lit = m.emissive && m.emissive.getHex() && m.emissiveIntensity >= 0.5,
        gl = m.userData.surf === 'glow';
      const sig = {
        r: AC ? 0 : q(m.roughness ?? 0.7, [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]),
        m: q(m.metalness || 0, [0, 0.15, 0.35, 0.6, 0.95]),
        s: m.side === 2 ? 1 : 0,
        t: m.transparent ? 1 : 0,
        o: m.transparent ? +(m.opacity ?? 1).toFixed(2) : 1,
        e: lit || gl ? 1 : 0,
        x: m.map ? await save(m.map.image, m.transparent) : -1,
        w: m.map && m.map.wrapS === THREE.RepeatWrapping ? 1 : 0,
        d: m.polygonOffset ? 1 : 0,
        g: m.userData.tag || '',
        c: o.castShadow ? 1 : 0,
      };
      if (m === undefined) continue;
      const nInst = o.isInstancedMesh ? o.count : 1;
      if (m.map) m.map.updateMatrix();
      const base = m.color || new THREE.Color(1, 1, 1),
        im = new THREE.Matrix4(),
        mw = new THREE.Matrix4(),
        nm = new THREE.Matrix3(),
        v = V(),
        c = new THREE.Color(),
        uvv = new THREE.Vector2();
      for (let k = 0; k < nInst; k++) {
        mw.multiplyMatrices(inv, o.matrixWorld);
        c.copy(base);
        if (o.isInstancedMesh) {
          o.getMatrixAt(k, im);
          mw.multiply(im);
          if (o.instanceColor) {
            const ic = new THREE.Color();
            o.getColorAt(k, ic);
            c.multiply(ic);
          }
        }
        nm.getNormalMatrix(mw);
        const flip = mw.determinant() < 0;
        // painted parts carry their own roughness: split them into roughness groups per triangle
        const idx = g.index ? g.index.array : null,
          cnt = idx ? idx.length : P.count;
        const groups = new Map();
        const kr = (i) => {
          if (!AC) return sig.r;
          const a = AC.getW(i),
            on = a >= 0.5 ? 0.5 : 0;
          return q((a - on) / 0.49, [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]);
        };
        for (let t = 0; t < cnt; t += 3) {
          const a = idx ? idx[t] : t,
            b = idx ? idx[t + 1] : t + 1,
            d = idx ? idx[t + 2] : t + 2,
            r = kr(a);
          (groups.get(r) || groups.set(r, []).get(r)).push(a, flip ? d : b, flip ? b : d);
        }
        for (const [r, ids] of groups) {
          const s2 = { ...sig, r },
            key = JSON.stringify(s2);
          let b = B.get(key);
          if (!b) B.set(key, (b = { s: s2, p: [], n: [], c: [], u: [], i: [] }));
          const remap = new Map();
          for (const i of ids) {
            let j = remap.get(i);
            if (j === undefined) {
              j = b.p.length / 3;
              remap.set(i, j);
              v.fromBufferAttribute(P, i).applyMatrix4(mw);
              b.p.push(v.x, v.y, v.z);
              v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
              b.n.push(v.x, v.y, v.z);
              let cr = c.r,
                cg = c.g,
                cb = c.b;
              if (AC) {
                cr = AC.getX(i) ** 2;
                cg = AC.getY(i) ** 2;
                cb = AC.getZ(i) ** 2;
              } else if (CO) {
                cr *= CO.getX(i);
                cg *= CO.getY(i);
                cb *= CO.getZ(i);
              }
              if (lit && !m.map && !gl) {
                cr = m.emissive.r;
                cg = m.emissive.g;
                cb = m.emissive.b;
              }
              b.c.push(cr, cg, cb);
              if (m.map) {
                uvv.set(UV.getX(i), UV.getY(i)).applyMatrix3(m.map.matrix);
                b.u.push(uvv.x, uvv.y);
              }
            }
            b.i.push(j);
          }
        }
      }
    }
    const list = [];
    for (const b of B.values()) {
      const n = b.p.length / 3,
        lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < b.p.length; i++) {
        const a = i % 3;
        lo[a] = Math.min(lo[a], b.p[i]);
        hi[a] = Math.max(hi[a], b.p[i]);
      }
      const ce = lo.map((l, a) => (l + hi[a]) / 2),
        sc = Math.max(...lo.map((l, a) => (hi[a] - l) / 2), 0.001);
      const p = new Int16Array(n * 4),
        nn = new Int8Array(n * 4),
        cc = new Uint16Array(n * 4);
      for (let i = 0; i < n; i++)
        for (let a = 0; a < 3; a++) {
          p[i * 4 + a] = Math.round(((b.p[i * 3 + a] - ce[a]) / sc) * 32767);
          nn[i * 4 + a] = Math.round(b.n[i * 3 + a] * 127);
          cc[i * 4 + a] = Math.round(Math.min(1, Math.max(0, b.c[i * 3 + a])) * 65535);
        }
      const ix = n < 65536 ? new Uint16Array(b.i) : new Uint32Array(b.i);
      const key = JSON.stringify(b.s);
      let mi = matId.get(key);
      if (mi === undefined) {
        mi = mats.length;
        mats.push(b.s);
        matId.set(key, mi);
      }
      list.push({
        m: mi,
        n,
        k: ix.length,
        w: n < 65536 ? 2 : 4,
        p: put(p),
        r: put(nn),
        c: put(cc),
        u: b.u.length ? put(new Float32Array(b.u)) : -1,
        i: put(ix),
        e: ce.map((x) => +x.toFixed(5)),
        z: sc,
      });
      T += ix.length / 3;
    }
    man.roots[name] = list;
    info[name] = list.length + '/' + Math.round(list.reduce((a, l) => a + l.k / 3, 0));
  }
  const all = new Uint8Array(off);
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.length;
  }
  const gz = await new Response(new Blob([all]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  const N = LITE ? 'lite' : 'full';
  await post(`/save/${N}.bin.gz`, gz);
  await post(`/save/${N}.json`, JSON.stringify(man));
  await post(
    '/done',
    JSON.stringify({
      N,
      tris: T,
      mb: (off / 1e6).toFixed(1),
      gz: (gz.size / 1e6).toFixed(2),
      mats: mats.length,
      imgs: imgs.length,
      info,
    }),
  );
})().catch((e) => fetch('/done', { method: 'POST', body: 'ERR ' + e.stack }));
