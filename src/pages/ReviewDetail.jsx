import { useEffect, useMemo, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fetchReview, fetchReviews } from "../lib/api";
import { NO_FLAWS, getTier, getTierColor, getTierLabel } from "../lib/tier";
import { getElement, ElementBadge } from "../lib/elements";
import { ReviewCard, coverUrl } from "../components/ReviewCard";
import { PlatformIcon } from "../components/PlatformIcon";
import { SectionHeading, TextBox, Tag } from "../components/v3/paper";
import { usePageTitle } from "../hooks/usePageTitle";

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

const readMinutes = (markdown = "") => Math.max(1, Math.ceil(markdown.split(/\s+/).filter(Boolean).length / 200));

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
  const [review, setReview] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setLoading(true); setNotFound(false);
    fetchReview(slug).then(async (fetched) => {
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
      <div className="v3-pageroot" aria-label="Loading the review">
        <div className="v3-skel aspect-[16/7]" />
        <div className="v3-review-column"><div className="v3-skel h-12 w-3/4 mt-8" /><div className="v3-skel h-32 mt-6" /><div className="v3-skel h-96 mt-6" /></div>
      </div>
    );
  }

  const tier = getTier(review.rating, review);
  const tierColor = getTierColor(tier);
  const element = getElement(tier);
  const tags = [...toList(review.genre), ...toList(review.series), review.platform].filter(Boolean).map((t) => t.toLowerCase());
  const awards = toList(review.awards).map((a) => (typeof a === "string" ? { name: a } : a)).filter((a) => a?.name);
  // "Hard to point to any real flaws" is saved as a con; it shows as a Flawless stamp instead of a list item
  const cons = toList(review.cons).filter((con) => con !== NO_FLAWS);
  const flawless = cons.length === 0 && toList(review.cons).includes(NO_FLAWS);
  const cover = coverUrl(review);
  const creditUrl = /^https?:\/\//i.test(review.imageCreditUrl || "") ? review.imageCreditUrl : null;

  const idByLine = new Map(toc.map((h) => [h.line, h.id]));
  const heading = (Tag) => function Heading({ node, children }) {
    return <Tag id={idByLine.get(node?.position?.start.line)}>{children}</Tag>;
  };

  return (
    <div className="v3-pageroot" style={{ "--tier": tierColor }}>
      {/* reads like an article up top: the cover as a wide banner with the title on it */}
      <header className="v3-review-head">
        <figure className="v3-review-banner flipin d2">
          <span className="v3-review-banner-img">{cover && <img src={cover} alt="" />}</span>
          <div className="v3-review-banner-text">
            <p className="v3-date">
              {review.date && <>{review.date} <span aria-hidden="true">|</span> </>}{readMinutes(review.body)} min read
            </p>
            <h1 className="v3-review-title">{review.title} Review</h1>
          </div>
        </figure>
        {review.imageCredit && (
          <p className="v3-img-credit">
            Image by {creditUrl ? <a href={creditUrl} target="_blank" rel="noopener noreferrer" className="v3-link">{review.imageCredit}</a> : review.imageCredit}
          </p>
        )}
        <div className="v3-review-intro">
          {tags.length > 0 && <div className="v3-review-tags flipin d3">{tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>}
          <div className="v3-facts flipin d3">
            {review.platform && <span className="v3-fact"><b>Platform</b><PlatformIcon platform={review.platform} />{review.platform}</span>}
            {review.playTime && <span className="v3-fact"><b>Play time</b>{review.playTime}</span>}
            {review.recommended && <span className="v3-fact"><b>Recommend</b>{review.recommended === "no" ? "No" : "Yes"}</span>}
            {awards.map((a) => <Link key={a.name} to="/awards" className="v3-fact is-award"><b>Award</b>{a.name}</Link>)}
          </div>
        </div>
      </header>

      <div className="v3-review">
        <article className="v3-review-column">
          {review.summary && <TextBox name="My verdict" className="flipin d4 v3-review-summary">{review.summary}</TextBox>}

          {review.body && (
            <div className="v3-prose">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ h1: heading("h2"), h2: heading("h2"), h3: heading("h3") }}>{review.body}</ReactMarkdown>
            </div>
          )}

          {(review.pros?.length > 0 || review.cons?.length > 0) && (
            <div className="v3-notes">
              {review.pros?.length > 0 && (
                <div className="v3-note is-pro">
                  <h2 className="logo-type">Pros</h2>
                  <ul>{review.pros.map((pro, i) => <li key={i}>{pro}</li>)}</ul>
                </div>
              )}
              {flawless ? (
                <div className="v3-note is-con is-flawless">
                  <h2 className="logo-type">Cons</h2>
                  <span className="v3-flawless-stamp">Flawless</span>
                </div>
              ) : cons.length > 0 && (
                <div className="v3-note is-con">
                  <h2 className="logo-type">Cons</h2>
                  <ul>{cons.map((con, i) => <li key={i}>{con}</li>)}</ul>
                </div>
              )}
            </div>
          )}

          <div className="v3-verdict">
            <span className="v3-verdict-score logo-type">{review.rating}<i>/10</i></span>
            <div>
              <small>Final verdict</small>
              <b>{tier === "★" ? "Favorite" : `${tier} tier · ${getTierLabel(tier)}`}</b>
            </div>
            {/* the element this review's card wears */}
            <span className="v3-verdict-element"><ElementBadge element={element} />{element.name}</span>
          </div>
        </article>

        {toc.length > 1 && (
          <aside className="v3-review-margin">
            <nav className="v3-toc" aria-label="On this page">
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
        <section className="v3-section v3-related">
          <SectionHeading>You might also like</SectionHeading>
          <div className="v3-card-grid">
            {related.map((r) => <ReviewCard key={r.slug} review={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
