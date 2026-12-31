// The hall around the tug: walls, trusses, crane, lamps, the yard outside, and its light.
import * as THREE from 'three';
import { DOOR, ROOM } from '../config.js';
import { LITE, model } from './assets.js';

const LAMPS = LITE
  ? [[14, 4.6], [30, 4.6], [3.1, 19.8], [23, 31.5]]
  : [[11.6, 4.6], [19.2, 4.6], [26.8, 4.6], [34.4, 4.6], [42, 4.6], [3.1, 13.2], [3.1, 26.4], [13, 32], [26, 32], [40, 27]];

function still(group) {
  group.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  return group;
}

/** Materials of these roots are lit from within; give them their own so they can dim. */
function own(group) {
  const mats = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    o.material.userData = { own: true };
    mats.push({ m: o.material, base: o.material.color.clone() });
  });
  return (level) => { for (const { m, base } of mats) m.color.copy(base).multiplyScalar(level); };
}

export function buildYard(scene) {
  const env = new THREE.Group();
  env.name = 'shipyard';
  env.add(still(model('hall')), still(model('tug')), still(model('yard', { cast: false })));
  const glass = still(model('glass', { cast: false, receive: false }));
  const bulbs = still(model('lamps', { cast: false, receive: false }));
  env.add(glass, bulbs);
  const setGlass = own(glass);
  const setBulbs = own(bulbs);

  const trolley = model('trolley');
  trolley.position.set(6.2, 0, 13);
  env.add(trolley);

  // A sliding door that opens when someone comes near.
  const leaf = model('door');
  leaf.position.set(DOOR.x, 0, -0.32);
  env.add(leaf);
  let hold = 0;
  let open = 0;
  const door = {
    requestOpen(seconds = 0.9) { hold = Math.max(hold, seconds); },
    update(dt) {
      hold = Math.max(0, hold - dt);
      open += Math.sign((hold > 0 ? 1 : 0) - open) * Math.min(dt * 1.6, Math.abs((hold > 0 ? 1 : 0) - open));
      leaf.position.x = DOOR.x + 2.75 * open * open * (3 - 2 * open);
    },
  };

  const spots = LAMPS.map(([x, z]) => {
    const s = new THREE.SpotLight(0xffc27a, 1, 34, 0.9, 0.85, 1.5);
    s.position.set(x, 15.2, z);
    s.target.position.set(x < 5 ? x + 1.5 : x, 0, z < 5 ? z + 1.5 : z > 25 && x > 5 ? z - 2.5 : z);
    env.add(s, s.target);
    return s;
  });
  scene.add(env);

  let time = Math.random() * 60;
  return {
    door,
    nightLights: [],
    updateYard(dt, lamps) {
      time += dt;
      // The crane keeps shifting its load: a slow run, a pause, and back.
      const u = (time / 34) % 2;
      const run = Math.min(1, Math.max(0, (u < 1 ? u : 2 - u) * 1.5 - 0.25));
      trolley.position.z = 7 + 15 * run * run * (3 - 2 * run);
      const day = 1 - lamps;
      setGlass(0.1 + 0.95 * day);
      setBulbs(1.5 + 0.7 * lamps);
      const power = (LITE ? 620 : 380) * (0.75 + 0.9 * lamps);
      for (const s of spots) s.intensity = power;
    },
  };
}

/** Warm, always readable: the hall is lit day and night. */
export const YARD_THEME = {
  sky: 0x9fb4bf,
  light: {
    hemi: { sky: 0xdfe8ee, ground: 0x8a6f50, intensity: 0.75 },
    fill: { color: 0xffd9a8, intensity: 0.7, position: [ROOM.W * 0.9, 30, ROOM.D + 24] },
  },
};
