// Whether this screen is worked with a finger: no keys to name, and nothing to hover over.
// Asked each time rather than once, because a tablet can gain a mouse halfway.
export function onTouchScreen() {
  return globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false;
}
