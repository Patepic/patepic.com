import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useReviews } from "../hooks/useReviews";
import { LoadingCard, ReviewCard } from "../components/ReviewCard";
import { PaperButton, PageHead } from "../components/paper";
import { TIERS, getTier, getTierColor, getTierLabel, compareReviewsByStanding } from "../lib/tier";
import { usePageTitle } from "../hooks/usePageTitle";

// how many cards each tier held last visit, so the loading rows hold the same number of face-down cards and nothing
// shifts when the real ones arrive; a first visit falls back to three a tier
const COUNTS_KEY = "patepic_tier_counts";
const LOADING_GUESS = 3;
const savedCounts = () => {
  try { return JSON.parse(localStorage.getItem(COUNTS_KEY)) || {}; } catch { return {}; }
};

export default function TierList() {
  usePageTitle("Tier List");
  const { reviews, loading } = useReviews();

  const grouped = useMemo(() => TIERS.reduce((acc, tier) => {
    acc[tier] = reviews
      .filter((review) => getTier(review.rating, review) === tier)
      .sort(compareReviewsByStanding);
    return acc;
  }, {}), [reviews]);
  const lastCounts = useMemo(savedCounts, []);
  useEffect(() => {
    if (loading || !reviews.length) return;
    try { localStorage.setItem(COUNTS_KEY, JSON.stringify(Object.fromEntries(TIERS.map((t) => [t, grouped[t].length])))); } catch { /* storage off: next visit guesses */ }
  }, [loading, reviews, grouped]);

  return (
    <div>
      <PageHead title="Tier List" centered>
        I sort by tier, not by score. A 5 can still land in F. <Link to="/guidelines" className="link">Read the guidelines</Link> if that surprises you.
      </PageHead>

      <div className="tiers">
        {TIERS.map((tier, i) => {
          const entries = grouped[tier] || [];
          return (
            <section key={tier} className={`tier-row flipin d${(i % 6) + 1}`} style={{ "--tier": getTierColor(tier) }} aria-label={`${tier} tier, ${getTierLabel(tier)}`}>
              <div className="tier-label">
                <div className="tier-sticker">
                  <span className="tier-letter logo-type">{tier}</span>
                  <small>{getTierLabel(tier)}</small>
                  <span className="tier-count">{loading ? "…" : `${entries.length} ${entries.length === 1 ? "title" : "titles"}`}</span>
                </div>
              </div>
              <div className={`tier-cards${loading ? "" : " load-in"}`}>
                {loading ? (
                  Array.from({ length: Math.max(1, lastCounts[tier] ?? LOADING_GUESS) }, (_, j) => <LoadingCard key={j} />)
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
