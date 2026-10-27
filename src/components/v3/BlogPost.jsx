import { Link } from "react-router-dom";
import { getTier, getTierColor } from "../../lib/tier";
import { coverUrl } from "../ReviewCard";
import { TierCorner } from "./paper";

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

/** A review as a blog post: tier-coloured title bar, cover with score chip, meta line and the opening lines. */
export function BlogPost({ review }) {
  const tier = getTier(review.rating, review);
  const cover = coverUrl(review);
  const href = `/reviews/${review.slug}`;
  const details = [review.platform, review.playTime].filter(Boolean).join(" · ");
  const opening = excerpt(review.body) || review.summary;

  return (
    <article className="v3-post" style={{ "--tier": getTierColor(tier) }}>
      <h3 className="v3-post-head">
        <Link to={href}>{review.title}</Link>
        <TierCorner tier={tier} />
      </h3>
      <div className="v3-post-body">
        <Link to={href} className="v3-photo" tabIndex={-1} aria-hidden="true">
          <span className="v3-photo-img">{cover && <img src={cover} alt="" loading="lazy" />}</span>
          {review.rating && <span className="v3-pchip"><span>{review.rating}</span></span>}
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
