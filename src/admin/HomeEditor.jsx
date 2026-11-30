import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Image as ImageIcon, Search, X as XIcon } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { igdbImage } from "@/lib/igdb";
import { DAYS } from "@/lib/schedule";
import { isReviewed } from "@/lib/playing";
import { useUnsavedWarning } from "./useUnsavedWarning";
import { adminFetchHome, adminSaveHome, adminSearchIgdb, fetchReviews, errorMessage } from "./api";

const emptyDoc = { playing: null, schedule: [] };

/** Home's extras: the game I'm playing now, and the days I stream. */
export default function HomeEditor() {
  usePageTitle("Admin · Home");
  const [doc, setDoc] = useState(emptyDoc);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const saved = useRef("");

  const load = async () => {
    const data = await adminFetchHome();
    const next = { playing: data.playing || null, schedule: data.schedule || [] };
    setDoc(next);
    saved.current = JSON.stringify(next);
  };

  useEffect(() => {
    Promise.all([load(), fetchReviews().then(setReviews)])
      .catch((e) => toast.error(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const dirty = JSON.stringify(doc) !== saved.current;
  useUnsavedWarning(dirty && !saving);

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      setResults(await adminSearchIgdb(query.trim()));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSearching(false);
    }
  };

  const pick = (hit) => {
    setResults(null);
    setQuery("");
    setDoc((d) => ({ ...d, playing: { title: hit.name, igdb_id: hit.id, cover: hit.cover || "", note: d.playing?.note || "" } }));
  };
  const setNote = (note) => setDoc((d) => ({ ...d, playing: { ...d.playing, note } }));
  const clearPlaying = () => setDoc((d) => ({ ...d, playing: null }));

  const timeOn = (day) => doc.schedule.find((s) => s.day === day)?.time;
  const toggleDay = (day, on) => setDoc((d) => ({
    ...d,
    schedule: on ? [...d.schedule, { day, time: "20:00" }].sort((a, b) => a.day - b.day) : d.schedule.filter((s) => s.day !== day),
  }));
  const setTime = (day, time) => setDoc((d) => ({ ...d, schedule: d.schedule.map((s) => (s.day === day ? { ...s, time } : s)) }));

  const save = async () => {
    setSaving(true);
    try {
      await adminSaveHome(doc);
      toast.success("Saved Home");
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const playing = doc.playing;
  const reviewed = playing && isReviewed(playing, reviews);

  return (
    <div>
      <div className="admin-top">
        <h1 className="h logo-type text-left">Home</h1>
        <button type="button" className="btn" onClick={save} disabled={saving || loading || !dirty}>{saving ? "Saving…" : "Save"}</button>
      </div>

      {loading ? (
        <div className="skel h-96 mt-4" aria-label="Loading" />
      ) : (
        <>
          <section className="admin-panel mt-4">
            <h2 className="aph">Currently playing <small>Shows on Home until a review with the same name goes up.</small></h2>
            {playing ? (
              <div className="playing-edit">
                <span className="igdb-card">{playing.cover ? <img src={igdbImage(playing.cover, "cover_big")} alt="" /> : <ImageIcon className="w-6 h-6" aria-hidden="true" />}</span>
                <div className="min-w-0 flex-1">
                  <span className="goal-edit-row">
                    <b>{playing.title}</b>
                    <button type="button" className="icon-btn" onClick={clearPlaying} aria-label="Clear currently playing"><XIcon className="w-4 h-4" /></button>
                  </span>
                  {reviewed && <p className="empty-note">This game has a review now, so it's hidden on Home. Pick the next one.</p>}
                  <label className="alabel" htmlFor="playing-note">Note (optional)</label>
                  <input id="playing-note" className="in" value={playing.note || ""} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="About halfway through" />
                </div>
              </div>
            ) : (
              <p className="empty-note">Nothing set, so Home doesn't show it.</p>
            )}
            <div className="igdb mt-4">
              <div className="flex gap-2">
                <label className="field search flex-1">
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <input
                    placeholder={playing ? "Search IGDB for the next game…" : "Search IGDB…"}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
                    aria-label="Search IGDB"
                  />
                </label>
                <button type="button" className="btn is-small" onClick={search} disabled={searching}>{searching ? "Searching…" : "Search"}</button>
              </div>
              {results && (
                results.length === 0 ? <p className="empty-note">Nothing on IGDB by that name.</p> : (
                  <ul className="igdb-hits">
                    {results.map((hit) => (
                      <li key={hit.id}>
                        <button type="button" className="igdb-hit" onClick={() => pick(hit)}>
                          <span className="igdb-thumb">{hit.cover ? <img src={igdbImage(hit.cover, "cover_small")} alt="" loading="lazy" /> : <ImageIcon className="w-4 h-4" aria-hidden="true" />}</span>
                          <span className="min-w-0">
                            <b>{hit.name}</b>
                            <small>{[hit.year, hit.platforms.join(", ")].filter(Boolean).join(" · ")}</small>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              )}
            </div>
          </section>

          <section className="admin-panel mt-4">
            <h2 className="aph">Stream schedule <small>Tick the days you stream and set the start time in Eastern time. Visitors see it in their own time. With no days ticked, Home doesn't show it.</small></h2>
            <div className="schedule-edit">
              {DAYS.map((name, day) => {
                const time = timeOn(day);
                return (
                  <span key={name} className="goal-edit-row">
                    <label className="tick !m-0">
                      <input type="checkbox" checked={!!time} onChange={(e) => toggleDay(day, e.target.checked)} />
                      <span className="tick-box" aria-hidden="true">✓</span>
                      {name}
                    </label>
                    {time && <input type="time" className="in !mt-0 schedule-edit-time" value={time} onChange={(e) => e.target.value && setTime(day, e.target.value)} aria-label={`${name} start time`} />}
                  </span>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
