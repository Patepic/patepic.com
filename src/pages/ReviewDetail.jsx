import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link, Navigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fetchReview, fetchReviews } from "../lib/api";
import { NO_FLAWS, getTier, getTierColor, getTierLabel } from "../lib/tier";
import { getElement, ElementBadge } from "../lib/elements";
import { ReviewCard } from "../components/ReviewCard";
import { heroArt } from "../lib/igdb";
import { CONTENT_TYPES } from "../lib/contentType";
import { PlatformIcon } from "../components/PlatformIcon";
import { FitArt, SectionHeading } from "../components/paper";
import { usePageTitle } from "../hooks/usePageTitle";

const readMinutes = (markdown = "") => Math.max(1, Math.ceil(markdown.split(/\s+/).filter(Boolean).length / 200));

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
      const genreList = toList(fetched.genre);
      const shared = (other) => toList(other.genre).filter((g) => genreList.includes(g)).length;
      setRelated(all
        .filter((other) => other.slug !== fetched.slug && shared(other) > 0)
        .map((other) => ({ other, score: shared(other) + Math.random() }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(({ other }) => other));
    }).catch((e) => { if (e?.response?.status === 404) setNotFound(true); }).finally(() => setLoading(false));
  }, [slug]);

  usePageTitle(review ? `${review.title} review${review.rating ? ` · ${review.rating}/10` : ""}` : "Review");

  const toc = useMemo(() => tableOfContents(review?.body), [review?.body]);
  const tocIds = useMemo(() => (loading ? [] : toc.map((h) => h.id)), [toc, loading]);
  const activeId = useActiveHeading(tocIds);

  if (notFound) return <Navigate to="/reviews" replace />;

  if (loading || !review) {
    return (
      <div className="review" aria-label="Loading the review">
        <div className="review-column"><div className="skel h-40" /><div className="skel aspect-[16/9] mt-4" /><div className="skel h-24 mt-6" /><div className="skel h-96 mt-6" /></div>
      </div>
    );
  }

  const tier = getTier(review.rating, review);
  const tierColor = getTierColor(tier);
  const element = getElement(tier);
  const genres = toList(review.genre).join(", ");
  const awards = toList(review.awards).map((a) => (typeof a === "string" ? { name: a } : a)).filter((a) => a?.name);
  // "Hard to point to any real flaws" is saved as a con; it shows as a Flawless stamp instead of a list item
  const cons = toList(review.cons).filter((con) => con !== NO_FLAWS);
  const flawless = cons.length === 0 && toList(review.cons).includes(NO_FLAWS);
  const cover = heroArt(review);

  const idByLine = new Map(toc.map((h) => [h.line, h.id]));
  const heading = (Tag) => function Heading({ node, children }) {
    return <Tag id={idByLine.get(node?.position?.start.line)}>{children}</Tag>;
  };

  const facts = [
    review.platform && { label: "Platform", value: <><PlatformIcon platform={review.platform} />{review.platform}</> },
    genres && { label: toList(review.genre).length === 1 ? "Genre" : "Genres", value: genres },
    CONTENT_TYPES[review.contentType] && { label: "Type", value: CONTENT_TYPES[review.contentType] },
    review.playTime && { label: "Play time", value: review.playTime },
    review.recommended && { label: "Verdict", value: review.recommended === "no" ? "Not recommended" : "Recommended" },
    awards.length > 0 && { label: awards.length === 1 ? "Award" : "Awards", value: awards.map((a) => <Link key={a.name} to="/awards" className="link">{a.name}</Link>) },
  ].filter(Boolean);
  const tierName = tier === "★" ? "Favorite" : `${tier} · ${getTierLabel(tier)}`;

  return (
    <div style={{ "--tier": tierColor }}>
      <div className="review">
        <article className="review-column">
          {/* the review is a grading: a label like the one on a graded card's case, then the card's art under it */}
          <header className="slab flipin d2">
            <div className="slab-label">
              <div className="slab-main">
                <p className="slab-kicker">Review{review.date && ` · ${review.date}`}</p>
                <h1 className="slab-title">{review.title}</h1>
                <dl className="slab-facts">
                  {facts.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                {/* the short version, written on the label like a grader's note on the card */}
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
              </div>
            </div>
            <figure className="slab-art">
              <FitArt src={cover} className="slab-img" />
            </figure>
          </header>

          {review.body && (
            <>
              {/* marks where the writing starts, set like the slab's kicker */}
              <p className="review-kicker">Full review · {readMinutes(review.body)} min read</p>
              <div className="prose">
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ h1: heading("h2"), h2: heading("h2"), h3: heading("h3") }}>{review.body}</ReactMarkdown>
              </div>
            </>
          )}

          {/* the verdict closes the review in the same style as the label up top, with the pros and cons under it as the reasoning */}
          <section className="ledger" aria-label="The verdict">
            <div className="ledger-verdict">
              <span className="ledger-say">
                <small>The verdict</small>
                {review.recommended && <b>{review.recommended === "no" ? "Not recommended" : "Recommended"}</b>}
              </span>
              <span className="ledger-grade"><b className="logo-type">{review.rating}</b><small>{tierName}</small></span>
            </div>
            {review.pros?.length > 0 && (
              <div className="is-pro">
                <h2>Pros</h2>
                <ul>{review.pros.map((pro, i) => <li key={i}>{pro}</li>)}</ul>
              </div>
            )}
            {flawless ? (
              <div className="is-con is-flawless">
                <h2>Cons</h2>
                <span className="flawless-stamp">Flawless</span>
              </div>
            ) : cons.length > 0 && (
              <div className="is-con">
                <h2>Cons</h2>
                <ul>{cons.map((con, i) => <li key={i}>{con}</li>)}</ul>
              </div>
            )}
          </section>
        </article>

        {toc.length > 1 && (
          <aside className="review-margin">
            <nav className="toc" aria-label="On this page">
              <b>On this page</b>
              {toc.map((h) => (
                <a key={h.id} href={`#${h.id}`} className={`${h.level === 3 ? "is-sub " : ""}${activeId === h.id ? "is-on" : ""}`} aria-current={activeId === h.id ? "location" : undefined}>
                  {h.text}
                </a>
              ))}
            </nav>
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
