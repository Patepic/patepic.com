import { Link } from "react-router-dom";
import { getTier, getTierColor } from "../../lib/tier";
import { isNewReview } from "../ReviewCard";
import { heroArt } from "../../lib/igdb";
import { FitArt, TierCorner } from "./paper";
import { getElement, ElementBadge } from "../../lib/elements";

/** First lines of a Markdown review body as plain text. */
export const excerpt = (markdown = "", length = 260) => {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > length ? `${text.slice(0, length).replace(/\s+\S*$/, "")}…` : text;
};

/** A review as a blog post: tier-coloured title bar with the element and score, the cover, meta line and the opening lines. */
export function BlogPost({ review }) {
  const tier = getTier(review.rating, review);
  const cover = heroArt(review, "720p");
  const href = `/reviews/${review.slug}`;
  const details = [review.platform, review.playTime].filter(Boolean).join(" · ");
  const opening = excerpt(review.body) || review.summary;

  return (
    <article className="v3-post" style={{ "--tier": getTierColor(tier) }}>
      <h3 className="v3-post-head">
        <ElementBadge element={getElement(tier)} />
        <Link to={href}>{review.title}</Link>
        {isNewReview(review) && <span className="v3-new-pill">New</span>}
        {review.rating && <span className="v3-post-score" title={`${review.rating} out of 10`}>{review.rating}<small>/10</small></span>}
        <TierCorner tier={tier} />
      </h3>
      <div className="v3-post-body">
        <Link to={href} className="v3-photo" tabIndex={-1} aria-hidden="true">
          <FitArt src={cover} className="v3-photo-img" lazy />
        </Link>
        <div>
          <div className="v3-meta">
            {review.date && <span>{review.date}</span>}
            {details && <span>{details}</span>}
          </div>
          {opening && <p>{opening}</p>}
          <Link to={href} className="v3-more">Read more ▸</Link>
        </div>
      </div>
    </article>
  );
}

export const BlogPostSkeleton = () => <div className="v3-skel mt-[18px] h-[220px]" aria-hidden="true" />;
