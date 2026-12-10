import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useNavigationType, useLocation, Link, Navigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fetchReview, fetchReviews } from "../lib/api";
import { NO_FLAWS, getTier, getTierColor, getTierLabel, getRecommendLine } from "../lib/tier";
import { getElement, ElementBadge } from "../lib/elements";
import { ReviewCard } from "../components/ReviewCard";
import { heroArt, igdbImage } from "../lib/igdb";
import { awardBadge } from "../lib/awards";
import { awardsOut, byReviewDate, withCollectorNumbers } from "../lib/year";
import { CONTENT_TYPES } from "../lib/contentType";
import { ACQUIRED, DISCLOSURES } from "../lib/acquired";
import { FitArt, SectionHeading } from "../components/paper";
import { ReviewSkeleton } from "../components/ui/skeleton";
import { usePageTitle } from "../hooks/usePageTitle";
import { readMinutes } from "../lib/utils";

const toList = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);

const slugify = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";

/** The body's #, ## and ### headings with unique ids, keyed by their line so the rendered headings get the same ids. */
const tableOfContents = (markdown = "") => {
  const seen = new Map();
  const headings = [];
  let inFence = false;
  markdown.split("\n").forEach((line, i) => {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const match = !inFence && line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/);
    if (!match) return;
    const text = match[2].replace(/[*_`]/g, "").replace(/\[([^\]]*)]\([^)]*\)/g, "$1");
    const base = slugify(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    headings.push({ id: n ? `${base}-${n}` : base, text, level: Math.max(2, match[1].length), line: i + 1 });
  });
  return headings;
};

/**
 * Where the screenshots go: the starting lines of the paragraphs they follow, about a third and two thirds of the way
 * through the writing (or halfway with one shot), never in the closing Verdict section.
 */
const shotPlacements = (markdown = "", shots = []) => {
  const starts = [];
  let inFence = false;
  let prevBlank = true;
  for (const [i, line] of markdown.split("\n").entries()) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (!inFence && /^#{1,3}\s*verd?ict\s*$/i.test(line)) break;
    const blank = !line.trim();
    if (!inFence && !blank && prevBlank && !/^\s*(#|[-*+]\s|\d+\.\s|>|\||```)/.test(line)) starts.push(i + 1);
    prevBlank = blank;
  }
  const n = starts.length;
  const after = shots.length > 1 && n >= 7 ? [Math.floor(n / 3), Math.floor((2 * n) / 3)] : n >= 4 ? [Math.floor(n / 2)] : [];
  return new Map(after.map((p, k) => [starts[p - 1], shots[k]]).filter(([, id]) => id));
};

// the router calls the first page of a visit a "POP" too, so this tells a real back or forward apart from it
let poppedSinceLoad = false;
window.addEventListener("popstate", () => { poppedSinceLoad = true; });

export default function ReviewDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  // gone back or forward to, the review shows the same picks below it as before; any other visit picks again
  const cameBack = useNavigationType() === "POP" && poppedSinceLoad;
  const { review: passed, from } = useLocation().state || {};
  const [loaded, setLoaded] = useState(null);
  const [related, setRelated] = useState([]);
  const [neighbors, setNeighbors] = useState({});
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let live = true;
    const keptPicks = cameBack ? window.history.state?.relatedPicks : null;
    setNotFound(false); setNeighbors({}); setRelated([]);
    fetchReview(slug).then(async (fetched) => {
      // a link from before the review was renamed: move to its new address
      if (fetched.slug !== slug) {
        navigate(`/reviews/${fetched.slug}`, { replace: true });
        return;
      }
      // the review shows as soon as it's here; the next and previous links and the picks below fill in after
      setLoaded(fetched);
      const all = withCollectorNumbers(await fetchReviews());
      if (!live) return;
      const byDate = [...all].sort(byReviewDate);
      const at = byDate.findIndex((r) => r.slug === fetched.slug);
      setNeighbors({ older: byDate[at - 1], newer: at >= 0 ? byDate[at + 1] : undefined });
      const genreList = toList(fetched.genre);
      const seriesList = toList(fetched.series);
      const shared = (other) => toList(other.genre).filter((g) => genreList.includes(g)).length;
      const sameSeries = (other) => toList(other.series).some((s) => seriesList.includes(s));
      const picks = keptPicks
        ? keptPicks.map((s) => all.find((other) => other.slug === s)).filter(Boolean)
        : all
          .filter((other) => other.slug !== fetched.slug && (sameSeries(other) || shared(other) > 0))
          .map((other) => ({ other, score: (sameSeries(other) ? 10 : 0) + shared(other) + Math.random() }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 3)
          .map(({ other }) => other);
      setRelated(picks);
      window.history.replaceState({ ...window.history.state, relatedPicks: picks.map((r) => r.slug) }, "");
    }).catch((e) => { if (e?.status === 404) setNotFound(true); });
    return () => { live = false; };
  }, [slug]);

  // a review handed over by the card it was opened from shows straight away, while the page fetches the latest copy
  const viaCard = passed?.slug === slug;
  const review = loaded?.slug === slug ? loaded : viaCard ? passed : null;

  usePageTitle(review ? `${review.title} Review${review.rating ? ` · ${review.rating}/10` : ""}` : "Review");

  // the writing renders just after the header, so the page opens without a pause
  const body = useDeferredValue(review?.body, "");
  const toc = useMemo(() => tableOfContents(body), [body]);
  const shots = useMemo(() => shotPlacements(body, toList(review?.gallery)), [body, review?.gallery]);

  if (notFound) return <Navigate to="/reviews" replace />;

  if (!review) {
    return <ReviewSkeleton />;
  }

  const tier = getTier(review.rating, review);
  const tierColor = getTierColor(tier);
  const element = getElement(tier);
  const genres = toList(review.genre);
  const awards = awardsOut(review.date) ? toList(review.awards).map((a) => (typeof a === "string" ? { name: a } : a)).filter((a) => a?.name) : [];
  const cons = toList(review.cons);
  const cover = heroArt(review, "1080p");

  // opened from a card on Reviews, this goes back to it like the back button does, so the art shrinks into its card
  const backToReviews = (e) => {
    if (from !== "/reviews" || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(-1);
  };

  const idByLine = new Map(toc.map((h) => [h.line, h.id]));
  const heading = (Tag) => function Heading({ node, children }) {
    return <Tag id={idByLine.get(node?.position?.start.line)}>{children}</Tag>;
  };
  const paragraph = ({ node, children }) => {
    const shot = shots.get(node?.position?.start.line);
    return (
      <>
        <p>{children}</p>
        {shot && <figure className="review-shot"><FitArt src={igdbImage(shot, "1080p")} className="shot-img" lazy /></figure>}
      </>
    );
  };

  const basics = [
    ["Played", review.date],
    ["On", review.platform],
    ["Got it", ACQUIRED[review.acquired]],
    ["Time", review.playTime],
    ["Release", CONTENT_TYPES[review.contentType]],
    ["Read", review.body && `${readMinutes(review.body)} min`],
  ].filter(([, value]) => value);
  const tierName = tier === "★" ? "Favorite" : `${tier} · ${getTierLabel(tier)}`;
  const recommendLine = getRecommendLine(tier, review.recommended);

  return (
    <div className={viaCard ? undefined : "load-in"} style={{ "--tier": tierColor }}>
      <div className="review">
        <article className="review-column">
          <Link to="/reviews" className="back-link" onClick={backToReviews}><ArrowLeft aria-hidden="true" />All reviews</Link>

          <header key={review.slug} className={`review-hero${viaCard ? "" : " flipin d2"}`}>
            {/* the shadow sits on this wrapper, outside the frame the card-to-page grow clips, so it arrives with the page */}
            <div className="review-hero-mount">
              <div className={`review-hero-frame${viaCard ? " vt-art" : ""}`} data-slug={review.slug}>
                {cover && <img src={cover} alt="" className="review-hero-art" onLoad={(e) => e.currentTarget.classList.add("is-loaded")} />}
                {review.rating && <b className="review-hero-score logo-type" aria-label={`Grade ${review.rating} out of 10`}>{review.rating}</b>}
              </div>
            </div>
            <div className="review-hero-text">
              <span className="review-hero-tier"><ElementBadge element={element} />{tierName}</span>
              <h1 className="review-hero-title logo-type">{review.title}</h1>
              {review.summary && <p className="review-hero-notes">{review.summary}</p>}
              <dl className="review-hero-facts">
                {basics.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              </dl>
              {genres.length > 0 && (
                <ul className="review-hero-genres" aria-label="Genres">{genres.map((g) => <li key={g}>{g}</li>)}</ul>
              )}
              {DISCLOSURES[review.acquired] && <p className="review-disclosure">{DISCLOSURES[review.acquired]}</p>}
              {awards.length > 0 && (
                <ul className="review-hero-awards" aria-label="Awards">
                  {awards.map((a) => {
                    const { Icon, color } = awardBadge(a.name);
                    return (
                      <li key={a.name}>
                        <Link to="/awards"><span className="badge" style={{ "--b": color }} aria-hidden="true"><Icon /></span>{a.name}</Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </header>

          {body && (
            <div className="prose">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ h1: heading("h2"), h2: heading("h2"), h3: heading("h3"), p: paragraph }}>{body}</ReactMarkdown>
            </div>
          )}

          <section className="ledger" aria-label="Pros, cons and score">
            {review.pros?.length > 0 && (
              <div className="is-pro">
                <h2>Pros</h2>
                <ul>{review.pros.map((pro, i) => <li key={i}>{pro}</li>)}</ul>
              </div>
            )}
            {cons.length > 0 && (
              <div className="is-con">
                <h2>Cons</h2>
                {/* "Hard to point to any real flaws" is saved as a con; it shows as a Flawless label in the same holo foil as the best cards */}
                <ul>{cons.map((con, i) => (con === NO_FLAWS ? <li key={i} className="is-flawless"><span className="foil-label">Flawless</span></li> : <li key={i}>{con}</li>))}</ul>
              </div>
            )}
            <div className="signoff">
              <b className="logo-type">{review.rating}</b>
              <div>
                <span className="signoff-tier">{tierName}</span>
                {recommendLine && <p>{recommendLine}</p>}
              </div>
              <Link to="/guidelines" className="signoff-how">How I score</Link>
            </div>
          </section>

          {(neighbors.older || neighbors.newer) && (
            <nav className="review-nav" aria-label="More reviews">
              {neighbors.older && (
                <Link to={`/reviews/${neighbors.older.slug}`} className="is-older"><small><ArrowLeft aria-hidden="true" />Older review</small><b>{neighbors.older.title}</b></Link>
              )}
              {neighbors.newer && (
                <Link to={`/reviews/${neighbors.newer.slug}`} className="is-newer"><small>Newer review<ArrowRight aria-hidden="true" /></small><b>{neighbors.newer.title}</b></Link>
              )}
            </nav>
          )}
        </article>

      </div>

      {related.length > 0 && (
        <section className="section related">
          <SectionHeading>You might also like</SectionHeading>
          <div className="card-grid card-row">
            {related.map((r) => <ReviewCard key={r.slug} review={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
