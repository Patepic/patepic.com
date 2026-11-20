import { useEffect, useState, useRef, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { ArrowUpRight, Image as ImageIcon, Pencil, Plus, Search, Trash2, Wand2, X as XIcon } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { fetchReviews, adminCreateReview, adminUpdateReview, adminDeleteReview, refreshSite, errorMessage } from "./api";
import { IgdbPicker } from "./IgdbPicker";
import { WritingFlags } from "./WritingFlags";
import { trimFiller } from "@/lib/writingFlags";
import { AWARDS_START_YEAR, getYearFromDate } from "@/lib/year";
import { getTier, getTierColor } from "@/lib/tier";
import { AWARD_NAMES, awardBadge, normalizeAwards } from "@/lib/awards";
import { usePageTitle } from "@/hooks/usePageTitle";
import { heroArt } from "@/lib/igdb";
import { CONTENT_TYPES } from "@/lib/contentType";
import { ACQUIRED } from "@/lib/acquired";
import { readMinutes, wordCount } from "@/lib/utils";
import { useUnsavedWarning } from "./useUnsavedWarning";

const blank = {
  title: "",
  platform: "",
  genre: [""],
  series: [""],
  rating: "",
  date: "",
  summary: "",
  body: "",
  igdb_id: null,
  card_image: "",
  hero_image: "",
  gallery: [],
  recommended: null,
  contentType: null,
  acquired: null,
  pros: [""],
  cons: [""],
  isFeatured: false,
  playTime: "",
  awards: [],
  customSlug: "",
};

const PAGE_SIZE = 10;

// the link the server makes from a title, shown as the Link field's placeholder
const titleSlug = (title) => title.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-");

export default function Admin() {
  usePageTitle("Admin");
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("none");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [page, setPage] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchReviews({ fresh: Date.now() });
      setReviews(Array.isArray(data) ? data : (data?.items ?? []));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const items = reviews.filter((r) => !query || r.title.toLowerCase().includes(query.toLowerCase()));
    const score = (r) => parseFloat(r.rating) || 0;
    if (sort === "title-asc") return [...items].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "title-desc") return [...items].sort((a, b) => b.title.localeCompare(a.title));
    if (sort === "rating-desc") return [...items].sort((a, b) => score(b) - score(a));
    if (sort === "rating-asc") return [...items].sort((a, b) => score(a) - score(b));
    return items;
  }, [reviews, query, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSaved = () => {
    setEditing(null);
    load();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await adminDeleteReview(deleting.slug);
      toast.success(`Deleted "${deleting.title}"`);
      setDeleting(null);
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  // what Fix filler would change in each review's summary and body
  const filler = useMemo(
    () =>
      reviews
        .map((r) => {
          const patch = {};
          if (trimFiller(r.body || "") !== (r.body || "")) patch.body = trimFiller(r.body);
          if (trimFiller(r.summary || "") !== (r.summary || "")) patch.summary = trimFiller(r.summary);
          return Object.keys(patch).length ? { slug: r.slug, patch } : null;
        })
        .filter(Boolean),
    [reviews],
  );
  const [fixing, setFixing] = useState(false);

  // one save at a time without updating the live site each time, then a single update at the end
  const fixAll = async () => {
    if (!window.confirm(`Fix filler in ${filler.length} reviews? This saves them straight away.`)) return;
    setFixing(true);
    let saved = 0;
    try {
      for (const { slug, patch } of filler) {
        await adminUpdateReview(slug, patch, { refresh: false });
        saved += 1;
      }
      toast.success(`Fixed filler in ${saved} reviews.`);
    } catch (e) {
      toast.error(`Saved ${saved}, then: ${errorMessage(e)}`);
    } finally {
      if (saved) await refreshSite();
      setFixing(false);
      load();
    }
  };

  const cycle = (order) => setSort((s) => (s === order[0] ? order[1] : s === order[1] ? "none" : order[0]));

  if (editing) {
    return <ReviewEditor review={editing} allReviews={reviews} onClose={() => setEditing(null)} onSaved={handleSaved} />;
  }

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1 className="h logo-type text-left">Reviews</h1>
          <p className="sub text-left !mb-0">{loading ? "Loading…" : `${reviews.length} reviews in the database.`}</p>
        </div>
        <span className="flex gap-3">
          {filler.length > 0 && (
            <button type="button" className="btn is-alt inline-flex items-center gap-1.5" onClick={fixAll} disabled={fixing}>
              <Wand2 className="w-4 h-4" aria-hidden="true" />{fixing ? "Fixing…" : `Fix filler in ${filler.length} reviews`}
            </button>
          )}
          <button type="button" className="btn" onClick={() => setEditing({ ...blank })}>+ New review</button>
        </span>
      </div>

      <label className="field search w-full mt-4">
        <Search className="w-4 h-4" aria-hidden="true" />
        <input placeholder="Filter by title…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} aria-label="Filter by title" />
      </label>

      <div className="review-table" role="table">
        <div className="tr is-head" role="row">
          <button type="button" role="columnheader" onClick={() => cycle(["title-asc", "title-desc"])}>
            Title{sort === "title-asc" ? " ↑" : sort === "title-desc" ? " ↓" : ""}
          </button>
          <span role="columnheader">Platform</span>
          <button type="button" role="columnheader" onClick={() => cycle(["rating-desc", "rating-asc"])}>
            Score{sort === "rating-desc" ? " ↓" : sort === "rating-asc" ? " ↑" : ""}
          </button>
          <span role="columnheader">Tier</span>
          <span role="columnheader">Date</span>
          <span role="columnheader" />
        </div>
        {loading ? (
          <p className="tr-empty">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="tr-empty">No reviews match.</p>
        ) : (
          paginated.map((r) => {
            const tier = getTier(r.rating, r);
            const cover = heroArt(r, "logo_med");
            return (
              <div key={r.slug} className="tr" role="row">
                <span className="tr-title">
                  <span className="tr-thumb">{cover ? <img src={cover} alt="" /> : <ImageIcon className="w-4 h-4" aria-hidden="true" />}</span>
                  <b>{r.title}</b>
                  {r.isFeatured && <em className="feat">★ Featured</em>}
                </span>
                <span>{r.platform}</span>
                <span><i className="score" style={{ "--t": getTierColor(tier) }}>{r.rating}</i></span>
                <span className="font-black">{tier}</span>
                <span>{r.date}</span>
                <span className="tr-acts">
                  <a href={`/reviews/${r.slug}`} target="_blank" rel="noopener noreferrer" title="View review" aria-label={`View ${r.title}`}><ArrowUpRight className="w-4 h-4" /></a>
                  <button type="button" onClick={() => setEditing(r)} title="Edit review" aria-label={`Edit ${r.title}`}><Pencil className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setDeleting(r)} title="Delete review" aria-label={`Delete ${r.title}`}><Trash2 className="w-4 h-4" /></button>
                </span>
              </div>
            );
          })
        )}
      </div>

      {totalPages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="pg is-arrow" aria-label="Previous page">◀</button>
          <span className="font-black">Page {page} of {totalPages}</span>
          <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="pg is-arrow" aria-label="Next page">▶</button>
        </nav>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="logo-type dialog-title">Delete this review?</AlertDialogTitle>
            <AlertDialogDescription>"{deleting?.title}" will be permanently removed. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn is-alt">Cancel</AlertDialogCancel>
            <AlertDialogAction className="btn" onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ReviewEditor({ review, allReviews, onClose, onSaved }) {
  const isEdit = !!review.slug;
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showCreateConfirm, setShowCreateConfirm] = useState(false);
  const initialSnapshot = useRef("");

  useEffect(() => {
    const hydrated = {
      ...blank,
      ...review,
      isFeatured: !!review.isFeatured,
      genre: review.genre?.length ? review.genre : [""],
      series: review.series?.length ? review.series : [""],
      pros: review.pros?.length ? review.pros : [""],
      cons: review.cons?.length ? review.cons : [""],
      awards: normalizeAwards(review.awards),
    };
    setForm(hydrated);
    initialSnapshot.current = JSON.stringify(hydrated);
  }, [review]);

  const isDirty = () => JSON.stringify(form) !== initialSnapshot.current;
  useUnsavedWarning(!saving && isDirty());
  const requestClose = () => (isDirty() ? setShowCloseConfirm(true) : onClose());

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setListItem = (key, i, v) => setForm((f) => ({ ...f, [key]: f[key].map((x, idx) => (idx === i ? v : x)) }));
  const addListItem = (key, value = "") => setForm((f) => ({ ...f, [key]: [...f[key], value] }));
  const removeListItem = (key, i) => setForm((f) => ({ ...f, [key]: f[key].filter((_, idx) => idx !== i) }));

  const dateYear = getYearFromDate(form.date);
  const awardsAllowed = dateYear !== null && dateYear >= AWARDS_START_YEAR;

  // awards other reviews from the same year already have: greyed out with who has them
  const takenBy = useMemo(() => {
    const map = new Map();
    if (!awardsAllowed) return map;
    for (const other of allReviews) {
      if (other.slug === review.slug || getYearFromDate(other.date) !== dateYear) continue;
      for (const a of normalizeAwards(other.awards)) map.set(a.name, other.title);
    }
    return map;
  }, [allReviews, review.slug, dateYear, awardsAllowed]);

  const canSubmit = isEdit || (
    !!form.title.trim() &&
    !!form.platform.trim() &&
    form.genre.some((g) => g.trim()) &&
    form.series.some((x) => x.trim()) &&
    !!form.rating.trim() &&
    !!form.date.trim() &&
    !!form.summary.trim() &&
    !!form.body.trim() &&
    form.pros.some((p) => p.trim()) &&
    form.cons.some((c) => c.trim())
  );

  const doSave = async () => {
    setShowCreateConfirm(false);
    setSaving(true);
    try {
      const safeAwards = normalizeAwards(form.awards).map((a) => ({ name: a.name.trim(), explanation: String(a.explanation || "").trim() }));
      if (safeAwards.length > 0 && !awardsAllowed) {
        toast.error(`Game Awards are only available for reviews dated ${AWARDS_START_YEAR} or later.`);
        return;
      }
      const payload = {
        ...form,
        genre: form.genre.map((s) => s.trim()).filter(Boolean),
        series: (form.series || []).map((s) => s.trim()).filter(Boolean),
        pros: form.pros.map((s) => s.trim()).filter(Boolean),
        cons: form.cons.map((s) => s.trim()).filter(Boolean),
        recommended: form.recommended || null,
        contentType: form.contentType || null,
        acquired: form.acquired || null,
        playTime: (form.playTime || "").trim(),
        awards: safeAwards,
        customSlug: (form.customSlug || "").trim(),
      };
      if (isEdit) {
        await adminUpdateReview(review.slug, payload);
        toast.success("Review updated");
      } else {
        await adminCreateReview(payload);
        toast.success("Review created");
      }
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!isEdit) {
      setShowCreateConfirm(true);
      return;
    }
    doSave();
  };

  return (
    <form onSubmit={submit}>
      <div className="admin-top">
        <h1 className="h logo-type text-left">{isEdit ? "Edit review" : "New review"}</h1>
        <span className="flex gap-3">
          <button type="button" className="btn is-alt" onClick={requestClose}>Cancel</button>
          <button type="submit" className="btn" disabled={saving || !canSubmit}>
            {saving ? "Saving…" : isEdit ? "Save" : "Create review"}
          </button>
        </span>
      </div>

      <div className="egrid">
        <section className="admin-panel">
          <h2 className="aph">Basics</h2>
          <div className="f2">
            <Field label="Title *" value={form.title} onChange={(v) => set("title", v)} />
            <Field label="Platform *" value={form.platform} onChange={(v) => set("platform", v)} />
          </div>
          <Field
            label="Link (optional)"
            value={form.customSlug}
            onChange={(v) => set("customSlug", v)}
            placeholder={`${titleSlug(form.title) || "made-from-the-title"} (leave empty to use the title)`}
          />
          <div className="f3">
            <Field label="Score *" value={form.rating} onChange={(v) => set("rating", v)} />
            <Field
              label="Date *"
              value={form.date}
              onChange={(v) => {
                set("date", v);
                const y = getYearFromDate(v);
                if (y === null || y < AWARDS_START_YEAR) set("awards", []);
              }}
            />
            <Field label="Play time" value={form.playTime} onChange={(v) => set("playTime", v)} />
          </div>
          <div className="f2">
            <ListEditor label="Genres *" items={form.genre} onChange={(i, v) => setListItem("genre", i, v)} onAdd={() => addListItem("genre")} onRemove={(i) => removeListItem("genre", i)} />
            <ListEditor label="Series *" items={form.series} onChange={(i, v) => setListItem("series", i, v)} onAdd={() => addListItem("series")} onRemove={(i) => removeListItem("series", i)} />
          </div>
          <div className="f2">
            <ChoiceField label="Recommend" value={form.recommended} onChange={(v) => set("recommended", v)} options={[["yes", "Yes"], ["no", "No"]]} />
            <ChoiceField label="Content type" value={form.contentType} onChange={(v) => set("contentType", v)} options={Object.entries(CONTENT_TYPES)} />
          </div>
          <ChoiceField label="How I got it" value={form.acquired} onChange={(v) => set("acquired", v)} options={Object.entries(ACQUIRED)} />
          <label className="tick">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />
            <span className="tick-box" aria-hidden="true">✓</span>
            Featured (★ Favorite, shown on the home page)
          </label>
        </section>

        <section className="admin-panel">
          <h2 className="aph">Images</h2>
          <IgdbPicker
            title={form.title}
            igdbId={form.igdb_id}
            cardImage={form.card_image}
            heroImage={form.hero_image}
            gallery={form.gallery || []}
            minutes={form.body.trim() ? readMinutes(form.body) : 0}
            onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
          />
        </section>
      </div>

      <section className="admin-panel mt-4">
        <h2 className="aph">Summary and review</h2>
        <Field label="Summary * (shown in the My verdict text box)" value={form.summary} onChange={(v) => set("summary", v)} />
        <WritingFlags text={form.summary} summary onFix={(v) => set("summary", v)} />
        <div className="md-split">
          <label className="alabel">
            <span>
              Review body (Markdown) *
              {/* the same count the review page shows, so it's clear whether screenshots are worth adding */}
              {form.body.trim() && <span className="read-meta"> · {readMinutes(form.body)} min read · {wordCount(form.body).toLocaleString()} words</span>}
            </span>
            <textarea className="in code" rows={18} value={form.body} onChange={(e) => set("body", e.target.value)} placeholder="Write your review here." />
            <WritingFlags text={form.body} onFix={(v) => set("body", v)} />
          </label>
          <div>
            <span className="alabel">Preview</span>
            <div className="md-preview prose">
              {form.body.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ h1: "h2" }}>{form.body}</ReactMarkdown> : <p className="empty-note">Empty, so this won't show on the page.</p>}
            </div>
          </div>
        </div>
      </section>

      <div className="f2 mt-4">
        <section className="admin-panel">
          <ListEditor label="Pros *" items={form.pros} onChange={(i, v) => setListItem("pros", i, v)} onAdd={() => addListItem("pros")} onRemove={(i) => removeListItem("pros", i)} addLabel="Add pro" />
        </section>
        <section className="admin-panel">
          <ListEditor label="Cons *" items={form.cons} onChange={(i, v) => setListItem("cons", i, v)} onAdd={() => addListItem("cons")} onRemove={(i) => removeListItem("cons", i)} addLabel="Add con" />
        </section>
      </div>

      <section className="admin-panel mt-4">
        <h2 className="aph">Awards</h2>
        {!awardsAllowed ? (
          <p className="empty-note">Awards are only available for reviews dated {AWARDS_START_YEAR} or later.</p>
        ) : (
          <>
            {form.awards.length === 0 && <p className="empty-note">No awards added.</p>}
            {form.awards.map((award, i) => {
              const usedHere = new Set(form.awards.filter((_, j) => j !== i).map((a) => a.name));
              const { Icon, color } = awardBadge(award.name);
              const update = (patch) => setListItem("awards", i, { ...award, ...patch });
              return (
                <div key={i} className="award-ed">
                  <span className="alabel">Badge<span className="badge" style={{ "--b": color }} title="Set by the award" aria-hidden="true"><Icon /></span></span>
                  <label className="alabel">
                    Award
                    <Select value={award.name} onValueChange={(v) => update({ name: v })}>
                      <SelectTrigger className="field select w-full"><SelectValue placeholder="Pick an award…" /></SelectTrigger>
                      <SelectContent className="select-menu">
                        {AWARD_NAMES.filter((name) => name === award.name || !usedHere.has(name)).map((name) => {
                          const owner = takenBy.get(name);
                          return (
                            <SelectItem key={name} value={name} disabled={!!owner}>
                              {owner ? `${name} · taken by ${owner}` : name}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </label>
                  <label className="alabel">
                    Why it won
                    <textarea className="in" rows={2} value={award.explanation} onChange={(e) => update({ explanation: e.target.value })} />
                  </label>
                  <button type="button" className="icon-btn" onClick={() => removeListItem("awards", i)} aria-label="Remove award"><XIcon className="w-4 h-4" /></button>
                </div>
              );
            })}
            {form.awards.length < AWARD_NAMES.length && (
              <button type="button" className="add" onClick={() => addListItem("awards", { name: "", explanation: "" })}><Plus className="w-3.5 h-3.5" /> Add award</button>
            )}
          </>
        )}
      </section>

      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent className="dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="logo-type dialog-title">Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>You have unsaved changes on this review. Leaving now will lose them.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn is-alt">Keep editing</AlertDialogCancel>
            <AlertDialogAction className="btn" onClick={() => { setShowCloseConfirm(false); onClose(); }}>Discard changes</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showCreateConfirm} onOpenChange={setShowCreateConfirm}>
        <AlertDialogContent className="dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="logo-type dialog-title">Create this review?</AlertDialogTitle>
            <AlertDialogDescription>"{form.title || "Untitled"}" will be published to the site.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn is-alt">Go back</AlertDialogCancel>
            <AlertDialogAction className="btn" onClick={doSave}>Create review</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

const Field = ({ label, value, onChange, placeholder }) => (
  <label className="alabel">
    {label}
    <input className="in" value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
  </label>
);

const ChoiceField = ({ label, value, onChange, options }) => (
  <label className="alabel">
    {label}
    <span className="flex items-center gap-2">
      <Select value={value ?? ""} onValueChange={onChange}>
        <SelectTrigger className="field select w-full"><SelectValue placeholder="Not set" /></SelectTrigger>
        <SelectContent className="select-menu">
          {options.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}
        </SelectContent>
      </Select>
      {!!value && <button type="button" className="icon-btn" onClick={() => onChange("")} aria-label={`Clear ${label.toLowerCase()}`}><XIcon className="w-4 h-4" /></button>}
    </span>
  </label>
);

const ListEditor = ({ label, items, onChange, onAdd, onRemove, addLabel = "Add" }) => (
  <div className="alabel">
    {label}
    {items.map((it, i) => (
      <span key={i} className="flex items-center gap-2">
        <input className="in" value={it} onChange={(e) => onChange(i, e.target.value)} />
        {items.length > 1 && <button type="button" className="icon-btn" onClick={() => onRemove(i)} aria-label={`Remove ${label.replace(" *", "").toLowerCase()} item`}><XIcon className="w-4 h-4" /></button>}
      </span>
    ))}
    <button type="button" className="add" onClick={onAdd}><Plus className="w-3.5 h-3.5" /> {addLabel}</button>
  </div>
);
