// The fixed crew: teams that are always in the yard, also when nothing is running.
// The list is a setting of whoever runs the yard (YARD_CREW, see gate/gate.mjs). It comes
// along with the office itself, so only people who are let in get to see the names.

/** One spelling per team: "Performance & Release", "Performance Release Team" are the same. */
export function crewKey(name) {
  return String(name ?? '').toLowerCase()
    .replace(/&/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ').filter((word) => word && word !== 'and' && word !== 'team')
    .join(' ');
}

/** The names from the office's answer, tidied: no blanks, no doubles, at most 24. */
export function crewList(value) {
  const seen = new Set();
  return (Array.isArray(value) ? value : [])
    .map((name) => String(name ?? '').trim().slice(0, 40))
    .filter((name) => crewKey(name) && !seen.has(crewKey(name)) && seen.add(crewKey(name)))
    .slice(0, 24);
}
