import { useMemo, useState } from "react";
import { creator } from "../data/creator";
import modelImg from "../assets/model.png";
import { PrideFlags } from "./PrideFlags";
import { getYearFromDate } from "../lib/year";
import { ELEMENTS } from "../lib/elements";
import { VCardFace } from "./ReviewCard";

const reviewYear = (review) => {
  const fromDate = getYearFromDate(review.date);
  if (fromDate) return fromDate;
  const d = review.created_at ? new Date(review.created_at) : null;
  return d && !Number.isNaN(d.getTime()) ? d.getFullYear() : null;
};

function useCardStats(reviews, loading) {
  return useMemo(() => {
    if (loading) return null;
    const scores = reviews.map((r) => parseFloat(r.rating)).filter((n) => !Number.isNaN(n));
    const year = new Date().getFullYear();
    const latest = [...reviews].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
    return {
      total: reviews.length,
      average: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "N/A",
      thisYear: reviews.filter((r) => reviewYear(r) === year).length,
      year,
      latest,
    };
  }, [reviews, loading]);
}

export function CreatorCard({ reviews = [], loading = false, className = "" }) {
  const [flipped, setFlipped] = useState(false);
  const toggle = () => setFlipped((f) => !f);
  const year = new Date().getFullYear();
  const stats = useCardStats(reviews, loading);
  const wait = "…";
  const shared = { element: ELEMENTS.sakura, score: "★", title: creator.name, cover: modelImg, coverTop: true, year, footer: <PrideFlags /> };

  return (
    <div className={`pc-wrap v3-vcard creator-card ${className}`}>
      <div
        className={`creator-flipper${flipped ? " is-flipped" : ""}`}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={flipped ? `Flip ${creator.name}'s card back` : `Flip ${creator.name}'s card to the full-art side`}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
      >
        {/* front: a regular silver card with my all-time stats */}
        <div className="v3-vcard-face creator-side" aria-hidden={flipped}>
          <VCardFace
            {...shared}
            stats="Game reviewer · Streamer"
            body="I finish every game before I review it. Dislikes gacha, ignores hype, never gives up."
            pills={[`Reviews: ${stats ? stats.total : wait}`, `Avg: ${stats ? stats.average : wait}`]}
            plate="Creator"
          />
        </div>
        {/* back: the gold full art side with this year's numbers */}
        <div className="v3-vcard-face creator-side creator-back" aria-hidden={!flipped}>
          <VCardFace
            {...shared}
            diamond
            full
            stats={`Game reviewer · Streamer · ${year}`}
            body={stats?.latest ? `Latest review: ${stats.latest.title}, a ${stats.latest.rating}/10.` : "No reviews yet."}
            pills={[`${year}: ${stats ? stats.thisYear : wait}`, `Latest: ${stats?.latest?.rating || wait}`]}
            plate="Creator"
          />
        </div>
      </div>
    </div>
  );
}
