// A direct link may carry the access code after a #, as in /office/<keycard>#code=<code>.
// Browsers never send that part to a server. It is taken out of the address bar at once,
// so it does not end up in a copied link or a photo of the screen, and it is used once.
let code = null;
const match = /^#code=(.+)$/.exec(window.location.hash);
if (match) {
  try { code = decodeURIComponent(match[1]).trim() || null; } catch { /* not a code */ }
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
}

/** The code from the link, the first time it is asked for; null after that. */
export function takeCode() {
  const once = code;
  code = null;
  return once;
}

// Opening a direct link in a tab that already shows the yard only changes the #.
window.addEventListener('hashchange', () => {
  if (window.location.hash.startsWith('#code=')) window.location.reload();
});
