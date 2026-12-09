import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useReviews } from "../hooks/useReviews";
import { cardArt } from "../lib/igdb";
import { TextBox, PageHead, SectionHeading } from "../components/paper";
import { YearPicker } from "../components/YearPicker";
import { TIERS, getTier, getTierColor, compareReviewsByRank } from "../lib/tier";
import { awardBadge, normalizeAwards } from "../lib/awards";
import { CURRENT_YEAR, awardsReleaseDate, buildYearRange, defaultAwardsYear, getYearFromDate } from "../lib/year";
import { AwardsCountdown } from "../components/AwardsCountdown";
import { usePageTitle } from "../hooks/usePageTitle";
import { AwardSkeleton } from "../components/ui/skeleton";
import { ReviewCard, LoadingCard } from "../components/ReviewCard";

// before the awards are out, every game of the year from this tier up shows, so the list grows with the year
const TOP_TIER_CUTOFF = "A";

export default function Awards() {
  const { reviews, loading, error } = useReviews();
  const years = useMemo(() => buildYearRange(), []);
  const [pickedYear, setYear] = useState(null);
  const latestAwardYear = useMemo(() => {
    const awarded = reviews
      .filter((r) => normalizeAwards(r.awards).length > 0)
      .map((r) => getYearFromDate(r.date))
      .filter((y) => years.includes(y));
    return awarded.length ? Math.max(...awarded) : null;
  }, [reviews, years]);
  const preferredYear = defaultAwardsYear();
  const year = pickedYear ?? latestAwardYear ?? (years.includes(preferredYear) ? preferredYear : years[0]);

  const games = useMemo(() => reviews
    .filter((r) => getYearFromDate(r.date) === year)
    .map((r) => ({ ...r, awards: normalizeAwards(r.awards) }))
    .filter((r) => r.awards.length > 0)
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)), [reviews, year]);
  const badgeCount = games.reduce((n, g) => n + g.awards.length, 0);
  const topOfYear = useMemo(() => {
    const cutoff = TIERS.indexOf(TOP_TIER_CUTOFF);
    return reviews
      .filter((r) => getYearFromDate(r.date) === year)
      .filter((r) => { const rank = TIERS.indexOf(getTier(r.rating, r)); return rank !== -1 && rank <= cutoff; })
      .sort(compareReviewsByRank);
  }, [reviews, year]);

  usePageTitle(`Awards ${year}`);

  return (
    <div>
      <PageHead title="Awards">The honors I hand out each year, with a note on why each game earned its badge.</PageHead>

      <div className="flipin d3">
        <YearPicker year={year} years={years} onChange={setYear} label="Awards year" />
      </div>
      {!loading && games.length > 0 && (
        <p className="ysub">{`${games.length} ${games.length === 1 ? "game" : "games"} · ${badgeCount} ${badgeCount === 1 ? "badge" : "badges"}`}</p>
      )}

      {year === CURRENT_YEAR && <AwardsCountdown className="mt-8" />}

      {error ? (
        <TextBox className="intro mt-8">I couldn't load the awards just now. Try refreshing in a moment.</TextBox>
      ) : loading ? (
        // before the year's awards are out the page shows the top of the year as albums, so the loader does too
        new Date() < awardsReleaseDate(year) ? (
          <section className="section mt-10 skel-wait" aria-label="Loading the top of the year">
            <div className="podium">{[1, 2, 3].map((rank) => <div key={rank} className={`ranked rank-${rank}`}><LoadingCard /></div>)}</div>
            <div className="ranked-grid">{[4, 5, 6].map((rank) => <div key={rank} className="ranked"><LoadingCard /></div>)}</div>
          </section>
        ) : (
          <div className="award-grid" aria-label="Loading awards">
            {Array.from({ length: 2 }, (_, i) => <AwardSkeleton key={i} />)}
          </div>
        )
      ) : games.length === 0 ? (
        <>
          <TextBox className="intro mt-10">I hand out awards once the year's reviews are in.</TextBox>
          {topOfYear.length > 0 && (
            <section className="section mt-10">
              <SectionHeading sub="Everything A tier or better, in tier list order, until the awards are out">Top of the year so far</SectionHeading>
              <div className="podium">
                {topOfYear.slice(0, 3).map((r, i) => <RankedCard key={r.slug} review={r} rank={i + 1} />)}
              </div>
              {topOfYear.length > 3 && (
                <div className="ranked-grid">
                  {topOfYear.slice(3).map((r, i) => <RankedCard key={r.slug} review={r} rank={i + 4} />)}
                </div>
              )}
            </section>
          )}
        </>
      ) : (
        <div className="award-grid">
          {games.map((game, i) => <AwardPanel key={game.slug} game={game} delay={(i % 3) + 4} />)}
        </div>
      )}
    </div>
  );
}

function RankedCard({ review, rank }) {
  return (
    <div className={`ranked rank-${rank} flipin d${((rank - 1) % 6) + 1}`}>
      <b className="rank-badge logo-type" aria-label={`Number ${rank}`}>#{rank}</b>
      <ReviewCard review={review} />
    </div>
  );
}

function AwardPanel({ game, delay }) {
  const tier = getTier(game.rating, game);
  const cover = cardArt(game, "cover_small_2x");
  return (
    <article className={`award flipin d${delay}`} style={{ "--tier": getTierColor(tier) }}>
      <Link to={`/reviews/${game.slug}`} className="award-head">
        <span className="award-cover">{cover && <img src={cover} alt="" loading="lazy" />}</span>
        <span className="min-w-0">
          {game.date && <span className="award-date">{game.date}</span>}
          <span className="award-title">{game.title}</span>
        </span>
      </Link>
      <ul className="badges">
        {game.awards.map((award, i) => {
          const { Icon, color } = awardBadge(award.name);
          return (
            <li key={`${award.name}-${i}`} className="badge-row">
              <span className="badge" style={{ "--b": color }} aria-hidden="true"><Icon /></span>
              <div>
                <h3>{award.name}</h3>
                {award.explanation && <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{award.explanation}</ReactMarkdown></div>}
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
