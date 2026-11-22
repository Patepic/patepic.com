import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link, Navigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fetchReview, fetchReviews } from "../lib/api";
import { NO_FLAWS, getTier, getTierColor, getTierLabel } from "../lib/tier";
import { getElement, ElementBadge } from "../lib/elements";
import { ReviewCard } from "../components/ReviewCard";
import { cardArt, heroArt, igdbImage } from "../lib/igdb";
import { awardBadge } from "../lib/awards";
import { byReviewDate } from "../lib/year";
import { CONTENT_TYPES } from "../lib/contentType";
import { ACQUIRED, DISCLOSURES } from "../lib/acquired";
import { PlatformIcon } from "../components/PlatformIcon";
import { FitArt, SectionHeading } from "../components/paper";
import { ReviewSkeleton } from "../components/ui/skeleton";
import { usePageTitle } from "../hooks/usePageTitle";
import { readMinutes } from "../lib/utils";

const toList = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);
// how many other games from the same series the margin lists
const SERIES_IN_MARGIN = 5;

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

/** Highlights the section being read: the last heading scrolled past, or the final one at the bottom of the page. */
function useActiveHeading(ids) {
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!ids.length) return undefined;
    const update = () => {
      const headings = ids.map((id) => document.getElementById(id)).filter(Boolean);
      if (!headings.length) return;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = headings.filter((h) => h.getBoundingClientRect().top <= 160);
      setActive((atBottom ? headings.at(-1) : passed.at(-1) ?? headings[0]).id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [ids]);
  return active;
}

export default function ReviewDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [review, setReview] = useState(null);
  const [related, setRelated] = useState([]);
  const [seriesMates, setSeriesMates] = useState([]);
  const [neighbors, setNeighbors] = useState({});
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setLoading(true); setNotFound(false);
    fetchReview(slug).then(async (fetched) => {
      // a link from before the review was renamed: move to its new address
      if (fetched.slug !== slug) {
        navigate(`/reviews/${fetched.slug}`, { replace: true });
        return;
      }
      setReview(fetched);
      const all = await fetchReviews();
      const byDate = [...all].sort(byReviewDate);
      const at = byDate.findIndex((r) => r.slug === fetched.slug);
      setNeighbors({ older: byDate[at - 1], newer: at >= 0 ? byDate[at + 1] : undefined });
      const genreList = toList(fetched.genre);
      const shared = (other) => toList(other.genre).filter((g) => genreList.includes(g)).length;
      setRelated(all
        .filter((other) => other.slug !== fetched.slug && shared(other) > 0)
        .map((other) => ({ other, score: shared(other) + Math.random() }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(({ other }) => other));
      // the rest of the series, best first, for the margin beside the review
      const seriesList = toList(fetched.series);
      setSeriesMates(all
        .filter((other) => other.slug !== fetched.slug && toList(other.series).some((s) => seriesList.includes(s)))
        .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0))
        .slice(0, SERIES_IN_MARGIN));
    }).catch((e) => { if (e?.response?.status === 404) setNotFound(true); }).finally(() => setLoading(false));
  }, [slug]);

  usePageTitle(review ? `${review.title} review${review.rating ? ` · ${review.rating}/10` : ""}` : "Review");

  const body = review?.body;
  const toc = useMemo(() => tableOfContents(body), [body]);
  const shots = useMemo(() => shotPlacements(body, toList(review?.gallery)), [body, review?.gallery]);
  const tocIds = useMemo(() => (loading ? [] : toc.map((h) => h.id)), [toc, loading]);
  const activeId = useActiveHeading(tocIds);

  if (notFound) return <Navigate to="/reviews" replace />;

  if (loading || !review) {
    return <ReviewSkeleton />;
  }

  const tier = getTier(review.rating, review);
  const tierColor = getTierColor(tier);
  const element = getElement(tier);
  const genres = toList(review.genre).join(", ");
  const awards = toList(review.awards).map((a) => (typeof a === "string" ? { name: a } : a)).filter((a) => a?.name);
  const cons = toList(review.cons);
  const cover = heroArt(review);

  const idByLine = new Map(toc.map((h) => [h.line, h.id]));
  const heading = (Tag) => function Heading({ node, children }) {
    return <Tag id={idByLine.get(node?.position?.start.line)}>{children}</Tag>;
  };
  // a paragraph a screenshot follows gets it right after, framed like the art up top
  const paragraph = ({ node, children }) => {
    const shot = shots.get(node?.position?.start.line);
    return (
      <>
        <p>{children}</p>
        {shot && <figure className="review-shot"><FitArt src={igdbImage(shot, "720p")} className="shot-img" lazy /></figure>}
      </>
    );
  };

  const facts = [
    review.platform && { label: "Played on", value: <><PlatformIcon platform={review.platform} />{review.platform}</> },
    ACQUIRED[review.acquired] && { label: "How I got it", value: ACQUIRED[review.acquired] },
    genres && { label: toList(review.genre).length === 1 ? "Genre" : "Genres", value: genres },
    CONTENT_TYPES[review.contentType] && { label: "Type", value: CONTENT_TYPES[review.contentType] },
    review.playTime && { label: "Play time", value: review.playTime },
    review.recommended && { label: "Verdict", value: review.recommended === "no" ? "Not recommended" : "Recommended" },
    awards.length > 0 && { label: awards.length === 1 ? "Award" : "Awards", value: awards.map((a) => <Link key={a.name} to="/awards" className="link">{a.name}</Link>) },
  ].filter(Boolean);
  const tierName = tier === "★" ? "Favorite" : `${tier} · ${getTierLabel(tier)}`;

  return (
    <div className="load-in" style={{ "--tier": tierColor }}>
      <div className="review">
        <article className="review-column">
          <Link to="/reviews" className="back-link"><ArrowLeft aria-hidden="true" />All reviews</Link>

          {/* the review is a grading: a label like the one on a graded card's case, then the card's art under it */}
          <header className="slab flipin d2">
            <div className="slab-label">
              <div className="slab-main">
                {review.date && <p className="slab-kicker">{review.date}</p>}
                <h1 className="slab-title">{review.title}</h1>
                <dl className="slab-facts">
                  {facts.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                {/* the short version, written on the label like a grader's note on the card */}
                {DISCLOSURES[review.acquired] && <p className="slab-disclosure">{DISCLOSURES[review.acquired]}</p>}
                {review.summary && (
                  <div className="slab-notes">
                    <small>Grader's notes</small>
                    <p>{review.summary}</p>
                  </div>
                )}
              </div>
              <div className="slab-grade">
                <small>Grade</small>
                <b className="logo-type">{review.rating}</b>
                <span>{tierName}</span>
                <span className="slab-element"><ElementBadge element={element} />{element.name}</span>
                <Link to="/guidelines" className="slab-how">How I score</Link>
              </div>
            </div>
            <figure className="slab-art">
              <FitArt src={cover} className="slab-img" />
            </figure>
          </header>

          {body && (
            <>
              {/* marks where the writing starts, set like the slab's kicker */}
              <p className="review-kicker">{readMinutes(body)} min read</p>
              <div className="prose">
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ h1: heading("h2"), h2: heading("h2"), h3: heading("h3"), p: paragraph }}>{body}</ReactMarkdown>
              </div>
            </>
          )}

          {/* the pros and cons, then the review signs off with the big score, the tier, whether I'd recommend it and any awards */}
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
                {review.recommended && <p>{review.recommended === "no" ? "I wouldn't recommend it." : "I'd recommend it."}</p>}
              </div>
              {awards.length > 0 && (
                <ul className="signoff-awards" aria-label="Awards">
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

        {(toc.length > 1 || seriesMates.length > 0) && (
          <aside className="review-margin">
            {toc.length > 1 && (
              <nav className="toc" aria-label="On this page">
                <b>On this page</b>
                {toc.map((h) => (
                  <a key={h.id} href={`#${h.id}`} className={`${h.level === 3 ? "is-sub " : ""}${activeId === h.id ? "is-on" : ""}`} aria-current={activeId === h.id ? "location" : undefined}>
                    {h.text}
                  </a>
                ))}
              </nav>
            )}
            {seriesMates.length > 0 && (
              <nav className="series-list" aria-label={`More ${toList(review.series)[0]} reviews`}>
                <b>More {toList(review.series)[0]}</b>
                {seriesMates.map((r) => (
                  <Link key={r.slug} to={`/reviews/${r.slug}`}>
                    {cardArt(r, "cover_small") ? <img src={cardArt(r, "cover_small")} alt="" loading="lazy" /> : <span className="series-blank" />}
                    <span>{r.title}</span>
                    {r.rating && <b>{r.rating}</b>}
                  </Link>
                ))}
              </nav>
            )}
          </aside>
        )}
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
