import { Link } from "react-router-dom";
import { coverUrl } from "../ReviewCard";
import { getTier, getTierColor } from "../../lib/tier";

/** A game as its outlined 16:9 cover and full title; lifts and shows the score on hover. Used by the Tier List and The Journey. */
export function MiniCover({ review }) {
  const cover = coverUrl(review);
  return (
    <Link to={`/reviews/${review.slug}`} className="v3-mini-card" style={{ "--tier": getTierColor(getTier(review.rating, review)) }} title={`${review.title} · ${review.rating}/10`}>
      <span className="v3-mini-score" aria-hidden="true">{review.rating}</span>
      <span className="v3-mini-art">{cover && <img src={cover} alt="" loading="lazy" />}</span>
      <span className="v3-mini-name">{review.title}</span>
    </Link>
  );
}
