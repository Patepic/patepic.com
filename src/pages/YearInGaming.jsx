import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useReviews } from "../hooks/useReviews";
import { useYearInGamingData } from "../components/year-in-gaming/useYearInGamingData";
import { ReviewCard, LoadingCard } from "../components/ReviewCard";
import { SectionHeading, TextBox, PaperButton } from "../components/paper";
import { fetchYearInGaming } from "../lib/api";
import { TIERS, getTier, getTierColor, getTierLabel } from "../lib/tier";
import { AWARDS_START_YEAR, awardsReleaseDate, buildYearRange, defaultYearInGamingYear } from "../lib/year";
import { usePageTitle } from "../hooks/usePageTitle";
import { YearSkeleton, WrappedSkeleton } from "../components/ui/skeleton";
import { goalProgress, goalStatus, goalStretch } from "../lib/goals";

const HIGHLIGHTS = [
  { key: "moments", title: "Favorite moments", color: "var(--mint-light)" },
  { key: "changed", title: "How my gaming changed", color: "var(--mint-pale)" },
  { key: "surprises", title: "Biggest surprises", color: "#e4fff4" },
  { key: "disappointments", title: "Biggest disappointments", color: "#d4e4dc" },
  { key: "nextYear", title: "What I want to play next", color: "#fbe0ee" },
];

const filled = (text) => String(text || "").trim();
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Highlights and goals written in the admin for a year, plus last year's goals for the check-in. */
function useYearWriting(year) {
  const [writing, setWriting] = useState({ year: null, highlights: {}, goals: [], previousGoals: [] });
  useEffect(() => {
    let live = true;
    fetchYearInGaming(year)
      .then((data) => { if (live) setWriting({ year, highlights: data.highlights || {}, goals: data.goals || [], previousGoals: data.previousGoals || [] }); })
      .catch(() => { if (live) setWriting({ year, highlights: {}, goals: [], previousGoals: [] }); });
    return () => { live = false; };
  }, [year]);
  return writing.year === year ? writing : { year, highlights: {}, goals: [], previousGoals: [] };
}

const Markdown = ({ children }) => (
  <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>
);

export default function YearInGaming() {
  const { year: yearParam } = useParams();
  const years = useMemo(() => buildYearRange(), []);
  const requested = yearParam ? parseInt(yearParam, 10) : NaN;
  const year = years.includes(requested) ? requested : defaultYearInGamingYear();
  const { reviews, loading, error } = useReviews();
  const data = useYearInGamingData(reviews, year);
  const writing = useYearWriting(year);

  usePageTitle(`Year in Gaming ${year}`);

  if (yearParam && !Number.isNaN(requested) && requested < AWARDS_START_YEAR) return <Navigate to={`/year-in-gaming/${AWARDS_START_YEAR}`} replace />;

  const highlights = HIGHLIGHTS.map((h) => ({ ...h, text: filled(writing.highlights[h.key]) })).filter((h) => h.text);
  const lastYearGoals = year > AWARDS_START_YEAR ? writing.previousGoals.filter((g) => filled(g.text)) : [];
  const goals = writing.goals.filter((g) => filled(g.text));
  const hasWriting = highlights.length > 0 || lastYearGoals.length > 0 || goals.length > 0;

  return (
    <div>
      <Wrapped year={year} years={years} data={!loading && !error && data.hasData ? data : null} loading={loading} />

      {error ? (
        <TextBox className="intro mt-10">I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
      ) : loading ? (
        <YearSkeleton />
      ) : !data.hasData ? (
        <TextBox className="intro mt-10">
          Nothing dated {year} is up yet. Reviews from {year} show up here as I publish them.
        </TextBox>
      ) : null}

      {/* my own words come before the numbers */}
      {highlights.length > 0 && (
        <section className="section yig-block">
          <SectionHeading>My year in gaming</SectionHeading>
          <div className="talk">
            {highlights.map((h) => (
              <TextBox key={h.key} name={h.title} className="say" style={{ background: h.color }}>
                <Markdown>{h.text}</Markdown>
              </TextBox>
            ))}
          </div>
        </section>
      )}

      {!loading && !error && data.hasData && (
        <div className="load-in">
          <ByTheNumbers data={data} />
          <TheJourney key={data.year} data={data} />
          <MostPlayedSeries data={data} />
        </div>
      )}

      {lastYearGoals.length > 0 && (
        <section className="section yig-block">
          <SectionHeading sub={`Written on last year's page. They lock when the ${year} awards come out.`}>Did I hit my {year} goals?</SectionHeading>
          <div className="goals">{lastYearGoals.map((g) => <GoalCard key={g.id || g.text} goal={g} targetYear={year} />)}</div>
        </section>
      )}

      {goals.length > 0 && (
        <section className="section yig-block">
          <SectionHeading sub={`The ${year + 1} page checks in on these.`}>My {year + 1} goals</SectionHeading>
          <div className="goals">{goals.map((g) => <GoalCard key={g.id || g.text} goal={g} targetYear={year + 1} />)}</div>
        </section>
      )}

      {hasWriting && (
        <section className="section closing">
          <SectionHeading>That was {year}</SectionHeading>
          <p className="sub">I played every game on this page to the end this year. Thanks for reading.</p>
          <div className="btnrow">
            <PaperButton to="/guidelines" alt>Read the guidelines</PaperButton>
            <PaperButton to="/contact">Get in touch</PaperButton>
          </div>
        </section>
      )}
    </div>
  );
}

/** The opening: the year big, a binder tab per year, and the Game of the Year in its case. */
function Wrapped({ year, years, data, loading }) {
  const goty = data?.gameOfTheYear;
  // until the year's awards are out, the pick isn't final: it's just my highest-reviewed game so far
  const release = awardsReleaseDate(year);
  const final = new Date() >= release;
  const tier = goty && getTier(goty.rating, goty);
  return (
    <section className="wrapped flipin d2">
      <div className="wrapped-text">
        <h1 className="wrapped-title"><span>Year in Gaming</span><b className="logo-type">{year}</b></h1>
        {/* one tab per year, once there's more than one to pick from */}
        {years.length > 1 && (
        <nav className="year-tabs" aria-label="Year">
          {[...years].sort((x, y) => x - y).map((y) => (
            <Link key={y} to={`/year-in-gaming/${y}`} replace className={`year-tab${y === year ? " is-on" : ""}`} aria-current={y === year ? "page" : undefined}>{y}</Link>
          ))}
        </nav>
        )}
        {loading && <WrappedSkeleton />}
        {data && <p className="wrapped-line">{data.gamesFinished} {data.gamesFinished === 1 ? "game" : "games"}, every one played to the end.</p>}
        {goty && (
          <div className="wrapped-goty">
            <p className="wrapped-kicker">{final ? `Game of the Year ${year}` : "Game of the Year so far"}</p>
            <h2>{goty.title}</h2>
            <dl className="goty-facts">
              {[["Score", goty.rating], ["Tier", `${tier} ${getTierLabel(tier)}`], ["Platform", goty.platform], ["Play time", goty.playTime]]
                .filter(([, v]) => v)
                .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
            {data.runnersUp.length > 0 && (
              <div className="runners">
                <span>Runners-up:</span>
                {data.runnersUp.map((r) => <PaperButton key={r.slug} to={`/reviews/${r.slug}`} alt className="runner">{r.title}</PaperButton>)}
              </div>
            )}
            {!final && <p className="wrapped-note">Not final yet: the real pick comes with the awards on {release.toLocaleDateString("en-US", { month: "long", day: "numeric" })}.</p>}
          </div>
        )}
      </div>
      {goty ? (
        <div className="goty-card"><ReviewCard review={goty} size="lg" /></div>
      ) : loading && <div className="goty-card"><LoadingCard /></div>}
    </section>
  );
}

function ByTheNumbers({ data }) {
  const game = (r) => (r ? <Link to={`/reviews/${r.slug}`} className="link">{r.title}</Link> : null);
  const big = [
    { label: "Games finished", value: data.gamesFinished },
    { label: "Average score", value: data.averageScore },
    { label: "Hours played", value: data.totalHours || null },
    { label: "Platforms", value: data.totalPlatformsPlayed },
  ].filter((s) => s.value);
  const rows = [
    { label: "Top genre", value: data.mostPlayedGenre },
    { label: "Top platform", value: data.favoritePlatform },
    { label: "Highest rated", value: game(data.highestRated) },
    { label: "Lowest rated", value: game(data.lowestRated) },
    { label: "Biggest surprise", value: game(data.biggestSurprise) },
    { label: "Genres played", value: data.totalGenresPlayed },
  ].filter((s) => s.value !== null && s.value !== undefined && s.value !== "");
  const tiers = TIERS.map((t) => ({ tier: t, count: data.reviews.filter((r) => getTier(r.rating, r) === t).length }));
  const topTier = Math.max(1, ...tiers.map((t) => t.count));
  const perMonth = MONTHS.map((name, i) => ({ name, count: data.monthlyGames[`${data.year}-${String(i + 1).padStart(2, "0")}`]?.games.length || 0 }));
  const topMonth = Math.max(1, ...perMonth.map((m) => m.count));
  return (
    <section className="section yig-block">
      <SectionHeading>The Year in Numbers</SectionHeading>
      <div className="numbers">
        <dl className="numbers-big">
          {big.map(({ label, value }) => <div key={label}><dd className="logo-type">{value}</dd><dt>{label}</dt></div>)}
        </dl>
        <div className="numbers-panel">
          <h3>By tier</h3>
          <ul className="tier-bars">
            {tiers.map(({ tier, count }) => (
              <li key={tier} style={{ "--tier": getTierColor(tier) }}>
                <span className="tier-chip logo-type" title={getTierLabel(tier)}>{tier}</span>
                <span className="tier-bar"><span style={{ width: `${(count / topTier) * 100}%` }} /></span>
                <b>{count}</b>
              </li>
            ))}
          </ul>
        </div>
        <div className="numbers-panel">
          <h3>By month</h3>
          <ol className="month-bars" aria-label="Games finished each month">
            {perMonth.map(({ name, count }) => (
              <li key={name} aria-label={`${name}: ${count}`}>
                <b>{count}</b>
                <span className="month-track"><span style={{ height: `${(count / topMonth) * 100}%` }} /></span>
                <small>{name}</small>
              </li>
            ))}
          </ol>
        </div>
        <dl className="numbers-rows">
          {rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}

/** Pick a series, see every game from it I finished this year; the same picker-and-grid as the journey. */
function MostPlayedSeries({ data }) {
  const [picked, setPicked] = useState(0);
  const all = data.seriesMarathons;
  if (!all.length) return null;
  const shown = all[picked] || all[0];
  return (
    <section className="section yig-block">
      <SectionHeading>Most played series</SectionHeading>
      <div className="picker" role="group" aria-label="Series">
        {all.map((m, i) => (
          <button key={m.series} type="button" className="month-chip" aria-pressed={m === shown} onClick={() => setPicked(i)}>
            {m.series}<small>{m.count} games</small>
          </button>
        ))}
      </div>
      <h3 className="journey-month">{shown.series} <small>{shown.count} games</small></h3>
      <div key={shown.series} className="journey-cards load-in">
        {shown.games.map((g) => <ReviewCard key={g.slug} review={g} />)}
      </div>
    </section>
  );
}

/**
 * The year month by month: pick a month, see the games I finished in it. This year starts on the current month (or the
 * latest with games, if this month has none yet); an earlier year starts at its first month with games.
 */
function TheJourney({ data }) {
  const months = MONTHS.map((name, i) => {
    const entry = data.monthlyGames[`${data.year}-${String(i + 1).padStart(2, "0")}`];
    return { name, full: entry?.monthName, games: entry?.games || [] };
  });
  const latest = months.findLastIndex((m) => m.games.length);
  const now = new Date();
  const start = data.year === now.getFullYear()
    ? (months[now.getMonth()].games.length ? now.getMonth() : latest)
    : months.findIndex((m) => m.games.length);
  const [picked, setPicked] = useState(null);
  const shown = months[picked ?? start];
  if (latest < 0) return null;
  return (
    <section className="section yig-block">
      <SectionHeading sub="Every game in the order I finished it">The Journey</SectionHeading>
      <div className="month-picker" role="group" aria-label="Month">
        {months.map((m, i) => (
          <button key={m.name} type="button" className="month-chip" aria-pressed={i === (picked ?? start)} disabled={!m.games.length} onClick={() => setPicked(i)}>
            {m.name}<small>{m.games.length}</small>
          </button>
        ))}
      </div>
      <h3 className="journey-month">{shown.full} <small>{shown.games.length} {shown.games.length === 1 ? "game" : "games"}</small></h3>
      <div key={shown.name} className="journey-cards load-in">
        {shown.games.map((g) => <ReviewCard key={g.slug} review={g} />)}
      </div>
    </section>
  );
}

function GoalCard({ goal, targetYear }) {
  const steps = goal.kind === "count"
    ? (goal.names || []).filter(filled).map((text, k) => ({ id: k, text, done: true }))
    : goal.kind === "once" ? [] : (goal.steps || []).filter((st) => filled(st.text));
  const { done, total, pct } = goalProgress(goal);
  const status = goalStatus(goal, targetYear);
  const stretch = goalStretch(goal);
  return (
    <article className="goal">
      <div className="goal-head">
        <h3>{goal.text}</h3>
        <span className={`stamp is-${status.key}`}>{status.label}</span>
      </div>
      {steps.length > 0 && (
        <ul className="goal-steps">
          {steps.map((st) => <li key={st.id} className={st.done ? "is-done" : undefined}>{st.text}</li>)}
        </ul>
      )}
      {total > 0 && (
        <div className="goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={`${done} of ${total} done`}>
          <span style={{ width: `${Math.round(pct * 100)}%` }} />
          <small>{goal.kind === "once" ? (done ? "Done" : "Not yet") : `${done} / ${total} · ${Math.round(pct * 100)}%`}</small>
        </div>
      )}
      {stretch && (
        <p className={`goal-stretch${stretch.met ? " is-met" : ""}`}>
          <b>Stretch</b> {stretch.text}{stretch.progress && <small> · {stretch.progress}</small>}
          {stretch.met && <span className="goal-stretch-hit">Hit!</span>}
        </p>
      )}
      {filled(goal.note) && <Markdown>{goal.note}</Markdown>}
    </article>
  );
}
