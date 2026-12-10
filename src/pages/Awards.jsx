import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useReviews } from "../hooks/useReviews";
import { cardArt } from "../lib/igdb";
import { TextBox, PageHead, SectionHeading } from "../components/paper";
import { YearPicker } from "../components/YearPicker";
import { TIERS, getTier, getTierColor, compareReviewsByRank } from "../lib/tier";
import { AWARD_GROUPS, AWARD_NAMES, awardBadge, normalizeAwards } from "../lib/awards";
import { awardSummary } from "../lib/utils";
import { CURRENT_YEAR, awardsOut, awardsReleaseDate, buildYearRange, defaultAwardsYear, getYearFromDate } from "../lib/year";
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
      .filter((r) => awardsOut(r.date) && normalizeAwards(r.awards).length > 0)
      .map((r) => getYearFromDate(r.date))
      .filter((y) => years.includes(y));
    return awarded.length ? Math.max(...awarded) : null;
  }, [reviews, years]);
  const preferredYear = defaultAwardsYear();
  const year = pickedYear ?? latestAwardYear ?? (years.includes(preferredYear) ? preferredYear : years[0]);

  const games = useMemo(() => reviews
    .filter((r) => getYearFromDate(r.date) === year)
    .map((r) => ({ ...r, awards: awardsOut(r.date) ? normalizeAwards(r.awards) : [] }))
    .filter((r) => r.awards.length > 0)
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)), [reviews, year]);
  const awardCount = games.reduce((n, g) => n + g.awards.length, 0);
  // each award on its own, in the admin's order; a name outside the list goes last
  const won = useMemo(() => {
    const rank = (name) => { const i = AWARD_NAMES.indexOf(name); return i === -1 ? AWARD_NAMES.length : i; };
    return games.flatMap((game) => game.awards.map((award) => ({ award, game }))).sort((a, b) => rank(a.award.name) - rank(b.award.name));
  }, [games]);
  const goty = won.find((w) => w.award.name === "Game of the Year");
  const sections = AWARD_GROUPS
    .map((name) => ({ name, items: won.filter((w) => w !== goty && awardBadge(w.award.name).group === name) }))
    .filter((section) => section.items.length > 0);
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
        <p className="ysub">{`${awardCount} ${awardCount === 1 ? "award" : "awards"} across ${games.length} ${games.length === 1 ? "game" : "games"}`}</p>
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
            {Array.from({ length: 3 }, (_, i) => <AwardSkeleton key={i} />)}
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
        <>
          {goty && <AwardHero award={goty.award} game={goty.game} />}
          {sections.map((section) => (
            <section key={section.name} className="section mt-10">
              <SectionHeading>{section.name}</SectionHeading>
              <div className="award-grid">
                {section.items.map(({ award, game }, i) => <AwardPanel key={`${award.name}-${game.slug}`} award={award} game={game} delay={(i % 3) + 4} />)}
              </div>
            </section>
          ))}
        </>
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

// the year's top award on its own: the album beside the full write-up
function AwardHero({ award, game }) {
  const { Icon, color } = awardBadge(award.name);
  return (
    <article className="award award-hero flipin d4">
      <div className="award-hero-album"><ReviewCard review={game} /></div>
      <div className="award-hero-text">
        <div className="award-name">
          <span className="badge" style={{ "--b": color }} aria-hidden="true"><Icon /></span>
          <h2>{award.name}</h2>
        </div>
        <Link to={`/reviews/${game.slug}`} className="award-hero-title">{game.title}</Link>
        {game.date && <span className="award-date">{game.date}</span>}
        {award.explanation && <div className="md award-why"><ReactMarkdown remarkPlugins={[remarkGfm]}>{award.explanation}</ReactMarkdown></div>}
      </div>
    </article>
  );
}

// the verdict shows first, so the boxes stay short and even; the full write-up opens in a dialog
function AwardPanel({ award, game, delay }) {
  const tier = getTier(game.rating, game);
  const cover = cardArt(game, "cover_small_2x");
  const { Icon, color } = awardBadge(award.name);
  const [open, setOpen] = useState(false);
  const { short, more } = awardSummary(award.explanation);
  return (
    <article className={`award flipin d${delay}`} style={{ "--tier": getTierColor(tier) }}>
      <div className="award-name">
        <span className="badge" style={{ "--b": color }} aria-hidden="true"><Icon /></span>
        <h3>{award.name}</h3>
      </div>
      <Link to={`/reviews/${game.slug}`} className="award-head">
        <span className="award-cover">{cover && <img src={cover} alt="" loading="lazy" />}</span>
        <span className="min-w-0">
          {game.date && <span className="award-date">{game.date}</span>}
          <span className="award-title">{game.title}</span>
        </span>
      </Link>
      {short && <div className="md award-why"><ReactMarkdown remarkPlugins={[remarkGfm]}>{short}</ReactMarkdown></div>}
      {more && <button type="button" className="btn is-alt is-small award-more" aria-haspopup="dialog" onClick={() => setOpen(true)}>Why it won</button>}
      {more && <AwardDialog open={open} award={award} game={game} onClose={() => setOpen(false)} />}
    </article>
  );
}

/** The full write-up in the browser's own dialog; Close, Escape or a click outside it closes it. */
function AwardDialog({ open, award, game, onClose }) {
  const ref = useRef(null);
  const titleId = useId();
  const { Icon, color } = awardBadge(award.name);
  useEffect(() => {
    if (!open) return ref.current?.close();
    ref.current?.showModal();
    // always from the top, even when it was scrolled the last time it was open
    ref.current?.querySelector(".award-why")?.scrollTo(0, 0);
  }, [open]);
  return (
    <dialog ref={ref} className="dialog award-dialog" aria-labelledby={titleId} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="award-name">
        <span className="badge" style={{ "--b": color }} aria-hidden="true"><Icon /></span>
        <h2 id={titleId}>{award.name}</h2>
      </div>
      <Link to={`/reviews/${game.slug}`} className="award-hero-title">{game.title}</Link>
      <div className="md award-why"><ReactMarkdown remarkPlugins={[remarkGfm]}>{award.explanation}</ReactMarkdown></div>
      <div className="dialog-actions">
        <button type="button" className="btn" autoFocus onClick={() => ref.current.close()}>Close</button>
      </div>
    </dialog>
  );
}
