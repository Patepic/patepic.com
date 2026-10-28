import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Plus, X as XIcon } from "lucide-react";
import { YearPicker } from "@/components/v3/YearPicker";
import { AWARDS_START_YEAR, buildYearRange, defaultYearInGamingYear } from "@/lib/year";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useUnsavedWarning } from "./useUnsavedWarning";
import { adminFetchYearInGaming, adminSaveYearInGaming, errorMessage } from "./api";

const HIGHLIGHTS = [
  { key: "moments", label: "Favorite moments" },
  { key: "changed", label: "How my gaming changed" },
  { key: "surprises", label: "Biggest surprises" },
  { key: "disappointments", label: "Biggest disappointments" },
  { key: "nextYear", label: "What I want to play next" },
];

const STAMPS = [["met", "Met"], ["partly", "Partly"], ["missed", "Missed"]];

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** A Markdown box with a small GitHub-style Write | Preview switch. */
function MarkdownBox({ label, value, onChange, rows = 4 }) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="v3-mdb">
      <div className="v3-mdh">
        <span className="v3-alabel !m-0">{label}</span>
        <span className="v3-wp" role="group" aria-label={`${label}: write or preview`}>
          <button type="button" aria-pressed={!preview} className={preview ? undefined : "is-on"} onClick={() => setPreview(false)}>Write</button>
          <button type="button" aria-pressed={preview} className={preview ? "is-on" : undefined} onClick={() => setPreview(true)}>Preview</button>
        </span>
      </div>
      {preview ? (
        <div className="v3-md-preview is-small v3-md">
          {value.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown> : <p className="v3-empty-note">Empty, so this won't show on the page.</p>}
        </div>
      ) : (
        <textarea className="v3-in v3-code" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
      )}
    </div>
  );
}

const emptyDoc = { highlights: {}, goals: [], previousGoals: [] };

export default function YearInGamingEditor() {
  usePageTitle("Admin · Year in Gaming");
  const years = useMemo(() => buildYearRange(), []);
  const [year, setYear] = useState(() => defaultYearInGamingYear());
  const [doc, setDoc] = useState(emptyDoc);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const saved = useRef("");

  const load = useCallback(async (y) => {
    setLoading(true);
    try {
      const data = await adminFetchYearInGaming(y);
      const next = {
        highlights: Object.fromEntries(HIGHLIGHTS.map(({ key }) => [key, data.highlights?.[key] || ""])),
        goals: data.goals || [],
        previousGoals: data.previousGoals || [],
      };
      setDoc(next);
      saved.current = JSON.stringify(next);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(year); }, [year, load]);

  const dirty = JSON.stringify(doc) !== saved.current;
  useUnsavedWarning(dirty && !saving);
  const changeYear = (y) => {
    if (dirty && !window.confirm("You have unsaved changes for this year. Switch years and lose them?")) return;
    setYear(y);
  };

  const setHighlight = (key, value) => setDoc((d) => ({ ...d, highlights: { ...d.highlights, [key]: value } }));
  const setGoal = (i, text) => setDoc((d) => ({ ...d, goals: d.goals.map((g, j) => (j === i ? { ...g, text } : g)) }));
  const addGoal = () => setDoc((d) => ({ ...d, goals: [...d.goals, { id: newId(), text: "" }] }));
  const removeGoal = (i) => setDoc((d) => ({ ...d, goals: d.goals.filter((_, j) => j !== i) }));
  const setCheck = (i, patch) => setDoc((d) => ({ ...d, previousGoals: d.previousGoals.map((g, j) => (j === i ? { ...g, ...patch } : g)) }));

  const save = async () => {
    setSaving(true);
    try {
      await adminSaveYearInGaming(year, {
        highlights: doc.highlights,
        goals: doc.goals.map(({ id, text }) => ({ id, text })),
        previousGoals: doc.previousGoals.map(({ id, status, note }) => ({ id, status: status || null, note: note || "" })),
      });
      toast.success(`Saved ${year}`);
      await load(year);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-testid="admin-yig">
      <div className="v3-admin-top">
        <h1 className="v3-h logo-type text-left">Year in Gaming</h1>
        <YearPicker year={year} years={years} onChange={changeYear} label="Year to edit" />
        <button type="button" className="v3-btn" onClick={save} disabled={saving || loading || !dirty}>{saving ? "Saving…" : "Save"}</button>
      </div>

      {loading ? (
        <div className="v3-skel h-96 mt-4" aria-label="Loading" />
      ) : (
        <>
          <section className="v3-admin-panel mt-4">
            <h2 className="v3-aph">My year in gaming <small>Markdown. Leave a box empty to hide it.</small></h2>
            <div className="v3-hl5">
              {HIGHLIGHTS.map(({ key, label }) => (
                <MarkdownBox key={`${year}-${key}`} label={label} value={doc.highlights[key]} onChange={(v) => setHighlight(key, v)} />
              ))}
            </div>
          </section>

          {year > AWARDS_START_YEAR && (
            <section className="v3-admin-panel mt-4">
              <h2 className="v3-aph">Did I hit my {year - 1} goals? <small>Your {year - 1} goals are filled in for you.</small></h2>
              {doc.previousGoals.length === 0 ? (
                <p className="v3-empty-note">There were no goals on the {year - 1} page, so this section stays hidden.</p>
              ) : (
                doc.previousGoals.map((g, i) => (
                  <div key={g.id} className="v3-gl">
                    <b>{g.text}</b>
                    <span className="v3-stamps" role="group" aria-label={`How "${g.text}" went`}>
                      {STAMPS.map(([value, text]) => (
                        <button key={value} type="button" aria-pressed={g.status === value} className={`v3-stamp is-${value}${g.status === value ? " is-on" : ""}`}
                          onClick={() => setCheck(i, { status: g.status === value ? null : value })}>
                          {text}
                        </button>
                      ))}
                    </span>
                    <MarkdownBox key={`${year}-note-${g.id}`} label="Note" value={g.note || ""} onChange={(v) => setCheck(i, { note: v })} rows={2} />
                  </div>
                ))
              )}
            </section>
          )}

          <section className="v3-admin-panel mt-4">
            <h2 className="v3-aph">My {year} goals <small>One per row. The {year + 1} page looks back on these.</small></h2>
            {doc.goals.map((g, i) => (
              <span key={g.id} className="flex items-center gap-2 mt-2">
                <span className="font-black w-6 text-right">{i + 1}.</span>
                <input className="v3-in !mt-0" value={g.text} onChange={(e) => setGoal(i, e.target.value)} aria-label={`Goal ${i + 1}`} placeholder="Review 25 games" />
                <button type="button" className="v3-icon-btn" onClick={() => removeGoal(i)} aria-label={`Remove goal ${i + 1}`}><XIcon className="w-4 h-4" /></button>
              </span>
            ))}
            <button type="button" className="v3-add" onClick={addGoal}><Plus className="w-3.5 h-3.5" /> Add goal</button>
          </section>
        </>
      )}
    </div>
  );
}
