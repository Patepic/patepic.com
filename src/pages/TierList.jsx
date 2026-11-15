import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useReviews } from "../hooks/useReviews";
import { LoadingCard, ReviewCard } from "../components/ReviewCard";
import { PaperButton, PageHead } from "../components/paper";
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
        I sort by tier, not by score. A 5 can still land in F. <Link to="/guidelines" className="link">Read the guidelines</Link> if that surprises you.
      </PageHead>

      <div className="tiers">
        {TIERS.map((tier, i) => {
          const entries = grouped[tier] || [];
          return (
            <section key={tier} className={`tier-row${!loading && entries.length === 1 ? " is-single" : ""} flipin d${(i % 6) + 1}`} style={{ "--tier": getTierColor(tier) }} aria-label={`${tier} tier, ${getTierLabel(tier)}`}>
              <div className="tier-label">
                <div className="tier-sticker">
                  <span className="tier-letter logo-type">{tier}</span>
                  <small>{getTierLabel(tier)}</small>
                  <span className="tier-count">{loading ? "…" : `${entries.length} ${entries.length === 1 ? "title" : "titles"}`}</span>
                </div>
              </div>
              <div className={`tier-cards${loading ? "" : " load-in"}`}>
                {loading ? (
                  Array.from({ length: 3 }, (_, j) => <LoadingCard key={j} />)
                ) : entries.length === 0 ? (
                  <span className="tier-empty">Nothing here yet.</span>
                ) : (
                  entries.map((review) => <ReviewCard key={review.slug} review={review} />)
                )}
              </div>
            </section>
          );
        })}
      </div>

      <div className="btnrow mt-7">
        <PaperButton to="/reviews" alt>Browse reviews</PaperButton>
      </div>
    </div>
  );
}
