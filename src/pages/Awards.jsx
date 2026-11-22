import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useReviews } from "../hooks/useReviews";
import { cardArt } from "../lib/igdb";
import { TextBox, PageHead } from "../components/paper";
import { YearPicker } from "../components/YearPicker";
import { getTier, getTierColor } from "../lib/tier";
import { awardBadge, normalizeAwards } from "../lib/awards";
import { CURRENT_YEAR, buildYearRange, defaultAwardsYear, getYearFromDate } from "../lib/year";
import { AwardsCountdown } from "../components/AwardsCountdown";
import { usePageTitle } from "../hooks/usePageTitle";
import { AwardSkeleton } from "../components/ui/skeleton";
import { CardRow } from "../components/CardRow";

// how many of the year's best games show as contenders before the awards are out
const CONTENDERS = 8;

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
  // until a year's awards are handed out, its best-scored games show as the contenders so far
  const contenders = useMemo(() => reviews
    .filter((r) => getYearFromDate(r.date) === year && !Number.isNaN(parseFloat(r.rating)))
    .sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating))
    .slice(0, CONTENDERS), [reviews, year]);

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

      {/* this year's page counts down to its awards from January 1 */}
      {year === CURRENT_YEAR && <AwardsCountdown className="mt-8" />}

      {error ? (
        <TextBox className="intro mt-8">I couldn't load the awards just now. Try refreshing in a moment.</TextBox>
      ) : loading ? (
        <div className="award-grid" aria-label="Loading awards">
          {Array.from({ length: 2 }, (_, i) => <AwardSkeleton key={i} />)}
        </div>
      ) : games.length === 0 ? (
        <>
          <TextBox className="intro mt-10">I hand out awards once the year's reviews are in.</TextBox>
          {contenders.length > 0 && <CardRow title="Contenders so far" reviews={contenders} />}
        </>
      ) : (
        <div className="award-grid">
          {games.map((game, i) => <AwardPanel key={game.slug} game={game} delay={(i % 3) + 4} />)}
        </div>
      )}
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
                {award.explanation && <p>{award.explanation}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
