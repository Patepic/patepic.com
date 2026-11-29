import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Plus, X as XIcon } from "lucide-react";
import { YearPicker } from "@/components/YearPicker";
import { buildYearRange, defaultYearInGamingYear } from "@/lib/year";
import { GOAL_KINDS, goalProgress, goalStatus, goalStretch } from "@/lib/goals";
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

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** A Markdown box with a small GitHub-style Write | Preview switch. */
function MarkdownBox({ label, value, onChange, rows = 4 }) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="mdb">
      <div className="mdh">
        <span className="alabel !m-0">{label}</span>
        <span className="wp" role="group" aria-label={`${label}: write or preview`}>
          <button type="button" aria-pressed={!preview} className={preview ? undefined : "is-on"} onClick={() => setPreview(false)}>Write</button>
          <button type="button" aria-pressed={preview} className={preview ? "is-on" : undefined} onClick={() => setPreview(true)}>Preview</button>
        </span>
      </div>
      {preview ? (
        <div className="md-preview is-small md">
          {value.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown> : <p className="empty-note">Empty, so this won't show on the page.</p>}
        </div>
      ) : (
        <textarea className="in code" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
      )}
    </div>
  );
}

const emptyDoc = { highlights: {}, goals: [] };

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
  const editGoal = (i, change) => setDoc((d) => ({ ...d, goals: d.goals.map((g, j) => (j === i ? change(g) : g)) }));
  const setGoal = (i, text) => editGoal(i, (g) => ({ ...g, text }));
  const addGoal = () => setDoc((d) => ({ ...d, goals: [...d.goals, { id: newId(), kind: "list", text: "", steps: [], target: 3, count: 0, names: [], done: false, note: "" }] }));
  const setField = (i, patch) => editGoal(i, (g) => ({ ...g, ...patch }));
  // counting one up or down keeps a name slot per counted one
  const setCount = (i, count) => editGoal(i, (g) => {
    // a stretch target lets the count keep going past the main one
    const next = Math.max(0, Math.min(Math.max(Number(g.target) || 1, Number(g.stretchTarget) || 0), count));
    const names = (g.names || []).slice(0, next);
    while (names.length < next) names.push("");
    return { ...g, count: next, names };
  });
  const setName = (i, k, name) => editGoal(i, (g) => ({ ...g, names: (g.names || []).map((n, m) => (m === k ? name : n)) }));
  const removeGoal = (i) => setDoc((d) => ({ ...d, goals: d.goals.filter((_, j) => j !== i) }));
  const setStep = (i, k, patch) => editGoal(i, (g) => ({ ...g, steps: (g.steps || []).map((st, m) => (m === k ? { ...st, ...patch } : st)) }));
  const addStep = (i) => editGoal(i, (g) => ({ ...g, steps: [...(g.steps || []), { id: newId(), text: "", done: false }] }));
  const removeStep = (i, k) => editGoal(i, (g) => ({ ...g, steps: (g.steps || []).filter((_, m) => m !== k) }));
  const setNote = (i, note) => editGoal(i, (g) => ({ ...g, note }));

  const save = async () => {
    setSaving(true);
    try {
      await adminSaveYearInGaming(year, {
        highlights: doc.highlights,
        goals: doc.goals.map((g) => ({
          id: g.id, kind: g.kind || "list", text: g.text, note: g.note || "",
          steps: (g.steps || []).map(({ id: sid, text: st, done }) => ({ id: sid, text: st, done: !!done })),
          target: Number(g.target) || 1, count: Number(g.count) || 0, names: g.names || [], done: !!g.done,
          stretch: g.stretch || "", stretchTarget: Number(g.stretchTarget) || 0, stretchDone: !!g.stretchDone,
        })),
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
    <div>
      <div className="admin-top">
        <h1 className="h logo-type text-left">Year in Gaming</h1>
        <YearPicker year={year} years={years} onChange={changeYear} label="Year to edit" />
        <button type="button" className="btn" onClick={save} disabled={saving || loading || !dirty}>{saving ? "Saving…" : "Save"}</button>
      </div>

      {loading ? (
        <div className="skel h-96 mt-4" aria-label="Loading" />
      ) : (
        <>
          <section className="admin-panel mt-4">
            <h2 className="aph">My year in gaming <small>Markdown. Leave a box empty to hide it.</small></h2>
            <div className="hl5">
              {HIGHLIGHTS.map(({ key, label }) => (
                <MarkdownBox key={`${year}-${key}`} label={label} value={doc.highlights[key]} onChange={(v) => setHighlight(key, v)} />
              ))}
            </div>
          </section>

          <section className="admin-panel mt-4">
            <h2 className="aph">My {year + 1} goals <small>Pick how each goal is tracked, update it as you go, and add a note on how it went. They lock when the {year + 1} awards come out.</small></h2>
            {doc.goals.map((g, i) => (
              <div key={g.id} className="goal-edit">
                <span className="goal-edit-row">
                  <span className="goal-edit-num">{i + 1}.</span>
                  <input className="in !mt-0" value={g.text} onChange={(e) => setGoal(i, e.target.value)} aria-label={`Goal ${i + 1}`} placeholder="Goal" />
                  <small className="goal-meta">{goalProgress(g).done} / {goalProgress(g).total} · {goalStatus(g, year + 1).label}{goalStretch(g)?.met ? " · Stretch hit" : ""}</small>
                  <button type="button" className="icon-btn" onClick={() => removeGoal(i)} aria-label={`Remove goal ${i + 1}`}><XIcon className="w-4 h-4" /></button>
                </span>
                <div className="goal-edit-steps">
                  <span className="wp" role="group" aria-label={`How goal ${i + 1} is tracked`}>
                    {GOAL_KINDS.map(([kind, label]) => (
                      <button key={kind} type="button" aria-pressed={(g.kind || "list") === kind} className={(g.kind || "list") === kind ? "is-on" : undefined} onClick={() => setField(i, { kind })}>{label}</button>
                    ))}
                  </span>
                  {(g.kind || "list") === "list" && (
                    <>
                      {(g.steps || []).map((st, k) => (
                        <span key={st.id} className="goal-edit-row">
                          <label className="tick !m-0">
                            <input type="checkbox" checked={!!st.done} onChange={(e) => setStep(i, k, { done: e.target.checked })} aria-label={`Step ${k + 1} done`} />
                            <span className="tick-box" aria-hidden="true">✓</span>
                          </label>
                          <span className="goal-edit-num">{k + 1}.</span>
                          <input className="in !mt-0" value={st.text} onChange={(e) => setStep(i, k, { text: e.target.value })} aria-label={`Goal ${i + 1}, step ${k + 1}`} placeholder={`Step ${k + 1}`} />
                          <button type="button" className="icon-btn" onClick={() => removeStep(i, k)} aria-label={`Remove step ${k + 1}`}><XIcon className="w-4 h-4" /></button>
                        </span>
                      ))}
                      <button type="button" className="add" onClick={() => addStep(i)}><Plus className="w-3.5 h-3.5" /> Add step</button>
                    </>
                  )}
                  {g.kind === "count" && (
                    <>
                      <span className="goal-edit-row">
                        <span className="alabel !m-0">Target</span>
                        <input className="in !mt-0 goal-edit-target" type="number" min="1" max="100" value={g.target ?? 3} onChange={(e) => { setField(i, { target: Math.max(1, Math.min(100, Number(e.target.value) || 1)) }); }} aria-label={`Goal ${i + 1} target`} />
                        <span className="alabel !m-0">Done so far</span>
                        <button type="button" className="icon-btn" onClick={() => setCount(i, (g.count || 0) - 1)} aria-label="One fewer">−</button>
                        <b className="goal-edit-count">{g.count || 0}</b>
                        <button type="button" className="icon-btn" onClick={() => setCount(i, (g.count || 0) + 1)} aria-label="One more">+</button>
                      </span>
                      {(g.names || []).map((name, k) => (
                        <span key={k} className="goal-edit-row">
                          <span className="goal-edit-num">{k + 1}.</span>
                          <input className="in !mt-0" value={name} onChange={(e) => setName(i, k, e.target.value)} aria-label={`Goal ${i + 1}, number ${k + 1}`} placeholder={`What was #${k + 1}? (optional)`} />
                        </span>
                      ))}
                    </>
                  )}
                  {g.kind === "once" && (
                    <label className="tick">
                      <input type="checkbox" checked={!!g.done} onChange={(e) => setField(i, { done: e.target.checked })} />
                      <span className="tick-box" aria-hidden="true">✓</span>
                      Done
                    </label>
                  )}
                  {/* the optional stretch, for once the main goal is hit */}
                  <div className="goal-edit-stretch">
                    <span className="alabel !m-0">Stretch goal (optional)</span>
                    <span className="goal-edit-row">
                      {g.kind !== "count" && (
                        <label className="tick !m-0">
                          <input type="checkbox" checked={!!g.stretchDone} onChange={(e) => setField(i, { stretchDone: e.target.checked })} aria-label="Stretch goal done" />
                          <span className="tick-box" aria-hidden="true">✓</span>
                        </label>
                      )}
                      <input className="in !mt-0" value={g.stretch || ""} onChange={(e) => setField(i, { stretch: e.target.value })} aria-label={`Goal ${i + 1} stretch`} placeholder={g.kind === "count" ? "Play a 3rd one" : "One more thing to go for"} />
                      {g.kind === "count" && (
                        <>
                          <span className="alabel !m-0">Stretch target</span>
                          <input className="in !mt-0 goal-edit-target" type="number" min="0" max="100" value={g.stretchTarget || ""} placeholder={`${(Number(g.target) || 1) + 1}`}
                            onChange={(e) => setField(i, { stretchTarget: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })} aria-label={`Goal ${i + 1} stretch target`} />
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <MarkdownBox key={`${year}-note-${g.id}`} label="Why I hit or missed it (optional)" value={g.note || ""} onChange={(v) => setNote(i, v)} rows={2} />
              </div>
            ))}
            <button type="button" className="btn is-alt is-small mt-4" onClick={addGoal}><Plus className="w-4 h-4" /> Add goal</button>
          </section>
        </>
      )}
    </div>
  );
}
