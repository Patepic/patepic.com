/** ◀ year ▶ picker. The arrows grey out at the earliest and latest year. `years` may be in any order. */
export function YearPicker({ year, years, onChange, label = "Year" }) {
  const sorted = [...years].sort((a, b) => a - b);
  const i = sorted.indexOf(year);
  const prev = i > 0 ? sorted[i - 1] : null;
  const next = i >= 0 && i < sorted.length - 1 ? sorted[i + 1] : null;
  return (
    <div className="v3-ypick" role="group" aria-label={label}>
      <button type="button" className="v3-yarrow" onClick={() => prev && onChange(prev)} disabled={!prev} aria-label={prev ? `Show ${prev}` : "No earlier year"}>◀</button>
      <span key={year} className="v3-year logo-type flipin" aria-live="polite">{year}</span>
      <button type="button" className="v3-yarrow" onClick={() => next && onChange(next)} disabled={!next} aria-label={next ? `Show ${next}` : "No later year"}>▶</button>
    </div>
  );
}
