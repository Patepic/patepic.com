import { Link } from "react-router-dom";
import { NO_FLAWS, getTier, getTierColor, getRarity } from "../lib/tier";
import { getYearFromDate } from "../lib/year";
import { useCardTilt } from "../hooks/useCardTilt";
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
  const tilt = useCardTilt(0);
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
    <div className={wrapClass} data-tier={tier} style={{ "--tier-color": getTierColor(tier) }} {...tilt}>
      <Link to={`/reviews/${review.slug}`} className="v3-wcard-face" data-testid={`review-card-${review.slug}`} aria-label={`${review.title}, ${review.rating} out of 10`}>
        <span className="v3-wcard-art" aria-hidden="true">
          {cover && <img src={cover} alt="" loading={size === "lg" ? "eager" : "lazy"} />}
          {rarity.foil && <span className="pc-foil" />}
          {rarity.foil && <span className="pc-glare" />}
        </span>
        <span className="v3-wcard-score" aria-hidden="true">{review.rating}</span>
        <Blossom detailed className="phc-blossom v3-wcard-b1 text-mango-yellow" />
        <Blossom detailed className="phc-blossom v3-wcard-b2 text-pink-dusty" />
        <span className="v3-wcard-title">{review.title}</span>
        <span className="v3-wcard-strip">
          {meta && (
            <span className="v3-wcard-meta">
              {review.platform && <PlatformIcon platform={review.platform} />}
              <span>{meta}</span>
            </span>
          )}
          <span className="v3-wcard-stats">
            <span title="Strengths"><b>{strengths}</b> Strengths</span>
            <RarityMark symbol={rarity.symbol} count={rarity.stars} title="Rarity" />
            <span title="Weaknesses"><b>{weaknesses}</b> Weaknesses</span>
            {year && <span className="v3-wcard-year">©{year}</span>}
          </span>
        </span>
      </Link>
    </div>
  );
}
