import { useEffect, useState, useRef, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { ArrowUpRight, Image as ImageIcon, Pencil, Plus, Search, Trash2, Upload, X as XIcon } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { fetchReviews, adminCreateReview, adminUpdateReview, adminDeleteReview, adminUploadImage, errorMessage } from "./api";
import { AWARDS_START_YEAR, getYearFromDate } from "@/lib/year";
import { getTier, getTierColor } from "@/lib/tier";
import { AWARD_NAMES, awardBadge, normalizeAwards } from "@/lib/awards";
import { usePageTitle } from "@/hooks/usePageTitle";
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
  cover_url: "",
  recommended: null,
  contentType: null,
  pros: [""],
  cons: [""],
  isFeatured: false,
  playTime: "",
  imageCredit: "",
  imageCreditUrl: "",
  awards: [],
};

const PAGE_SIZE = 10;
const coverSrc = (url) => (!url ? null : url.startsWith("http") ? url : `https://${url}`);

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

  const cycle = (order) => setSort((s) => (s === order[0] ? order[1] : s === order[1] ? "none" : order[0]));

  if (editing) {
    return <ReviewEditor review={editing} allReviews={reviews} onClose={() => setEditing(null)} onSaved={handleSaved} />;
  }

  return (
    <div data-testid="admin-page">
      <div className="v3-admin-top">
        <div>
          <h1 className="v3-h logo-type text-left">Reviews</h1>
          <p className="v3-sub text-left !mb-0">{loading ? "Loading…" : `${reviews.length} reviews in the database.`}</p>
        </div>
        <button type="button" className="v3-btn" onClick={() => setEditing({ ...blank })} data-testid="admin-new-review">+ New review</button>
      </div>

      <label className="v3-field v3-search w-full mt-4">
        <Search className="w-4 h-4" aria-hidden="true" />
        <input placeholder="Filter by title…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} data-testid="admin-filter-input" aria-label="Filter by title" />
      </label>

      <div className="v3-table" role="table">
        <div className="v3-tr is-head" role="row">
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
          <p className="v3-tr-empty">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="v3-tr-empty">No reviews match.</p>
        ) : (
          paginated.map((r) => {
            const tier = getTier(r.rating, r);
            const cover = coverSrc(r.cover_url);
            return (
              <div key={r.slug} className="v3-tr" role="row" data-testid={`admin-row-${r.slug}`}>
                <span className="v3-tr-title">
                  <span className="v3-tr-thumb">{cover ? <img src={cover} alt="" /> : <ImageIcon className="w-4 h-4" aria-hidden="true" />}</span>
                  <b>{r.title}</b>
                  {r.isFeatured && <em className="v3-feat">★ Featured</em>}
                </span>
                <span>{r.platform}</span>
                <span><i className="v3-score" style={{ "--t": getTierColor(tier) }}>{r.rating}</i></span>
                <span className="font-black">{tier}</span>
                <span>{r.date}</span>
                <span className="v3-tr-acts">
                  <a href={`/reviews/${r.slug}`} target="_blank" rel="noopener noreferrer" title="View review" aria-label={`View ${r.title}`}><ArrowUpRight className="w-4 h-4" /></a>
                  <button type="button" onClick={() => setEditing(r)} title="Edit review" aria-label={`Edit ${r.title}`} data-testid={`admin-edit-${r.slug}`}><Pencil className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setDeleting(r)} title="Delete review" aria-label={`Delete ${r.title}`} data-testid={`admin-delete-${r.slug}`}><Trash2 className="w-4 h-4" /></button>
                </span>
              </div>
            );
          })
        )}
      </div>

      {totalPages > 1 && (
        <nav className="v3-pager" aria-label="Pages">
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="v3-pg is-arrow" aria-label="Previous page">◀</button>
          <span className="font-black">Page {page} of {totalPages}</span>
          <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="v3-pg is-arrow" aria-label="Next page">▶</button>
        </nav>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="v3-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="logo-type v3-dialog-title">Delete this review?</AlertDialogTitle>
            <AlertDialogDescription>"{deleting?.title}" will be permanently removed. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="v3-btn is-alt" data-testid="admin-delete-cancel">Cancel</AlertDialogCancel>
            <AlertDialogAction className="v3-btn" onClick={handleDelete} data-testid="admin-delete-confirm">Delete</AlertDialogAction>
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
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showCreateConfirm, setShowCreateConfirm] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInput = useRef(null);
  const previewUrlRef = useRef(null);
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
    return () => { if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current); };
  }, [review]);

  const isDirty = () => JSON.stringify(form) !== initialSnapshot.current || !!pendingFile;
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

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setPreviewUrl(url);
    setPendingFile(file);
    if (fileInput.current) fileInput.current.value = "";
  };

  const removeImage = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPendingFile(null);
    setPreviewUrl(null);
    set("cover_url", "");
  };

  const doSave = async () => {
    setShowCreateConfirm(false);
    setSaving(true);
    try {
      const safeAwards = normalizeAwards(form.awards).map((a) => ({ name: a.name.trim(), explanation: String(a.explanation || "").trim() }));
      if (safeAwards.length > 0 && !awardsAllowed) {
        toast.error(`Game Awards are only available for reviews dated ${AWARDS_START_YEAR} or later.`);
        return;
      }
      let coverUrlToSave = form.cover_url;
      if (pendingFile) {
        setUploading(true);
        setUploadProgress(0);
        try {
          const res = await adminUploadImage(pendingFile, setUploadProgress);
          coverUrlToSave = res.url;
        } finally {
          setUploading(false);
          setUploadProgress(0);
        }
      }
      const payload = {
        ...form,
        cover_url: coverUrlToSave,
        genre: form.genre.map((s) => s.trim()).filter(Boolean),
        series: (form.series || []).map((s) => s.trim()).filter(Boolean),
        pros: form.pros.map((s) => s.trim()).filter(Boolean),
        cons: form.cons.map((s) => s.trim()).filter(Boolean),
        recommended: form.recommended || null,
        contentType: form.contentType || null,
        playTime: (form.playTime || "").trim(),
        imageCredit: (form.imageCredit || "").trim(),
        imageCreditUrl: (form.imageCreditUrl || "").trim(),
        awards: safeAwards,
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

  const cover = previewUrl || coverSrc(form.cover_url);

  return (
    <form onSubmit={submit} data-testid="admin-editor">
      <div className="v3-admin-top">
        <h1 className="v3-h logo-type text-left">{isEdit ? "Edit review" : "New review"}</h1>
        <span className="flex gap-3">
          <button type="button" className="v3-btn is-alt" onClick={requestClose}>Cancel</button>
          <button type="submit" className="v3-btn" disabled={saving || !canSubmit} data-testid="admin-save-review">
            {saving ? (uploading ? `Uploading ${uploadProgress}%` : "Saving…") : isEdit ? "Save" : "Create review"}
          </button>
        </span>
      </div>

      <div className="v3-egrid">
        <section className="v3-admin-panel">
          <h2 className="v3-aph">Basics</h2>
          <div className="v3-f2">
            <Field label="Title *" value={form.title} onChange={(v) => set("title", v)} testId="admin-field-title" />
            <Field label="Platform *" value={form.platform} onChange={(v) => set("platform", v)} testId="admin-field-platform" />
          </div>
          <div className="v3-f3">
            <Field label="Score *" value={form.rating} onChange={(v) => set("rating", v)} testId="admin-field-rating" />
            <Field
              label="Date *"
              value={form.date}
              onChange={(v) => {
                set("date", v);
                const y = getYearFromDate(v);
                if (y === null || y < AWARDS_START_YEAR) set("awards", []);
              }}
              testId="admin-field-date"
            />
            <Field label="Play time" value={form.playTime} onChange={(v) => set("playTime", v)} testId="admin-field-playtime" />
          </div>
          <div className="v3-f2">
            <ListEditor label="Genres *" items={form.genre} onChange={(i, v) => setListItem("genre", i, v)} onAdd={() => addListItem("genre")} onRemove={(i) => removeListItem("genre", i)} testId="admin-genre" />
            <ListEditor label="Series *" items={form.series} onChange={(i, v) => setListItem("series", i, v)} onAdd={() => addListItem("series")} onRemove={(i) => removeListItem("series", i)} testId="admin-series" />
          </div>
          <div className="v3-f2">
            <ChoiceField label="Recommend" value={form.recommended} onChange={(v) => set("recommended", v)} options={[["yes", "Yes"], ["no", "No"]]} testId="admin-field-recommended" />
            <ChoiceField label="Content type" value={form.contentType} onChange={(v) => set("contentType", v)} options={[["remake", "Remake"], ["remaster", "Remaster"], ["show", "Enhanced"], ["dlc", "DLC"]]} testId="admin-field-contentType" />
          </div>
          <label className="v3-tick">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} data-testid="admin-field-isFeatured" />
            <span className="v3-tick-box" aria-hidden="true">✓</span>
            Featured (★ Favorite, shown on the home page)
          </label>
        </section>

        <section className="v3-admin-panel">
          <h2 className="v3-aph">Cover</h2>
          <div className="v3-cover-pick">{cover ? <img src={cover} alt="" /> : <ImageIcon className="w-6 h-6" aria-hidden="true" />}</div>
          <div className="flex gap-2 mt-3">
            <button type="button" className="v3-btn is-small" onClick={() => fileInput.current?.click()} disabled={uploading}>
              <Upload className="w-4 h-4" aria-hidden="true" /> {previewUrl ? "Replace image" : "Upload image"}
            </button>
            {cover && <button type="button" className="v3-btn is-alt is-small" onClick={removeImage} disabled={uploading}><XIcon className="w-4 h-4" aria-hidden="true" /> Remove</button>}
          </div>
          <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleUpload} className="hidden" />
          <Field label="Or an image URL" value={form.cover_url} onChange={(v) => set("cover_url", v)} placeholder="https://…" />
          <div className="v3-f2">
            <Field label="Image credit" value={form.imageCredit} onChange={(v) => set("imageCredit", v)} testId="admin-field-image-credit" />
            <Field label="Artist link" value={form.imageCreditUrl} onChange={(v) => set("imageCreditUrl", v)} testId="admin-field-image-credit-url" placeholder="https://…" />
          </div>
        </section>
      </div>

      <section className="v3-admin-panel mt-4">
        <h2 className="v3-aph">Summary and review</h2>
        <Field label="Summary * (shown in the My verdict text box)" value={form.summary} onChange={(v) => set("summary", v)} testId="admin-field-summary" />
        <div className="v3-md-split">
          <label className="v3-alabel">
            Review body (Markdown) *
            <textarea className="v3-in v3-code" rows={18} value={form.body} onChange={(e) => set("body", e.target.value)} data-testid="admin-field-body" placeholder="Write your review here." />
          </label>
          <div>
            <span className="v3-alabel">Preview</span>
            <div className="v3-md-preview v3-prose">
              {form.body.trim() ? <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ h1: "h2" }}>{form.body}</ReactMarkdown> : <p className="v3-empty-note">Empty, so this won't show on the page.</p>}
            </div>
          </div>
        </div>
      </section>

      <div className="v3-f2 mt-4">
        <section className="v3-admin-panel">
          <ListEditor label="Pros *" items={form.pros} onChange={(i, v) => setListItem("pros", i, v)} onAdd={() => addListItem("pros")} onRemove={(i) => removeListItem("pros", i)} testId="admin-pros" addLabel="Add pro" />
        </section>
        <section className="v3-admin-panel">
          <ListEditor label="Cons *" items={form.cons} onChange={(i, v) => setListItem("cons", i, v)} onAdd={() => addListItem("cons")} onRemove={(i) => removeListItem("cons", i)} testId="admin-cons" addLabel="Add con" />
        </section>
      </div>

      <section className="v3-admin-panel mt-4" data-testid="admin-awards">
        <h2 className="v3-aph">Awards</h2>
        {!awardsAllowed ? (
          <p className="v3-empty-note">Awards are only available for reviews dated {AWARDS_START_YEAR} or later.</p>
        ) : (
          <>
            {form.awards.length === 0 && <p className="v3-empty-note">No awards added.</p>}
            {form.awards.map((award, i) => {
              const usedHere = new Set(form.awards.filter((_, j) => j !== i).map((a) => a.name));
              const { Icon, color } = awardBadge(award.name);
              const update = (patch) => setListItem("awards", i, { ...award, ...patch });
              return (
                <div key={i} className="v3-award-ed">
                  <span className="v3-alabel">Badge<span className="v3-badge" style={{ "--b": color }} title="Set by the award" aria-hidden="true"><Icon /></span></span>
                  <label className="v3-alabel">
                    Award
                    <Select value={award.name} onValueChange={(v) => update({ name: v })}>
                      <SelectTrigger className="v3-field v3-select w-full" data-testid={`admin-awards-select-${i}`}><SelectValue placeholder="Pick an award…" /></SelectTrigger>
                      <SelectContent className="v3-select-menu">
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
                  <label className="v3-alabel">
                    Why it won
                    <textarea className="v3-in" rows={2} value={award.explanation} onChange={(e) => update({ explanation: e.target.value })} data-testid={`admin-awards-explain-${i}`} />
                  </label>
                  <button type="button" className="v3-icon-btn" onClick={() => removeListItem("awards", i)} aria-label="Remove award"><XIcon className="w-4 h-4" /></button>
                </div>
              );
            })}
            {form.awards.length < AWARD_NAMES.length && (
              <button type="button" className="v3-add" onClick={() => addListItem("awards", { name: "", explanation: "" })} data-testid="admin-awards-add"><Plus className="w-3.5 h-3.5" /> Add award</button>
            )}
          </>
        )}
      </section>

      <AlertDialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <AlertDialogContent className="v3-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="logo-type v3-dialog-title">Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>You have unsaved changes on this review. Leaving now will lose them.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="v3-btn is-alt">Keep editing</AlertDialogCancel>
            <AlertDialogAction className="v3-btn" onClick={() => { setShowCloseConfirm(false); onClose(); }}>Discard changes</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showCreateConfirm} onOpenChange={setShowCreateConfirm}>
        <AlertDialogContent className="v3-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="logo-type v3-dialog-title">Create this review?</AlertDialogTitle>
            <AlertDialogDescription>"{form.title || "Untitled"}" will be published to the site.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="v3-btn is-alt">Go back</AlertDialogCancel>
            <AlertDialogAction className="v3-btn" onClick={doSave}>Create review</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

const Field = ({ label, value, onChange, testId, placeholder }) => (
  <label className="v3-alabel">
    {label}
    <input className="v3-in" value={value || ""} onChange={(e) => onChange(e.target.value)} data-testid={testId} placeholder={placeholder} />
  </label>
);

const ChoiceField = ({ label, value, onChange, options, testId }) => (
  <label className="v3-alabel">
    {label}
    <span className="flex items-center gap-2">
      <Select value={value ?? ""} onValueChange={onChange}>
        <SelectTrigger className="v3-field v3-select w-full" data-testid={testId}><SelectValue placeholder="Not set" /></SelectTrigger>
        <SelectContent className="v3-select-menu">
          {options.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}
        </SelectContent>
      </Select>
      {!!value && <button type="button" className="v3-icon-btn" onClick={() => onChange("")} aria-label={`Clear ${label.toLowerCase()}`}><XIcon className="w-4 h-4" /></button>}
    </span>
  </label>
);

const ListEditor = ({ label, items, onChange, onAdd, onRemove, testId, addLabel = "Add" }) => (
  <div data-testid={testId} className="v3-alabel">
    {label}
    {items.map((it, i) => (
      <span key={i} className="flex items-center gap-2">
        <input className="v3-in" value={it} onChange={(e) => onChange(i, e.target.value)} />
        {items.length > 1 && <button type="button" className="v3-icon-btn" onClick={() => onRemove(i)} aria-label={`Remove ${label.replace(" *", "").toLowerCase()} item`}><XIcon className="w-4 h-4" /></button>}
      </span>
    ))}
    <button type="button" className="v3-add" onClick={onAdd}><Plus className="w-3.5 h-3.5" /> {addLabel}</button>
  </div>
);
