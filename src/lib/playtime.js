/** Hours in a play time like "21h 10m", "3h 49min" or "4h"; null when there isn't one. */
export function playHours(playTime) {
  const text = String(playTime || "");
  const h = text.match(/(\d+(?:\.\d+)?)\s*h/i);
  const m = text.match(/(\d+)\s*m/i);
  if (!h && !m) return null;
  return (h ? parseFloat(h[1]) : 0) + (m ? parseInt(m[1], 10) / 60 : 0);
}
