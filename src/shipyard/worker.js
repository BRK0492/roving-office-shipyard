// The people of the yard. An agent keeps everything the office gave it (name tag, status
// ring, walking, sitting) and wears a blue hard hat, overalls, tool belt and safety shoes.
import { Agent } from '../agents/Agent.js';
import { pick } from '../dice.js';
import { group, box, put } from '../scene/build.js';
import { COLORS } from '../config.js';
import { model, tint } from './assets.js';

const SKIN = [0xf1c9a5, 0xe8bfa0, 0xe0ac83, 0xd9a577, 0xc68642, 0xb8744a, 0x8d5524, 0x704020];
const HAIR = [0x1e1a17, 0x3a2b20, 0x4a3728, 0x6b4a2f, 0x8a6a4a, 0xc5a882, 0x888888];
const HIP_Y = 0.9;
const THIGH = 0.4;

const wave = (t, speed, by) => Math.sin(t * speed) * by;

/**
 * How each job looks. Angles in radians: `arm` is the shoulder forward (up is about 2.6),
 * `out` the shoulder sideways, `el` the elbow; two values are left and right.
 */
const POSES = {
  weld: { tool: 'torch', mask: true, lean: 0.18, nod: 0.1, arm: [1.0, 1.15], el: [0.6, 0.45], out: [-0.12, -0.12], move: (p, t) => { p.arm[1] += wave(t, 1.3, 0.09); p.arm[0] += wave(t, 1.3, 0.05); } },
  weldUp: { tool: 'torch', mask: true, lean: -0.12, nod: -0.4, arm: [2.35, 2.5], el: [0.25, 0.15], out: [0, 0], move: (p, t) => { p.arm[1] += wave(t, 1.2, 0.07); p.arm[0] += wave(t, 1.2, 0.05); } },
  grindUp: { tool: 'grinder', glasses: true, lean: -0.1, nod: -0.35, arm: [2.3, 2.35], el: [0.35, 0.3], out: [-0.08, -0.08], move: (p, t) => { p.arm[0] += wave(t, 3.2, 0.12); p.arm[1] += wave(t, 3.2, 0.12); } },
  drillUp: { tool: 'drill', glasses: true, lean: -0.08, nod: -0.35, arm: [2.2, 2.4], el: [0.4, 0.2], out: [-0.1, 0], move: (p, t) => { p.arm[1] += wave(t, 30, 0.012) + wave(t, 1.6, 0.05); } },
  measureUp: { tool: 'tape', lean: -0.05, nod: -0.4, arm: [2.1, 2.6], el: [0.3, 0.1], out: [0.1, 0.12], move: (p, t) => { p.arm[1] += wave(t, 0.9, 0.12); p.out[1] += wave(t, 0.7, 0.15); } },
  grind: { tool: 'grinder', glasses: true, lean: 0.25, nod: 0.25, arm: [0.95, 1.0], el: [0.5, 0.45], out: [-0.12, -0.12], move: (p, t) => { p.arm[0] += wave(t, 3, 0.12); p.arm[1] += wave(t, 3, 0.12); } },
  saw: { tool: 'hammer', lean: 0.25, nod: 0.25, arm: [0.8, 1.0], el: [0.5, 0.7], out: [0, 0.05], move: (p, t) => { const k = Math.max(0, Math.sin(t * 7)); p.arm[1] += k * 0.85 - 0.2; p.el[1] += k * 0.5; } },
  drill: { tool: 'drill', glasses: true, lean: 0.12, nod: 0.2, arm: [1.2, 1.3], el: [0.4, 0.4], out: [-0.05, 0.05], move: (p, t) => { p.arm[1] += wave(t, 1.5, 0.12); } },
  wrench: { tool: 'wrench', lean: 0.32, nod: 0.2, arm: [0.9, 1.05], el: [0.4, 0.5], out: [0.05, 0], move: (p, t) => { p.arm[1] += wave(t, 3.4, 0.28); p.lean += wave(t, 3.4, 0.04); } },
  kneelWrench: { tool: 'wrench', kneel: true, lean: 0.3, nod: 0.15, arm: [0.9, 1.1], el: [0.4, 0.4], out: [0, 0], move: (p, t) => { p.arm[1] += wave(t, 3.6, 0.25); } },
  paint: { tool: 'brush', lean: 0.05, nod: -0.1, arm: [0.2, 1.5], el: [0.3, 0.25], out: [0.1, 0], move: (p, t) => { p.arm[1] += wave(t, 2.6, 0.35); p.out[1] += wave(t, 0.8, 0.2); } },
  inspect: { tool: 'clipboard', toolHand: 0, lean: 0.02, nod: -0.2, arm: [0.75, 0.9], el: [1.2, 0.9], out: [-0.1, -0.15], move: (p, t) => { const look = Math.sin(t * 0.7) > 0.1; p.nod = look ? -0.35 : 0.3; p.arm[1] += look ? 0 : wave(t, 9, 0.05); } },
  drawings: { lean: 0.32, nod: 0.3, arm: [0.75, 0.95], el: [0.35, 0.3], out: [0.05, 0], move: (p, t) => { p.arm[1] += wave(t, 1.4, 0.16); p.out[1] += wave(t, 1.1, 0.2); } },
  survey: { lean: 0.42, nod: -0.35, arm: [1.15, 1.2], el: [0.7, 0.7], out: [-0.05, -0.05], move: (p, t) => { p.arm[1] += wave(t, 2, 0.05); } },
};

export class Worker extends Agent {
  _buildBody() {
    const g = group(0, 0, 0);
    this.skin = pick(SKIN);
    const hair = pick(HAIR);
    this.trade = null;
    this.clock = Math.random() * 20;
    this.blend = 0;

    this.hips = [];
    this.knees = [];
    for (const sx of [-0.18, 0.18]) {
      const hip = group(sx, HIP_Y, 0);
      hip.add(model('w_thigh'));
      const knee = group(0, -THIGH, 0);
      knee.add(model('w_shin'));
      hip.add(knee);
      g.add(hip);
      this.hips.push(hip);
      this.knees.push(knee);
    }

    this.trunk = group(0, HIP_Y - 0.02, 0);
    g.add(this.trunk);
    this.torso = model('w_trunk');
    this.trunk.add(this.torso);
    // Everyone wears blue, so a team's own colour is a small badge on chest and back.
    this.patch = model('w_patch', { cast: false });
    this.team = tint(this.patch, 'team', this.color);
    this.trunk.add(this.patch);
    this.shirt = [];

    this.shoulders = [];
    this.elbows = [];
    this.hands = [];
    for (const sx of [-0.47, 0.47]) {
      const shoulder = group(sx, 0.86, 0);
      shoulder.add(model('w_upper'));
      const elbow = group(0, -0.4, 0);
      const fore = model('w_fore');
      elbow.add(fore);
      const hand = group(0, -0.44, 0);
      elbow.add(hand);
      shoulder.add(elbow);
      this.trunk.add(shoulder);
      this.shoulders.push(shoulder);
      this.elbows.push(elbow);
      this.hands.push(hand);
    }

    this.neck = group(0, 1.3, 0.02);
    this.trunk.add(this.neck);
    this.head = model('w_head');
    tint(this.head, 'skin', this.skin);
    this.head.add(model('w_face', { cast: false }));
    this.neck.add(this.head);
    this.hair = group(0, 0, 0);
    const cut = model(pick(['w_hair', 'w_hair', 'w_hairlong']));
    tint(cut, 'hair', hair);
    this.hair.add(cut, model('w_hat'));
    if (Math.random() < 0.3) {
      const beard = model('w_beard', { cast: false });
      tint(beard, 'hair', hair);
      this.hair.add(beard);
    }
    this.neck.add(this.hair);
    this.glasses = model('w_glasses', { cast: false });
    this.mask = model('w_mask');
    this.glasses.visible = false;
    this.mask.visible = false;
    this.neck.add(this.glasses, this.mask);

    this.tools = {};

    // Things carried in both hands, as in the office.
    const load = (y, z) => {
      const at = group(0, y - HIP_Y, z);
      at.visible = false;
      this.trunk.add(at);
      return at;
    };
    this.package = load(1.35, 0.62);
    this.package.add(
      box(0.62, 0.42, 0.5, 0xa9793f, { rough: 0.9 }),
      box(0.66, 0.07, 0.54, 0x7d5630, { rough: 0.9 }),
    );
    this.envelope = load(1.4, 0.6);
    put(this.envelope, box(0.42, 0.03, 0.56, 0x9a6b3c, { rough: 0.85 }), 0, 0);
    put(this.envelope, box(0.36, 0.034, 0.46, COLORS.paper, { rough: 0.85, cast: false }), 0, 0.006, 0.02);
    this.envelope.rotation.x = 0.35;
    this.sheet = load(1.4, 0.6);
    put(this.sheet, box(0.6, 0.02, 0.44, 0x2b5b94, { rough: 0.8 }), 0, 0);
    this.sheet.rotation.x = 0.35;
    this.book = load(1.4, 0.6);
    this.bookCover = box(0.02, 0.02, 0.02, 0x2b5b94, {});
    this.book.add(this.bookCover);
    this.cup = group(0, -0.05, 0.1);
    put(this.cup, box(0.15, 0.2, 0.15, 0xf4f1e8, { rough: 0.8 }), 0, 0);
    this.cupBrew = box(0.12, 0.02, 0.12, 0x3a2418, { rough: 0.5, cast: false });
    this.cupBrew.material = this.cupBrew.material.clone();
    this.cupBrew.position.y = 0.1;
    this.cup.add(this.cupBrew);
    this.cup.rotation.x = 1.5;
    this.cup.visible = false;
    this.hands[1].add(this.cup);

    this.body = g;
    this.root.add(g);
  }

  setColor(color, label = null) {
    super.setColor(color, label);
    if (Number.isFinite(color)) this.team?.color.setHex(color);
  }

  _hold(name, hand = 1) {
    if (this._held === name) return;
    this._held = name;
    for (const tool of Object.values(this.tools)) tool.visible = false;
    if (!name) return;
    if (!this.tools[name]) {
      this.tools[name] = model(`tool_${name}`);
      this.hands[hand].add(this.tools[name]);
    }
    this.tools[name].visible = true;
  }

  /** The working pose to strike now, or null. `flags` is what the current step asks for. */
  _poseFor(flags) {
    if (flags.moving || this.seated || this.seatBlend > 0 || flags.dancing) return null;
    if (flags.reading) return 'drawings';
    if (flags.stooping) return 'survey';
    if (flags.typing) return this.trade ?? 'inspect';
    return null;
  }

  update(dt, flags = {}) {
    this.trunk.rotation.x = 0;
    super.update(dt, flags);
    this.clock += dt;

    const key = this._poseFor(flags);
    const spec = POSES[key];
    if (spec) this.pose = key;
    this.blend = Math.max(0, Math.min(1, this.blend + (spec ? dt : -dt) * 4));
    this._hold(spec?.tool ?? null, spec?.toolHand ?? 1);
    this.mask.visible = !!spec?.mask;
    this.glasses.visible = !!spec?.glasses;

    // What the office animation set, with a relaxed elbow.
    const carrying = this.carrying && this.carrying !== 'cup' && this.carrying !== 'book';
    const bend = flags.drinking ? [0.15, 1.35] : carrying ? [0.75, 0.75] : flags.moving ? [0.45, 0.45] : [0.16, 0.16];
    if (carrying) for (const s of this.shoulders) s.rotation.x = -0.65;
    if (flags.drinking) this.shoulders[1].rotation.x = -0.75 + Math.sin(this.clock * 1.8) * 0.3;
    for (let i = 0; i < 2; i += 1) {
      this.shoulders[i].rotation.z = (i ? 1 : -1) * 0.1;
      this.elbows[i].rotation.x = -bend[i];
    }
    this.neck.rotation.x = 0;

    const at = POSES[this.pose];
    if (!at || this.blend <= 0) return;
    const p = { lean: at.lean, nod: at.nod, arm: [...at.arm], el: [...at.el], out: [...at.out] };
    at.move?.(p, this.clock);
    const k = this.blend * this.blend * (3 - 2 * this.blend);
    const mix = (from, to) => from + (to - from) * k;
    this.trunk.rotation.x = mix(this.trunk.rotation.x, p.lean);
    this.neck.rotation.x = mix(0, p.nod);
    for (let i = 0; i < 2; i += 1) {
      const side = i ? 1 : -1;
      this.shoulders[i].rotation.x = mix(this.shoulders[i].rotation.x, -p.arm[i]);
      this.shoulders[i].rotation.z = mix(this.shoulders[i].rotation.z, side * p.out[i]);
      this.elbows[i].rotation.x = mix(this.elbows[i].rotation.x, -p.el[i]);
    }
    if (at.kneel) {
      this.hips[0].rotation.x = mix(0, -1.45);
      this.knees[0].rotation.x = mix(0, 1.5);
      this.hips[1].rotation.x = mix(0, 0.05);
      this.knees[1].rotation.x = mix(0, 1.5);
      this.body.position.y = mix(0, -0.42);
    }
  }

  dispose() {
    this.root.traverse((o) => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose?.();
      const m = o.material;
      if (!m || m.userData.shared) return;
      if (m.map && !m.map.__shared) m.map.dispose?.();
      m.dispose?.();
    });
  }
}
