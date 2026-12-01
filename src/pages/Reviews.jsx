import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { TextBox, PaperButton, PageHead } from "../components/paper";
import { PackOpener } from "../components/PackOpener";
import { LoadingCard, ReviewCard } from "../components/ReviewCard";
import { getElement, ElementBadge } from "../lib/elements";
import { PlatformIcon } from "../components/PlatformIcon";
import { fetchReviews } from "../lib/api";
import { TIERS, getTier, getTierLabel, compareReviewsByRank } from "../lib/tier";
import { usePageTitle } from "../hooks/usePageTitle";

const SORTS = ["recent", "oldest", "standing", "score-desc", "score-asc", "a-z"];
const VERDICTS = ["all", "recommended", "avoid"];
const TIER_SLUG = { "★": "favorite", "S+": "splus", "S": "s", "A": "a", "B": "b", "C": "c", "D": "d", "F": "f" };

const parseTiers = (param) => {
  const slugs = param.split(",");
  return TIERS.filter((t) => slugs.includes(TIER_SLUG[t]));
};

// the platform list is grouped by family, in this order; anything not listed goes under Other
const PLATFORM_FAMILIES = [
  ["Nintendo", ["Switch 2", "Switch", "Wii U", "Wii", "GameCube", "N64", "SNES", "NES", "3DS", "DS", "Game Boy Advance", "Game Boy Color", "Game Boy"]],
  ["PlayStation", ["PS5", "PS4", "PS3", "PS2", "PlayStation", "PS Vita", "PSP"]],
  ["Xbox", ["Xbox Series X|S", "Xbox One", "Xbox 360", "Xbox"]],
  ["PC", ["PC"]],
];

const groupPlatforms = (platforms) => {
  const groups = PLATFORM_FAMILIES.map(([family, members]) => [family, members.filter((m) => platforms.includes(m))]);
  const known = new Set(PLATFORM_FAMILIES.flatMap(([, members]) => members));
  groups.push(["Other", platforms.filter((p) => !known.has(p))]);
  return groups.filter(([, members]) => members.length > 0);
};

/**
 * The platform filter: one button like the other dropdowns, opening a list grouped by family where any number of
 * platforms can be ticked. It closes on a click outside or Escape.
 */
function PlatformMenu({ platforms, picked, onToggle, onClear, disabled }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const label = picked.length === 0 ? "All platforms" : picked.length === 1 ? picked[0] : `${picked.length} platforms`;
  return (
    <div className="platform-menu" ref={box}>
      <button type="button" className="field select" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="true" disabled={disabled}>
        <span>{label}</span>
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <div className="select-menu platform-list" role="group" aria-label="Platforms">
          {groupPlatforms(platforms).map(([family, members]) => (
            <div key={family} className="platform-family">
              <span className="lbl">{family}</span>
              {members.map((platform) => {
                const on = picked.includes(platform);
                return (
                  <button key={platform} type="button" role="menuitemcheckbox" aria-checked={on} onClick={() => onToggle(platform)} className={`platform-option${on ? " is-on" : ""}`}>
                    <PlatformIcon platform={platform} />
                    <span>{platform}</span>
                    {on && <Check className="h-4 w-4" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          ))}
          {picked.length > 0 && <button type="button" className="clear" onClick={onClear}>Clear platforms</button>}
        </div>
      )}
    </div>
  );
}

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
  const collection = useMemo(() => TIERS.map((tier) => ({ tier, count: allReviews.filter((r) => getTier(r.rating, r) === tier).length })), [allReviews]);

  const activeCount = (platformFiltered ? 1 : 0) + selectedGenres.length + (tierFiltered ? 1 : 0) + (query ? 1 : 0) + (verdict !== "all" ? 1 : 0);

  return (
    <div>
      <PageHead title="Reviews">
        Every game I've finished, written up in full.
        {latestReview?.date ? (
          <> The latest one is <Link to={`/reviews/${latestReview.slug}`} className="link">{latestReview.title}</Link>, from {latestReview.date}.</>
        ) : loading && (
          <> The latest one is <span className="skel-line is-inline" />.</>
        )}
      </PageHead>

      {/* while loading, the panel already shows with blank counts, so the page below doesn't drop when it fills in */}
      {(loading || allReviews.length > 0) && (
        <section className="collection flipin d3" aria-label="My collection">
          <p className="collection-total"><b className="logo-type">{loading ? "–" : allReviews.length}</b> cards in my collection</p>
          <div className="collection-els">
            {collection.map(({ tier, count }) => {
              const element = getElement(tier);
              const on = tierFiltered && selectedTiers.includes(tier);
              return (
                <button key={tier} type="button" onClick={() => toggleTier(tier)} aria-pressed={on} disabled={loading}
                  title={`${count} ${element.name} ${count === 1 ? "card" : "cards"} (${getTierLabel(tier)})`}
                  className={`collection-el${on ? " is-on" : ""}${count === 0 && !loading ? " is-empty" : ""}`}>
                  <ElementBadge element={element} />
                  <b>{loading ? "–" : count}</b>
                  <small>{element.name}</small>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="section menu-panel flipin d4">
        <div className="fields">
          <label className="field search">
            <Search className="w-4 h-4" aria-hidden="true" />
            <input placeholder="Search reviews…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search reviews" />
          </label>
          <PlatformMenu platforms={PLATFORMS} picked={platformFiltered ? pickedPlatforms : []} onToggle={togglePlatform} onClear={() => setParam({ platform: "" })} disabled={loading} />
          <Select value={selectedGenres[0] ?? "all"} onValueChange={(v) => setSelectedGenres(v === "all" ? [] : [v])}>
            <SelectTrigger aria-label="Genre" className="field select"><SelectValue placeholder="All genres" /></SelectTrigger>
            <SelectContent className="select-menu">
              <SelectItem value="all">All genres</SelectItem>
              {GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={verdict} onValueChange={setVerdict}>
            <SelectTrigger aria-label="Verdict" className="field select"><SelectValue /></SelectTrigger>
            <SelectContent className="select-menu">
              <SelectItem value="all">All verdicts</SelectItem>
              <SelectItem value="recommended">Recommended</SelectItem>
              <SelectItem value="avoid">Avoid</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger aria-label="Sort order" className="field select"><SelectValue /></SelectTrigger>
            <SelectContent className="select-menu">
              <SelectItem value="recent">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="standing">Best ranked</SelectItem>
              <SelectItem value="score-desc">Highest score</SelectItem>
              <SelectItem value="score-asc">Lowest score</SelectItem>
              <SelectItem value="a-z">A → Z</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {activeCount > 0 && (
          <div className="filter-tags" aria-label="Active filters">
            {tierFiltered && selectedTiers.map((tier) => (
              <button key={tier} type="button" className="filter-tag" onClick={() => toggleTier(tier)}>{getTierLabel(tier)} <X className="w-3.5 h-3.5" aria-label="remove" /></button>
            ))}
            {platformFiltered && pickedPlatforms.map((platform) => (
              <button key={platform} type="button" className="filter-tag" onClick={() => togglePlatform(platform)}>{platform} <X className="w-3.5 h-3.5" aria-label="remove" /></button>
            ))}
            {selectedGenres.map((g) => (
              <button key={g} type="button" className="filter-tag" onClick={() => setSelectedGenres([])}>{g} <X className="w-3.5 h-3.5" aria-label="remove" /></button>
            ))}
            {verdict !== "all" && (
              <button type="button" className="filter-tag" onClick={() => setVerdict("all")}>{verdict === "recommended" ? "Recommended" : "Avoid"} <X className="w-3.5 h-3.5" aria-label="remove" /></button>
            )}
            {query && (
              <button type="button" className="filter-tag" onClick={() => setQuery("")}>“{query}” <X className="w-3.5 h-3.5" aria-label="remove" /></button>
            )}
            <button type="button" onClick={clearAll} className="clear">Clear all</button>
          </div>
        )}
      </section>

      <div className="count-row">
        <span>{loading ? "Loading reviews…" : <><b>{filtered.length}</b> {filtered.length === 1 ? "review" : "reviews"}</>}</span>
        <span className="count-tools">
          <PackOpener reviews={allReviews}>
            {(open) => <PaperButton className="is-small" onClick={open} disabled={loading}>Open a pack</PaperButton>}
          </PackOpener>
        </span>
      </div>

      {loading ? (
        <div className="card-grid" aria-label="Loading reviews">
          {Array.from({ length: 8 }, (_, i) => <LoadingCard key={i} />)}
        </div>
      ) : loadFailed ? (
        <TextBox className="intro">I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
      ) : filtered.length === 0 ? (
        <TextBox className="intro">
          No reviews match those filters. Try changing or <button type="button" onClick={clearAll} className="link">clearing them</button>.
        </TextBox>
      ) : (
        <>
          <div className="card-grid">
            {paginated.map((r, i) => (
              <div key={r.slug} className={`flipin d${(i % 6) + 1}`}><ReviewCard review={r} /></div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="pager" aria-label="Pages">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="pg is-arrow" aria-label="Previous page">◀</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                .reduce((acc, p, idx, arr) => { if (idx > 0 && p - arr[idx - 1] > 1) acc.push("…"); acc.push(p); return acc; }, [])
                .map((p, i) => p === "…" ? (
                  <span key={`e-${i}`} className="pg-gap">…</span>
                ) : (
                  <button key={p} type="button" onClick={() => setPage(p)} aria-current={page === p ? "page" : undefined} className={`pg${page === p ? " is-on" : ""}`}>{p}</button>
                ))}
              <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="pg is-arrow" aria-label="Next page">▶</button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
