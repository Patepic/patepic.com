import { Wand2 } from "lucide-react";
import { findFlags, trimFiller } from "@/lib/writingFlags";

/**
 * The overused phrases in a piece of text, with counts, what to try instead and the sentences they're in, so they can
 * be reworded while editing. Fix filler makes the safe cuts in place; the rest are left to reword.
 */
export function WritingFlags({ text, summary = false, onFix }) {
  const flags = findFlags(text, { summary });
  if (!text?.trim() || !flags.length) return null;
  const fixable = onFix && trimFiller(text) !== text;
  return (
    <div className="writing-flags">
      <div className="writing-flags-head">
        <span>Overused phrases</span>
        {fixable && (
          <button type="button" className="btn is-small" onClick={() => onFix(trimFiller(text))}>
            <Wand2 className="w-4 h-4" aria-hidden="true" />Fix filler
          </button>
        )}
      </div>
      <ul>
        {flags.map((f) => (
          <li key={f.label}>
            <b>{f.label}{f.count > 1 ? ` ×${f.count}` : ""}</b> · {f.tip}
            {f.spots.length > 0 && (
              <ul className="writing-spots">
                {f.spots.map((s) => (
                  <li key={s.from}>{s.before}<mark className="overused">{s.phrase}</mark>{s.after}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
