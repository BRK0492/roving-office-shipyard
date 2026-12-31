// Where everything stands in the hall, in metres. Back wall z = 0, left wall x = 0; the
// tug lies in the middle with its bow towards +x. This plan is fixed.
const P = Math.PI;

/** Solid things that are part of the hall itself: nobody walks through them. */
export const OBSTACLES = [
  [13.2, 13.4, 36.2, 19.6],                      // dock blocks and keel
  [14.6, 12.2, 19.0, 21.2],                      // thrusters
  [11.4, 23.7, 20.2, 25.1],                      // gangway
  [27.2, 22.9, 34.4, 24.4], [34.4, 23.0, 38.2, 24.2], // hull scaffold and its stair
  [4.2, 30.9, 8.2, 32.4],                        // crane leg
  [11.0, 0.6, 40.4, 2.6], [41.9, 1.9, 43.3, 2.9], [43.4, 1.2, 45.6, 4.2], // back wall racks and benches
  [9.2, 0.9, 11.0, 2.1], [8.9, 31.2, 11.0, 32.6], // drums
  [42.4, 5.4, 44.8, 9.8], [43.9, 9.8, 45.6, 14.2], // plate stack, rack
  [35.7, 31.0, 37.5, 32.2], [14.0, 31.2, 15.8, 32.4], // tool carts
  [35.0, 25.1, 36.2, 26.2], [17.6, 20.4, 18.8, 21.6], [6.0, 18.4, 7.2, 19.6], // welding sets
  [7.0, 17.4, 10.8, 17.8], [42.8, 10.2, 43.6, 14.2], // welding screens
  [23.6, 25.1, 24.4, 25.7], [8.1, 24.8, 8.9, 25.6], [39.2, 24.8, 40.0, 25.6], [39.2, 7.8, 40.0, 8.6], [8.1, 7.8, 8.9, 8.6],
];

const GANGWAY = [{ x: 10.0, y: 0, z: 24.4 }, { x: 18.3, y: 7.96, z: 24.4 }, { x: 19.1, y: 7.96, z: 23.7 }, { x: 19.1, y: 8.4, z: 23.0 }, { x: 19.1, y: 7.85, z: 21.6 }];
const SCAFFOLD = [{ x: 39.0, y: 0, z: 23.6 }, { x: 34.5, y: 4.3, z: 23.6 }];

const floor = { hw: 1.7, hd: 0.7, offX: 0, offZ: 0 };
const none = { hw: 0.2, hd: 0.2, offX: 0, offZ: 0 };
const kit = { hw: 0.4, hd: 0.3, offX: 1.3, offZ: 0.9 };

/** The workstations. The worker stands on the local +z side; `stand` metres out. */
export const WORKSTATIONS = [
  { id: 'hull-weld', label: 'Hull welding', trade: 'weldUp', model: 'hullkit', x: 20.6, z: 20.0, facing: 0, stand: 1.2, reach: 2.2, body: kit, fx: ['arc', 0.3, 2.85, 0.6] },
  { id: 'hull-grind', label: 'Hull grinding', trade: 'grindUp', model: 'hullkit', x: 24.4, z: 20.0, facing: 0, stand: 1.2, reach: 2.2, body: kit, fx: ['grind', 0.3, 2.8, 0.6] },
  { id: 'hull-measure', label: 'Hull measuring', trade: 'measureUp', model: 'hullkit', x: 28.4, z: 20.0, facing: 0, stand: 1.2, reach: 2.2, body: kit },
  { id: 'scaffold-weld', label: 'Side welding', trade: 'weld', x: 28.4, z: 22.5, facing: 0, stand: 1.05, seatY: 4.3, body: none, climb: [SCAFFOLD, []], fx: ['arc', 0.2, 1.45, 0.3] },
  { id: 'scaffold-paint', label: 'Hull painting', trade: 'paint', x: 31.0, z: 22.5, facing: 0, stand: 1.0, seatY: 4.3, body: none, climb: [SCAFFOLD, []] },
  { id: 'deck-paint', label: 'Deckhouse painting', trade: 'paint', model: 'deckkit', modelY: 7.62, x: 25.2, z: 19.9, facing: 0, stand: 0.75, seatY: 7.62, body: none, climb: [GANGWAY, [{ x: 22.0, y: 7.68, z: 21.3 }]] },
  { id: 'carpentry', label: 'Carpentry', trade: 'saw', model: 'carpentry', x: 17.6, z: 31.2, facing: P, stand: 1.25, reach: 2.6, body: floor },
  { id: 'drill-press', label: 'Drilling', trade: 'drill', model: 'drill', x: 22.8, z: 31.2, facing: P, stand: 1.2, reach: 2.6, body: floor },
  { id: 'engine', label: 'Engine assembly', trade: 'wrench', model: 'engine', x: 32.8, z: 31.0, facing: P, stand: 1.35, reach: 2.7, body: { ...floor, hw: 1.9, hd: 0.8 } },
  { id: 'propeller', label: 'Propeller polishing', trade: 'grind', model: 'propeller', x: 40.6, z: 19.2, facing: 0, stand: 1.1, reach: 2.4, body: { ...floor, hw: 1.1, hd: 0.7 }, fx: ['grind', 0.2, 1.45, 0.25] },
  { id: 'plate', label: 'Plate cutting', trade: 'grind', model: 'plate', x: 40.0, z: 11.6, facing: 0, stand: 1.3, reach: 2.6, body: { ...floor, hd: 0.8 }, fx: ['grind', 0.2, 1.2, 0.4] },
  { id: 'thruster', label: 'Thruster fitting', trade: 'wrench', model: 'hullkit', x: 13.9, z: 19.2, facing: -P / 2, stand: 1.0, reach: 2.4, body: kit },
  { id: 'bench-weld', label: 'Bench welding', trade: 'weld', model: 'weldtable', x: 8.9, z: 19.6, facing: 0, stand: 1.15, reach: 2.5, body: { ...floor, hw: 1.4 }, fx: ['arc', 0.1, 1.45, 0.35] },
  { id: 'bow-inspect', label: 'Bow inspection', trade: 'inspect', x: 37.0, z: 16.6, facing: P / 2, stand: 1.2, reach: 2.4, body: none },
];

/** Shared places. `facing` points at whoever stands there. */
export const PLACES = [
  ['bookshelf', 'drawings-1', 27.8, 31.1, P],
  ['bookshelf', 'drawings-2', 12.6, 31.1, P],
  ['telescope', 'survey', 39.8, 27.6, 0],
  ['mailbox', 'goods-in', 1.5, 6.4, P / 2],
  ['inbox', 'parts', 1.8, 28.6, P / 2],
  ['printer', 'plotter', 1.4, 10.6, P / 2],
  ['coffee', 'canteen', 43.6, 18.6, 0],
  ['waterCooler', 'cooler', 44.9, 16.6, -P / 2],
  ['bin', 'skip', 43.2, 31.3, P],
  ['coatStand', 'hats', 6.9, 0.9, 0],
];

export const BENCHES = [
  { id: 'bench-1', x: 44.7, z: 23.6, facing: -P / 2 },
  { id: 'bench-2', x: 44.7, z: 28.2, facing: -P / 2 },
];

export const PLACE_MODEL = {
  bookshelf: 'drawings', telescope: 'theodolite', mailbox: 'goodsin', inbox: 'parts',
  printer: 'plotter', coffee: 'canteen', waterCooler: 'cooler', bin: 'skip', coatStand: 'hatrack',
};
export const PLACE_LABEL = {
  bookshelf: 'Drawing table', telescope: 'Survey instrument', mailbox: 'Goods in', inbox: 'Parts pallet',
  printer: 'Plotter', coffee: 'Canteen cart', waterCooler: 'Water cooler', bin: 'Scrap skip', coatStand: 'Hard hat rack',
};

/** Floor that is behind the tug as you see the hall: people take another way if they can. */
export const HIDDEN = [[5, 2, 24, 6], [4, 6, 31, 12], [8, 12, 33, 18], [30, 20, 35, 22.9]];
