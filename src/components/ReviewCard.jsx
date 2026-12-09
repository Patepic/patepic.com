import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { NO_FLAWS, getTier, getTierLabel } from "../lib/tier";
import { ElementBadge, getElement } from "../lib/elements";
import { getYearFromDate } from "../lib/year";
import { cardArt } from "../lib/igdb";
import { openFromCard, preloadHero } from "../lib/cardTransition";

const cardYear = (review) => {
  const fromDate = getYearFromDate(review?.date);
  if (fromDate) return fromDate;
  const d = review?.created_at ? new Date(review.created_at) : null;
  return d && !Number.isNaN(d.getTime()) ? d.getFullYear() : null;
};

/**
 * The card is an album sleeve: the cover art at its own shape with the record sliding out behind it (the element icon is
 * its label), the title like a band name, the score, the summary and the details as a tracklist. 9s and 10s are gold
 * records in a foil sleeve (`full`), S+ goes platinum (`platinum`), the favorite is a holo picture disc (`holoFrame`) and
 * the rest of A tier is a copper record (`copper`). With no cover yet, an empty
 * slot holds the cover's place, and `children` go in it.
 */
export function VCardFace({ element: el, score, full = false, holoFrame = false, platinum = false, copper = false, title, cover, body, tracks = [], verdict, number, year, children }) {
  const finish = holoFrame ? " is-holo" : platinum ? " is-platinum" : full ? " is-gold" : copper ? " is-copper" : "";
  // the whole summary always shows; longer ones get a little smaller type so the card doesn't grow much
  const length = body?.length ?? 0;
  const fit = length > 150 ? { "--sum-size": "3.3cqi" } : length > 95 ? { "--sum-size": "3.6cqi" } : {};
  return (
    <span className={`sleeve${finish}`} style={{ "--el": el.c[0], ...fit }}>
      <span className="sleeve-top">
        <span className="sleeve-disc"><span className="sleeve-label"><ElementBadge element={el} /></span></span>
        {cover ? <img className="sleeve-cover" src={cover} alt="" /> : <span className="sleeve-cover is-empty">{children}</span>}
        {(number || year) && <span className="sleeve-no">{[number && `No. ${String(number).padStart(3, "0")}`, year].filter(Boolean).join(" · ")}</span>}
      </span>
      <span className="sleeve-head">
        {/* long names step down a size so the whole title always fits */}
        <span className="sleeve-title" style={{ "--title-size": title.length > 32 ? "5cqi" : title.length > 20 ? "5.8cqi" : "6.8cqi" }}>{title}</span>
        <b className="sleeve-score">{score}</b>
      </span>
      {body && <span className="sleeve-sum">{body}</span>}
      <ol className="sleeve-tracks">
        {tracks.map(([label, value], i) => (
          <li key={label}><span>{String(i + 1).padStart(2, "0")}</span>{label}<em>{value}</em></li>
        ))}
        {verdict && (
          <li className="is-verdict"><span>{String(tracks.length + 1).padStart(2, "0")}</span>Verdict<em>{verdict[0]}<i aria-hidden="true" />{verdict[1]}</em></li>
        )}
      </ol>
    </span>
  );
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

const isNewReview = (review) => {
  const posted = Date.parse(review.created_at || review.date || "");
  return !Number.isNaN(posted) && Date.now() - posted < WEEK;
};


/** An empty sleeve while the reviews load, laid out like the real one so nothing moves when they arrive. */
export const LoadingCard = () => (
  <div className="pc-wrap vcard is-loading" aria-hidden="true">
    <span className="vcard-face">
      <span className="sleeve is-skel">
        <span className="sleeve-top"><span className="sleeve-disc" /><span className="sleeve-cover is-empty" /></span>
        <span className="sleeve-head"><span className="skel-line is-name" /><span className="skel-line is-score" /></span>
        <span className="sleeve-sum"><span className="skel-line" /><span className="skel-line is-short" /></span>
        <span className="sleeve-tracks">{Array.from({ length: 5 }, (_, i) => <span key={i} className="skel-line" />)}</span>
      </span>
    </span>
  </div>
);

// an SVG <image> has no loading="lazy", so a card only asks for its art once it comes near the screen
function useNearScreen() {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "400px" });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [near]);
  return [ref, near];
}

export function ReviewCard({ review, size = "sm" }) {
  const [cardRef, near] = useNearScreen();
  const navigate = useNavigate();
  const tier = getTier(review.rating, review);
  const el = getElement(tier);
  const full = parseFloat(review.rating) >= 9;
  const genres = (Array.isArray(review.genre) ? review.genre : [review.genre]).filter(Boolean);
  const year = cardYear(review);
  const pros = Array.isArray(review.pros) ? review.pros.length : 0;
  const cons = Array.isArray(review.cons) ? review.cons.filter((con) => con !== NO_FLAWS).length : 0;

  const fresh = isNewReview(review);

  return (
    <div ref={cardRef} className={`pc-wrap vcard${full ? " is-full" : ""}${size === "lg" ? " is-lg" : ""}`} data-tier={tier} style={{ "--el-ink": el.ink }}>
      <Link to={`/reviews/${review.slug}`} className="vcard-face" aria-label={`${review.title}, ${review.rating} out of 10${fresh ? ", new" : ""}`} onClick={(e) => openFromCard(e, review, navigate)} onPointerEnter={() => preloadHero(review)} onPointerDown={() => preloadHero(review)}>
        <VCardFace
          element={el}
          score={review.rating}
          full={full || tier === "S"}
          holoFrame={tier === "★"}
          platinum={tier === "S+"}
          copper={tier === "A"}
          title={review.title}
          cover={near ? cardArt(review) : null}
          body={review.summary}
          tracks={[
            ["Platform", review.platform],
            // the first two genres: a longer list won't fit on the line, and the review page shows them all
            ["Genre", genres.slice(0, 2).join(", ")],
            ["Play time", review.playTime],
            ["Pros / Cons", `${pros > 0 ? `+${pros}` : 0} / ${cons > 0 ? `−${cons}` : 0}`],
          ].filter(([, value]) => value)}
          verdict={[tier, getTierLabel(tier)]}
          year={year}
          number={review.number}
        />
      </Link>
      {fresh && <span className="new-sticker" aria-hidden="true">New</span>}
    </div>
  );
}
