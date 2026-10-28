import { Link } from "react-router-dom";
import { NO_FLAWS, getTier, getTierColor, getRarity } from "../lib/tier";
import { getYearFromDate } from "../lib/year";
import { RarityMark } from "./RarityMark";
import { PlatformIcon } from "./PlatformIcon";
import { Blossom } from "./ui/decor";

export const coverUrl = (review) => {
  if (!review?.cover_url) return null;
  return review.cover_url.startsWith("http") ? review.cover_url : `https://${review.cover_url}`;
};

const cardYear = (review) => {
  const fromDate = getYearFromDate(review?.date);
  if (fromDate) return fromDate;
  const d = review?.created_at ? new Date(review.created_at) : null;
  return d && !Number.isNaN(d.getTime()) ? d.getFullYear() : null;
};

/** A review as a wide 16:9 trading card: the cover fills the card, with the score, title and stats laid on top. */
export function ReviewCard({ review, size = "sm" }) {
  const cover = coverUrl(review);
  const tier = getTier(review.rating, review);
  const rarity = getRarity(tier);
  const genres = (Array.isArray(review.genre) ? review.genre : [review.genre]).filter(Boolean);
  const meta = [review.platform, genres.join(", ")].filter(Boolean).join(" · ");
  const strengths = Array.isArray(review.pros) ? review.pros.length : 0;
  const weaknesses = Array.isArray(review.cons) ? review.cons.filter((con) => con !== NO_FLAWS).length : 0;
  const year = cardYear(review);
  const wrapClass = ["pc-wrap", "v3-wcard", `rarity-${rarity.tone}`, rarity.gold && "is-hyper", size === "lg" && "is-lg"].filter(Boolean).join(" ");

  return (
    <div className={wrapClass} data-tier={tier} style={{ "--tier-color": getTierColor(tier) }}>
      <Link to={`/reviews/${review.slug}`} className="v3-wcard-face" data-testid={`review-card-${review.slug}`} aria-label={`${review.title}, ${review.rating} out of 10`}>
        <span className="v3-wcard-art" aria-hidden="true">
          {cover && <img src={cover} alt="" loading={size === "lg" ? "eager" : "lazy"} />}
        </span>
        <span className="v3-wcard-score" aria-hidden="true">{review.rating}</span>
        <Blossom detailed className="phc-blossom v3-wcard-b1 text-mango-yellow" />
        <Blossom detailed className="phc-blossom v3-wcard-b2 text-pink-dusty" />
        <span className="v3-wcard-strip">
          <span className="v3-wcard-title">{review.title}</span>
          {meta && (
            <span className="v3-wcard-meta">
              {review.platform && <PlatformIcon platform={review.platform} />}
              <span>{meta}</span>
            </span>
          )}
          <span className="v3-wcard-stats">
            <span className="v3-count is-pro" title={`${strengths} ${strengths === 1 ? "pro" : "pros"}`}>{strengths > 0 ? "+" : ""}{strengths} {strengths === 1 ? "Pro" : "Pros"}</span>
            <span className="v3-count is-con" title={`${weaknesses} ${weaknesses === 1 ? "con" : "cons"}`}>{weaknesses > 0 ? "−" : ""}{weaknesses} {weaknesses === 1 ? "Con" : "Cons"}</span>
            <span className="v3-wcard-print">
              <RarityMark symbol={rarity.symbol} count={rarity.stars} title="Rarity" />
              {year && <span>©{year}</span>}
            </span>
          </span>
        </span>
      </Link>
    </div>
  );
}
