import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Blossom } from "../components/ui/decor";
import { SectionHeading, TextBox, PaperButton } from "../components/v3/paper";
import { PackOpener } from "../components/PackOpener";
import { BlogPost } from "../components/v3/BlogPost";
import { ReviewCard } from "../components/ReviewCard";
import { getElement, ElementBadge } from "../lib/elements";
import { PlatformIcon } from "../components/PlatformIcon";
import { fetchReviews } from "../lib/api";
import { TIERS, getTier, getTierColor, getTierLabel, compareReviewsByRank } from "../lib/tier";
import { usePageTitle } from "../hooks/usePageTitle";

const SORTS = ["recent", "oldest", "standing", "score-desc", "score-asc", "a-z"];
const VERDICTS = ["all", "recommended", "avoid"];
const TIER_SLUG = { "★": "favorite", "S+": "splus", "S": "s", "A": "a", "B": "b", "C": "c", "D": "d", "F": "f" };

const VIEW_KEY = "patepic-reviews-view";

const readView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "cards";
  } catch {
    return "cards";
  }
};

const parseTiers = (param) => {
  const slugs = param.split(",");
  return TIERS.filter((t) => slugs.includes(TIER_SLUG[t]));
};

let restoreChecked = false;

const openedFromRestoredTab = () => {
  if (restoreChecked) return false;
  restoreChecked = true;
  return performance.getEntriesByType("navigation")[0]?.type === "back_forward";
};

export default function Reviews() {
  usePageTitle("Reviews");
  const [allReviews, setAllReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [params, setParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);
  const [view, setView] = useState(readView);
  const chooseView = (next) => {
    setView(next);
    try { localStorage.setItem(VIEW_KEY, next); } catch { /* the choice just isn't remembered */ }
  };

  useEffect(() => {
    if (openedFromRestoredTab() && window.location.search) setParams({}, { replace: true });
  }, [setParams]);

  const setParam = useCallback((changes) => {
    const next = new URLSearchParams(window.location.search);
    if (!("page" in changes)) next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  }, [setParams]);

  const query = params.get("q") || "";
  const platformParam = params.get("platform") || "";
  const genreParam = params.get("genre") || "";
  const tierParam = params.get("tier") || "";
  const sort = SORTS.includes(params.get("sort")) ? params.get("sort") : "recent";
  const verdict = VERDICTS.includes(params.get("verdict")) ? params.get("verdict") : "all";
  const requestedPage = Math.max(1, parseInt(params.get("page"), 10) || 1);
  const selectedGenres = useMemo(() => (genreParam ? [genreParam] : []), [genreParam]);
  const pickedTiers = useMemo(() => parseTiers(tierParam), [tierParam]);
  const tierFiltered = pickedTiers.length > 0 && pickedTiers.length < TIERS.length;
  const selectedTiers = tierFiltered ? pickedTiers : TIERS;

  const setQuery = (value) => setParam({ q: value });
  const setSelectedGenres = (list) => setParam({ genre: list[0] || "" });
  const toggleTier = (tier) => {
    const live = parseTiers(new URLSearchParams(window.location.search).get("tier") || "");
    const picked = live.length < TIERS.length ? live : [];
    const next = picked.includes(tier) ? picked.filter((t) => t !== tier) : [...picked, tier];
    const list = TIERS.filter((t) => next.includes(t));
    setParam({ tier: list.length < TIERS.length ? list.map((t) => TIER_SLUG[t]).join(",") : "" });
  };
  const setSort = (value) => setParam({ sort: value === "recent" ? "" : value });
  const setVerdict = (value) => setParam({ verdict: value === "all" ? "" : value });
  const setPage = (next) => {
    const value = typeof next === "function" ? next(page) : next;
    setParam({ page: value > 1 ? String(value) : "" });
  };
  const PAGE_SIZE = 12;

  useEffect(() => {
    fetchReviews()
      .then((d) => setAllReviews(Array.isArray(d) ? d : (d?.items ?? [])))
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const PLATFORMS = useMemo(() => [...new Set(allReviews.map((r) => r.platform).filter(Boolean))].sort(), [allReviews]);
  const pickedPlatforms = useMemo(() => PLATFORMS.filter((p) => platformParam.split(",").includes(p)), [PLATFORMS, platformParam]);
  const platformFiltered = pickedPlatforms.length > 0 && pickedPlatforms.length < PLATFORMS.length;
  const togglePlatform = (platform) => {
    const live = (new URLSearchParams(window.location.search).get("platform") || "").split(",");
    const picked = PLATFORMS.filter((p) => live.includes(p));
    const current = picked.length < PLATFORMS.length ? picked : [];
    const next = current.includes(platform) ? current.filter((p) => p !== platform) : [...current, platform];
    setParam({ platform: next.length < PLATFORMS.length ? PLATFORMS.filter((p) => next.includes(p)).join(",") : "" });
  };
  const GENRES = useMemo(() => [...new Set(allReviews.flatMap((r) => Array.isArray(r.genre) ? r.genre : [r.genre]))].filter(Boolean).sort(), [allReviews]);

  const filtered = useMemo(() => {
    let res = allReviews.filter((r) => {
      const q = query.trim().toLowerCase();
      const title = (r.title || "").toLowerCase();
      const platform = (r.platform || "").toLowerCase();
      const genres = Array.isArray(r.genre) ? r.genre : r.genre ? [r.genre] : [];
      const genreText = genres.join(" ").toLowerCase();
      if (q && !title.includes(q) && !platform.includes(q) && !genreText.includes(q)) return false;
      if (platformFiltered && !pickedPlatforms.includes(r.platform)) return false;
      if (selectedGenres.length && !genres.some((g) => selectedGenres.includes(g))) return false;
      if (!selectedTiers.includes(getTier(r.rating, r))) return false;
      if (verdict === "recommended" && r.recommended !== "yes") return false;
      if (verdict === "avoid" && r.recommended !== "no") return false;
      return true;
    });
    if (sort === "standing") res = [...res].sort(compareReviewsByRank);
    if (sort === "recent") res = [...res].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    if (sort === "oldest") res = [...res].sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
    if (sort === "score-desc") res = [...res].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    if (sort === "score-asc") res = [...res].sort((a, b) => Number(a.rating || 0) - Number(b.rating || 0));
    if (sort === "a-z") res = [...res].sort((a, b) => a.title.localeCompare(b.title));
    return res;
  }, [allReviews, query, platformFiltered, pickedPlatforms, selectedGenres, selectedTiers, sort, verdict]);

  const latestReview = useMemo(() => [...allReviews].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))[0], [allReviews]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const page = Math.min(requestedPage, Math.max(1, totalPages));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const clearAll = () => setParam({ q: "", platform: "", genre: "", tier: "", verdict: "", sort: "" });
  // the whole collection, counted per element; each one filters the list to that tier
  const collection = useMemo(() => TIERS.map((tier) => ({ tier, count: allReviews.filter((r) => getTier(r.rating, r) === tier).length })), [allReviews]);

  const activeCount = (platformFiltered ? 1 : 0) + selectedGenres.length + (tierFiltered ? 1 : 0) + (query ? 1 : 0) + (verdict !== "all" ? 1 : 0);

  return (
    <div>
      <SectionHeading as="h1" className="v3-page-title flipin d2">Reviews</SectionHeading>
      <TextBox className="v3-intro flipin d3">
        Every game I've finished, written up in full.
        {latestReview?.date && (
          <> The latest one is <Link to={`/reviews/${latestReview.slug}`} className="v3-link">{latestReview.title}</Link>, from {latestReview.date}.</>
        )}
      </TextBox>

      {!loading && allReviews.length > 0 && (
        <section className="v3-collection flipin d3" aria-label="My collection">
          <p className="v3-collection-total"><b className="logo-type">{allReviews.length}</b> cards in my collection</p>
          <div className="v3-collection-els">
            {collection.map(({ tier, count }) => {
              const element = getElement(tier);
              const on = tierFiltered && selectedTiers.includes(tier);
              return (
                <button key={tier} type="button" onClick={() => toggleTier(tier)} aria-pressed={on}
                  title={`${count} ${element.name} ${count === 1 ? "card" : "cards"} (${getTierLabel(tier)})`}
                  className={`v3-collection-el${on ? " is-on" : ""}${count === 0 ? " is-empty" : ""}`}>
                  <ElementBadge element={element} />
                  <b>{count}</b>
                  <small>{element.name}</small>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="v3-section v3-menu-panel flipin d4">
        <Blossom detailed className="phc-blossom v3-panel-blossom text-mango-yellow" />
        <div className="v3-fields">
          <label className="v3-field v3-search">
            <Search className="w-4 h-4" aria-hidden="true" />
            <input placeholder="Search reviews…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search reviews" />
          </label>
          <Select value={verdict} onValueChange={setVerdict}>
            <SelectTrigger aria-label="Verdict" className="v3-field v3-select"><SelectValue /></SelectTrigger>
            <SelectContent className="v3-select-menu">
              <SelectItem value="all">All verdicts</SelectItem>
              <SelectItem value="recommended">✓ Recommended</SelectItem>
              <SelectItem value="avoid">✕ Avoid</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedGenres[0] ?? "all"} onValueChange={(v) => setSelectedGenres(v === "all" ? [] : [v])}>
            <SelectTrigger aria-label="Genre" className="v3-field v3-select"><SelectValue placeholder="All genres" /></SelectTrigger>
            <SelectContent className="v3-select-menu">
              <SelectItem value="all">All genres</SelectItem>
              {GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger aria-label="Sort order" className="v3-field v3-select"><SelectValue /></SelectTrigger>
            <SelectContent className="v3-select-menu">
              <SelectItem value="recent">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="standing">Best ranked</SelectItem>
              <SelectItem value="score-desc">Highest score</SelectItem>
              <SelectItem value="score-asc">Lowest score</SelectItem>
              <SelectItem value="a-z">A → Z</SelectItem>
            </SelectContent>
          </Select>
          <button type="button" onClick={() => setMobileFilters(!mobileFilters)} className="v3-field v3-filters-toggle" aria-expanded={mobileFilters}>
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" /> Filters
            {activeCount > 0 && <span className="v3-count-badge">{activeCount}</span>}
          </button>
        </div>

        <div className={`v3-filter-rows${mobileFilters ? " is-open" : ""}`}>
          <div className="v3-chips" role="group" aria-label="Filter by tier">
            <span className="v3-lbl">Tier</span>
            {TIERS.map((tier) => {
              const on = tierFiltered && selectedTiers.includes(tier);
              return (
                <button key={tier} type="button" onClick={() => toggleTier(tier)} aria-pressed={on} aria-label={getTierLabel(tier)} title={getTierLabel(tier)}
                  style={{ "--c": getTierColor(tier) }} className={`v3-chip-tier${on ? " is-on" : ""}`}>
                  {tier}
                </button>
              );
            })}
          </div>
          <div className="v3-chips" role="group" aria-label="Filter by platform">
            <span className="v3-lbl">Platform</span>
            {PLATFORMS.map((platform) => {
              const on = platformFiltered && pickedPlatforms.includes(platform);
              return (
                <button key={platform} type="button" onClick={() => togglePlatform(platform)} aria-pressed={on} className={`v3-chip-platform${on ? " is-on" : ""}`}>
                  <PlatformIcon platform={platform} />
                  {platform}
                </button>
              );
            })}
            {(activeCount > 0 || sort !== "recent") && (
              <button type="button" onClick={clearAll} className="v3-clear">Clear all <X className="w-3.5 h-3.5" aria-hidden="true" /></button>
            )}
          </div>
        </div>
      </section>

      <div className="v3-count-row">
        <span>{loading ? "Loading reviews…" : <><b>{filtered.length}</b> {filtered.length === 1 ? "review" : "reviews"}</>}</span>
        <span className="v3-count-tools">
          <PackOpener reviews={allReviews}>
            {(open) => <PaperButton className="is-small" onClick={open} disabled={loading}>Open a pack</PaperButton>}
          </PackOpener>
          <span className="v3-toggle" role="group" aria-label="View">
            {["cards", "list"].map((v) => (
              <button key={v} type="button" aria-pressed={view === v} className={view === v ? "is-on" : undefined} onClick={() => chooseView(v)}>
                {v === "cards" ? "Cards" : "List"}
              </button>
            ))}
          </span>
        </span>
      </div>

      {loading ? (
        <div className="v3-card-grid" aria-label="Loading reviews">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="v3-skel aspect-[5/8]" />)}
        </div>
      ) : loadFailed ? (
        <TextBox className="v3-intro">I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
      ) : filtered.length === 0 ? (
        <TextBox className="v3-intro">
          No reviews match those filters. Try changing or <button type="button" onClick={clearAll} className="v3-link">clearing them</button>.
        </TextBox>
      ) : (
        <>
          {view === "cards" ? (
            <div className="v3-card-grid">
              {paginated.map((r, i) => (
                <div key={r.slug} className={`flipin d${(i % 6) + 1}`}><ReviewCard review={r} /></div>
              ))}
            </div>
          ) : (
            <div className="v3-read">
              {paginated.map((r) => <BlogPost key={r.slug} review={r} />)}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="v3-pager" aria-label="Pages">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="v3-pg is-arrow" aria-label="Previous page">◀</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                .reduce((acc, p, idx, arr) => { if (idx > 0 && p - arr[idx - 1] > 1) acc.push("…"); acc.push(p); return acc; }, [])
                .map((p, i) => p === "…" ? (
                  <span key={`e-${i}`} className="v3-pg-gap">…</span>
                ) : (
                  <button key={p} type="button" onClick={() => setPage(p)} aria-current={page === p ? "page" : undefined} className={`v3-pg${page === p ? " is-on" : ""}`}>{p}</button>
                ))}
              <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="v3-pg is-arrow" aria-label="Next page">▶</button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
