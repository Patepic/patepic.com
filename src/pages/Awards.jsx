import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useReviews } from "../hooks/useReviews";
import { coverUrl } from "../components/ReviewCard";
import { Blossom } from "../components/ui/decor";
import { SectionHeading, TextBox } from "../components/v3/paper";
import { YearPicker } from "../components/v3/YearPicker";
import { creator } from "../data/creator";
import { getTier, getTierColor } from "../lib/tier";
import { awardBadge, normalizeAwards } from "../lib/awards";
import { buildYearRange, defaultAwardsYear, getYearFromDate } from "../lib/year";
import { usePageTitle } from "../hooks/usePageTitle";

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

  usePageTitle(`Awards ${year}`);

  return (
    <div className="v3-pageroot">
      <SectionHeading as="h1" className="v3-page-title flipin d2">Awards</SectionHeading>
      <TextBox name={creator.name} className="v3-intro flipin d3">
        The honors I hand out each year, with a note on why each game earned its badge.
      </TextBox>

      <div className="flipin d3">
        <YearPicker year={year} years={years} onChange={setYear} label="Awards year" />
      </div>
      <p className="v3-ysub">
        {loading ? "…" : `${games.length} ${games.length === 1 ? "game" : "games"} · ${badgeCount} ${badgeCount === 1 ? "badge" : "badges"}`}
      </p>

      {error ? (
        <TextBox name="Hmm" className="v3-intro mt-8">I couldn't load the awards just now. Try refreshing in a moment.</TextBox>
      ) : loading ? (
        <div className="v3-award-grid" aria-label="Loading awards">
          {Array.from({ length: 2 }, (_, i) => <div key={i} className="v3-skel h-56" />)}
        </div>
      ) : games.length === 0 ? (
        <TextBox name={creator.name} className="v3-intro mt-10">I hand out awards once the year's reviews are in.</TextBox>
      ) : (
        <div className="v3-award-grid">
          {games.map((game, i) => <AwardPanel key={game.slug} game={game} delay={(i % 3) + 4} />)}
        </div>
      )}
    </div>
  );
}

function AwardPanel({ game, delay }) {
  const tier = getTier(game.rating, game);
  const cover = coverUrl(game);
  return (
    <article className={`v3-award flipin d${delay}`} style={{ "--tier": getTierColor(tier) }}>
      {game.isFeatured && <Blossom detailed className="phc-blossom v3-panel-blossom text-mango-yellow" />}
      <Link to={`/reviews/${game.slug}`} className="v3-award-head">
        <span className="v3-award-cover">{cover && <img src={cover} alt="" loading="lazy" />}</span>
        <span className="min-w-0">
          {game.date && <span className="v3-award-date">{game.date}</span>}
          <span className="v3-award-title">{game.title}</span>
        </span>
      </Link>
      <ul className="v3-badges">
        {game.awards.map((award, i) => {
          const { Icon, color } = awardBadge(award.name);
          return (
            <li key={`${award.name}-${i}`} className="v3-badge-row">
              <span className="v3-badge" style={{ "--b": color }} aria-hidden="true"><Icon /></span>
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
