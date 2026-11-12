import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useReviews } from "../hooks/useReviews";
import { LoadingCard, ReviewCard } from "../components/ReviewCard";
import { PaperButton, PageHead } from "../components/v3/paper";
import { TIERS, getTier, getTierColor, getTierLabel, compareReviewsByStanding } from "../lib/tier";
import { usePageTitle } from "../hooks/usePageTitle";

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
    <div>
      <PageHead title="Tier List" centered>
        I sort by tier, not by score. A 5 can still land in F. <Link to="/guidelines" className="v3-link">Read the guidelines</Link> if that surprises you.
      </PageHead>

      <div className="v3-tiers">
        {TIERS.map((tier, i) => {
          const entries = grouped[tier] || [];
          return (
            <section key={tier} className={`v3-tier-row flipin d${(i % 6) + 1}`} style={{ "--tier": getTierColor(tier) }} aria-label={`${tier} tier, ${getTierLabel(tier)}`}>
              <div className="v3-tier-label">
                <div className="v3-tier-sticker">
                  <span className="v3-tier-letter logo-type">{tier}</span>
                  <small>{getTierLabel(tier)}</small>
                  <span className="v3-tier-count">{loading ? "…" : `${entries.length} ${entries.length === 1 ? "title" : "titles"}`}</span>
                </div>
              </div>
              <div className="v3-tier-cards">
                {loading ? (
                  Array.from({ length: 3 }, (_, j) => <LoadingCard key={j} />)
                ) : entries.length === 0 ? (
                  <span className="v3-tier-empty">Nothing here yet.</span>
                ) : (
                  entries.map((review) => <ReviewCard key={review.slug} review={review} />)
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
