import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Flag } from "lucide-react";
import { useReviews } from "../hooks/useReviews";
import { useYearInGamingData } from "../components/year-in-gaming/useYearInGamingData";
import { ReviewCard } from "../components/ReviewCard";
import { SectionHeading, TextBox, PaperButton, PageHead } from "../components/paper";
import { YearPicker } from "../components/YearPicker";
import { fetchYearInGaming } from "../lib/api";
import { getTier, getTierLabel } from "../lib/tier";
import { AWARDS_START_YEAR, buildYearRange, defaultYearInGamingYear } from "../lib/year";
import { usePageTitle } from "../hooks/usePageTitle";
import { YearSkeleton } from "../components/ui/skeleton";

const HIGHLIGHTS = [
  { key: "moments", title: "Favorite moments", color: "var(--orange-light)" },
  { key: "changed", title: "How my gaming changed", color: "var(--purple-pale)" },
  { key: "surprises", title: "Biggest surprises", color: "#ffe4cf" },
  { key: "disappointments", title: "Biggest disappointments", color: "#e8e0f5" },
  { key: "nextYear", title: "What I want to play next", color: "#fbd9e4" },
];

const STAMPS = { met: "Met", partly: "Partly", missed: "Missed" };

const filled = (text) => String(text || "").trim();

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
  const navigate = useNavigate();
  const years = useMemo(() => buildYearRange(), []);
  const requested = yearParam ? parseInt(yearParam, 10) : NaN;
  const year = years.includes(requested) ? requested : defaultYearInGamingYear();
  const { reviews, loading, error } = useReviews();
  const data = useYearInGamingData(reviews, year);
  const writing = useYearWriting(year);

  usePageTitle(`Year in Gaming ${year}`);

  // years before the first one open the first one
  if (yearParam && !Number.isNaN(requested) && requested < AWARDS_START_YEAR) return <Navigate to={`/year-in-gaming/${AWARDS_START_YEAR}`} replace />;

  const highlights = HIGHLIGHTS.map((h) => ({ ...h, text: filled(writing.highlights[h.key]) })).filter((h) => h.text);
  const lastYearGoals = year > AWARDS_START_YEAR ? writing.previousGoals.filter((g) => filled(g.text)) : [];
  const goals = writing.goals.filter((g) => filled(g.text));
  const hasWriting = highlights.length > 0 || lastYearGoals.length > 0 || goals.length > 0;

  return (
    <div>
      <PageHead title="Year in Gaming" />
      <div className="flipin d3">
        <YearPicker year={year} years={years} onChange={(y) => navigate(`/year-in-gaming/${y}`, { replace: true })} label="Year" />
      </div>
      <p className="ysub">{years.length > 1 ? `${Math.min(...years)} – ${Math.max(...years)}` : years[0]}</p>

      {error ? (
        <TextBox className="intro mt-10">I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
      ) : loading ? (
        <YearSkeleton />
      ) : !data.hasData ? (
        <TextBox className="intro mt-10">
          Nothing dated {year} is up yet. Reviews from {year} show up here as I publish them.
        </TextBox>
      ) : (
        <div className="load-in">
          <GameOfTheYear data={data} />
          <ByTheNumbers data={data} />
          <MostPlayedSeries data={data} />
          <TheJourney data={data} />
        </div>
      )}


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

      {lastYearGoals.length > 0 && (
        <section className="section yig-block">
          <SectionHeading sub="The goals from last year's page, and how they went.">Did I hit my {year - 1} goals?</SectionHeading>
          {lastYearGoals.map((g) => (
            <div key={g.id || g.text} className="goal">
              <div>
                <h3><Markdown>{g.text}</Markdown></h3>
                {filled(g.note) && <Markdown>{g.note}</Markdown>}
              </div>
              {STAMPS[g.status] && <span className={`stamp is-${g.status}`}>{STAMPS[g.status]}</span>}
            </div>
          ))}
        </section>
      )}

      {goals.length > 0 && (
        <section className="section yig-block">
          <SectionHeading sub={`The ${year + 1} page looks back on these.`}>My {year} goals</SectionHeading>
          <div className="goal-list">
            <ol>{goals.map((g) => <li key={g.id || g.text}><Markdown>{g.text}</Markdown></li>)}</ol>
          </div>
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

function GameOfTheYear({ data }) {
  const goty = data.gameOfTheYear;
  if (!goty) return null;
  const tier = getTier(goty.rating, goty);
  const facts = [
    { label: "Score", value: goty.rating },
    { label: "Tier", value: `${tier} ${getTierLabel(tier)}` },
    goty.platform && { label: "Platform", value: goty.platform },
    goty.playTime && { label: "Play time", value: goty.playTime },
    goty.date && { label: "Reviewed", value: goty.date },
  ].filter(Boolean);
  return (
    <section className="section yig-block">
      <SectionHeading>Game of the Year</SectionHeading>
      <div className="goty flipin d4">
        <div className="goty-card"><ReviewCard review={goty} size="lg" /></div>
        <div className="min-w-0">
          <span className="crown">★ Game of the Year {data.year}</span>
          <h3>{goty.title}</h3>
          <dl className="goty-facts">
            {facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
          </dl>
          {data.runnersUp.length > 0 && (
            <div className="runners">
              <span>Runners-up:</span>
              {data.runnersUp.map((r) => <PaperButton key={r.slug} to={`/reviews/${r.slug}`} alt className="runner">{r.title}</PaperButton>)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** The year's numbers as a stats card: the two headline numbers big at the top, the rest in rows like a card's stats bar. */
function ByTheNumbers({ data }) {
  const game = (r) => (r ? <Link to={`/reviews/${r.slug}`} className="link">{r.title}</Link> : null);
  const headline = [
    { label: "Games finished", value: data.gamesFinished },
    { label: "Average score", value: data.averageScore },
  ].filter((s) => s.value !== null && s.value !== undefined && s.value !== "");
  const rows = [
    { label: "Top genre", value: data.mostPlayedGenre },
    { label: "Top platform", value: data.favoritePlatform },
    { label: "Highest rated", value: game(data.highestRated) },
    { label: "Lowest rated", value: game(data.lowestRated) },
    { label: "Biggest surprise", value: game(data.biggestSurprise) },
    // the series section below already names it when there is one
    { label: "Most reviewed franchise", value: data.seriesMarathons.length ? null : data.mostReviewedFranchise },
    { label: "Genres played", value: data.totalGenresPlayed },
  ].filter((s) => s.value !== null && s.value !== undefined && s.value !== "");
  return (
    <section className="section yig-block">
      <SectionHeading>By the Numbers</SectionHeading>
      <div className="statcard">
        <div className="statcard-big">
          {headline.map(({ label, value }) => (
            <span key={label}><b className="logo-type">{value}</b><small>{label}</small></span>
          ))}
        </div>
        <dl className="statcard-rows">
          {rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}

/** Series I finished five or more games of this year, each at its own divider with all its cards. */
function MostPlayedSeries({ data }) {
  if (!data.seriesMarathons.length) return null;
  return (
    <section className="section yig-block">
      <SectionHeading>Most played series</SectionHeading>
      {data.seriesMarathons.map(({ series, count, games }) => (
        <div key={series} className="marathon">
          <h3>
            <Flag className="w-5 h-5" aria-hidden="true" />
            {series}
            <small>{count} games</small>
          </h3>
          <div className="marathon-cards">
            {games.map((g) => <ReviewCard key={g.slug} review={g} />)}
          </div>
        </div>
      ))}
    </section>
  );
}

/** The year month by month, each month at its own divider. */
function TheJourney({ data }) {
  const months = Object.entries(data.monthlyGames || {}).sort(([a], [b]) => a.localeCompare(b)).filter(([, m]) => m.games?.length);
  if (!months.length) return null;
  return (
    <section className="section yig-block">
      <SectionHeading>The Journey</SectionHeading>
      <ol className="path">
        {months.map(([key, m]) => (
          <li key={key} className="month">
            <h3>{m.monthName} <small>{m.games.length} {m.games.length === 1 ? "game" : "games"}</small></h3>
            <div className="month-cards">
              {m.games.map((g) => <ReviewCard key={g.slug} review={g} />)}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
