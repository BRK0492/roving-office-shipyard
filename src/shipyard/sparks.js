// Welding light and flying sparks. No real lights: a glow, a pool on nearby steel and
// short streaks are enough, and they cost a phone almost nothing.
import * as THREE from 'three';

let glowMap = null;
function glow() {
  if (glowMap) return glowMap;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.14, 'rgba(255,255,255,.9)');
  g.addColorStop(0.38, 'rgba(255,255,255,.28)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  glowMap = new THREE.CanvasTexture(c);
  glowMap.__shared = true;
  return glowMap;
}

const sprite = (colour, size) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow(), color: colour, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  s.scale.setScalar(size);
  return s;
};

export class Sparks {
  constructor(kind, count) {
    this.on = false;
    this.floor = -2;
    this.arc = kind === 'arc';
    this.object = new THREE.Group();
    this.object.visible = false;
    this.core = sprite(this.arc ? 0xbfe4ff : 0xffb85c, this.arc ? 1.7 : 0.7);
    this.halo = sprite(this.arc ? 0x5fa8ff : 0xff8a30, this.arc ? 5.2 : 1.8);
    this.halo.material.depthTest = false;   // its light spills round whoever is welding
    this.object.add(this.core, this.halo);
    this.bits = Array.from({ length: count }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }));
    const g = new THREE.BufferGeometry();
    this.at = new THREE.BufferAttribute(new Float32Array(count * 6), 3).setUsage(THREE.DynamicDrawUsage);
    this.ink = new THREE.BufferAttribute(new Float32Array(count * 6), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.at);
    g.setAttribute('color', this.ink);
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.lines.frustumCulled = false;
    this.object.add(this.lines);
    this.t = Math.random() * 10;
  }

  update(dt) {
    this.t += dt;
    // A welder lays a bead, stops to look, and carries on.
    const burning = this.on && (this.t % 7) < (this.arc ? 5.4 : 5.9);
    const alive = burning || this.bits.some((b) => b.life > 0);
    this.object.visible = alive;
    if (!alive) return;
    const flick = burning ? 0.65 + Math.random() * 0.35 : 0;
    this.core.material.opacity = flick;
    this.halo.material.opacity = flick * 0.6;
    this.bits.forEach((b, i) => {
      if (b.life <= 0 && burning && Math.random() < dt * (this.arc ? 2.2 : 4.5)) {
        b.life = 0.35 + Math.random() * 0.75;
        b.p.set(0, 0, 0);
        const a = Math.random() * Math.PI * 2;
        const s = 0.6 + Math.random() * 1.6;
        b.v.set(Math.cos(a) * s, 0.4 + Math.random() * 1.6, Math.abs(Math.sin(a)) * s * 0.9 + 0.3);
        if (!this.arc) b.v.set((Math.random() - 0.5) * 1.2 + 2.2, 0.6 + Math.random(), (Math.random() - 0.2) * 1.4);
      }
      const o = i * 6;
      if (b.life <= 0) { this.at.array.fill(0, o, o + 6); this.ink.array.fill(0, o, o + 6); return; }
      b.life -= dt;
      b.v.y -= 9 * dt;
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < this.floor) { b.p.y = this.floor; b.v.y *= -0.3; b.v.x *= 0.6; b.v.z *= 0.6; }
      const k = Math.min(1, Math.max(0, b.life * 2.5));
      const tail = 0.045;
      this.at.array.set([b.p.x, b.p.y, b.p.z, b.p.x - b.v.x * tail, b.p.y - b.v.y * tail, b.p.z - b.v.z * tail], o);
      this.ink.array.set([1.9 * k, 1.25 * k, 0.55 * k, 0.9 * k, 0.25 * k, 0], o);
    });
    this.at.needsUpdate = true;
    this.ink.needsUpdate = true;
  }
}
