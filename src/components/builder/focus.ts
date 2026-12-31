/** Fokussiert nach dem nächsten Rendern. Fehlt das Ziel, geht der Fokus zur Teileliste. */
export const focusLater = (id: string) =>
  requestAnimationFrame(() => (document.getElementById(id) ?? document.getElementById("parts-title"))?.focus());
