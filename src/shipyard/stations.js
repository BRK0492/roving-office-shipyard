// Workstations and shared places. Each keeps the interface the office expects of its
// furniture, so agents use a welding bench exactly as they would have used a desk.
import * as THREE from 'three';
import { group } from '../scene/build.js';
import { movable } from '../scene/movables.js';
import { LITE, model } from './assets.js';
import { PLACE_MODEL } from './plan.js';
import { Sparks } from './sparks.js';

const LIFT = 0.1;   // the floor's top, which the feet stand on

const out = (spec, d) => ({ x: spec.x + Math.sin(spec.facing) * d, z: spec.z + Math.cos(spec.facing) * d });

export function buildWorkstation(spec) {
  const g = group(spec.x, 0, spec.z);
  g.rotation.y = spec.facing;
  if (spec.model) {
    const m = model(`st_${spec.model}`);
    m.position.y = spec.modelY ?? 0;
    g.add(m);
  }
  let sparks = null;
  if (spec.fx) {
    const [kind, x, y, z] = spec.fx;
    sparks = new Sparks(kind, LITE ? 18 : 42);
    sparks.object.position.set(x, y + (spec.seatY ?? 0), z);
    sparks.floor = spec.seatY ? -1.6 : -y + 0.05;
    g.add(sparks.object);
  }

  const seatAt = out(spec, spec.stand);
  const seat = new THREE.Vector3(seatAt.x, spec.seatY ?? 0, seatAt.z);
  const foot = spec.climb ? spec.climb[0][0] : out(spec, spec.reach);
  const handle = {
    id: spec.id,
    kind: 'desk',
    label: spec.label,
    trade: spec.trade,
    standing: true,
    seat,
    approach: new THREE.Vector3(foot.x, 0, foot.z),
    // Up to the work: the shared stair first, then the way along the deck or scaffold.
    climb: spec.climb ? [spec.climb[0], [spec.climb[0].at(-1), ...spec.climb[1], seat]] : null,
    sitRotation: spec.facing + Math.PI,
    chairFacing: spec.facing + Math.PI,
    screenMats: [],
    screenGlows: [],
    working: false,
    mug: false,
    occupiedBy: null,
    raised: 1,
    chairAside: 1,
    postsUntilChange: 0,
    relocate() {},
    setAssignment() {},
    setWorking(on) { this.working = !!on; if (sparks) sparks.on = this.working; },
    update(dt) { sparks?.update(dt); },
    takeStandingTurn: () => true,
    setStanding() {},
    pushChairAside() {},
    setChairFacing() {},
    setMug() {},
  };
  return { obj: g, handle };
}

/** Put the yard's model where the office prop stood; the prop's own workings stay, unseen. */
export function reskin(obj, kind, handles) {
  for (const child of obj.children) child.visible = false;
  obj.add(model(`st_${PLACE_MODEL[kind]}`));
  if (kind === 'mailbox') {
    const crates = [0, 1, 2].map((i) => {
      const c = model('st_parts');
      c.scale.setScalar(0.34);
      c.position.set(-0.55 + i * 0.5, 0.08, 0.75);
      c.visible = false;
      obj.add(c);
      return c;
    });
    const was = handles.mailbox.setWaiting?.bind(handles.mailbox);
    handles.mailbox.setWaiting = (letters = 0, parcels = 0) => {
      was?.(letters, parcels);
      crates.forEach((c, i) => { c.visible = i < letters + parcels; });
    };
  }
  return obj;
}

/** The hat rack is full when nobody is in: everyone who arrives takes a hat. */
export function buildHatRack(spec, handles) {
  const g = group(spec.x, 0, spec.z);
  g.rotation.y = spec.facing;
  g.add(model('st_hatrack'));
  const hats = [];
  for (let row = 0; row < 3; row += 1) {
    for (let i = 0; i < 6; i += 1) {
      const hat = model('st_hat');
      hat.position.set(-0.82 + i * 0.33, [2.34, 1.79, 1.14][row], -0.06);
      hat.scale.setScalar(0.62);
      g.add(hat);
      hats.push(hat);
    }
  }
  handles.coatStand = {
    id: spec.id,
    kind: 'coatStand',
    hooks: hats,
    addCoat() {
      const hat = hats.find((h) => h.visible);
      if (hat) hat.visible = false;
      return hat ?? null;
    },
    removeCoat(hat) { if (hat) hat.visible = true; },
  };
  return movable(g, `station:${spec.id}`, { label: 'Hard hat rack', spec, relocate() {} });
}

export function reskinBench(obj) {
  for (const child of obj.children) child.visible = false;
  const m = model('st_breakbench');
  m.scale.y = 0.72;
  obj.add(m);
  return obj;
}

export { LIFT };
