import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useReviews } from "../hooks/useReviews";
import { coverUrl } from "../components/ReviewCard";
import { Blossom } from "../components/ui/decor";
import { SectionHeading, TextBox, PaperButton } from "../components/v3/paper";
import { creator } from "../data/creator";
import { TIERS, getTier, getTierColor, getTierLabel, compareReviewsByStanding } from "../lib/tier";
import { usePageTitle } from "../hooks/usePageTitle";

/** A small trading card for a tier row: art and name, with the score showing on hover. */
function TierCard({ review }) {
  const cover = coverUrl(review);
  return (
    <Link to={`/reviews/${review.slug}`} className="v3-mini-card" title={`${review.title} · ${review.rating}/10`}>
      <span className="v3-mini-score" aria-hidden="true">{review.rating}</span>
      <span className="v3-mini-art">{cover && <img src={cover} alt="" loading="lazy" />}</span>
      <span className="v3-mini-name">{review.title}</span>
    </Link>
  );
}

export default function TierList() {
  usePageTitle("Tier List");
  const { reviews, loading } = useReviews();

  const grouped = useMemo(() => TIERS.reduce((acc, tier) => {
    acc[tier] = reviews
      .filter((review) => getTier(review.rating, review) === tier)
      .sort(compareReviewsByStanding);
    return acc;
  }, {}), [reviews]);

  return (
    <div className="v3-pageroot">
      <SectionHeading as="h1" className="v3-page-title flipin d2">Tier List</SectionHeading>
      <TextBox name={creator.name} className="v3-intro flipin d3">
        I sort by tier, not by score. A 5 can still land in F. <Link to="/guidelines" className="v3-link">Read the guidelines</Link> if that surprises you.
      </TextBox>

      <div className="v3-tiers">
        {TIERS.map((tier, i) => {
          const entries = grouped[tier] || [];
          return (
            <section key={tier} className={`v3-tier-row flipin d${(i % 6) + 1}`} style={{ "--tier": getTierColor(tier) }} aria-label={`${tier} tier, ${getTierLabel(tier)}`}>
              {tier === "★" && <Blossom detailed className="phc-blossom v3-panel-blossom text-mango-yellow" />}
              <div className="v3-tier-label">
                <div className="v3-tier-sticker">
                  <span className="v3-tier-letter logo-type">{tier}</span>
                  <small>{getTierLabel(tier)}</small>
                  <span className="v3-tier-count">{loading ? "…" : `${entries.length} ${entries.length === 1 ? "title" : "titles"}`}</span>
                </div>
              </div>
              <div className="v3-tier-cards">
                {loading ? (
                  Array.from({ length: 3 }, (_, j) => <span key={j} className="v3-skel v3-mini-card is-skel" />)
                ) : entries.length === 0 ? (
                  <span className="v3-tier-empty">Nothing here yet.</span>
                ) : (
                  entries.map((review) => <TierCard key={review.slug} review={review} />)
                )}
              </div>
            </section>
          );
        })}
      </div>

      <div className="v3-btnrow mt-7">
        <PaperButton to="/reviews" alt>Browse reviews</PaperButton>
      </div>
    </div>
  );
}
