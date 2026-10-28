import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Flag, Frown, Gamepad2, Layers, Monitor, Sparkles, Star, Trophy, Zap } from "lucide-react";
import { useReviews } from "../hooks/useReviews";
import { useYearInGamingData } from "../components/year-in-gaming/useYearInGamingData";
import { ReviewCard } from "../components/ReviewCard";
import { Blossom } from "../components/ui/decor";
import { SectionHeading, TextBox, PaperButton, BlossomDivider } from "../components/v3/paper";
import { YearPicker } from "../components/v3/YearPicker";
import { MiniCover } from "../components/v3/MiniCover";
import { creator } from "../data/creator";
import { fetchYearInGaming } from "../lib/api";
import { getTier, getTierLabel } from "../lib/tier";
import { AWARDS_START_YEAR, buildYearRange, defaultYearInGamingYear } from "../lib/year";
import { usePageTitle } from "../hooks/usePageTitle";

const HIGHLIGHTS = [
  { key: "moments", title: "Favorite moments", color: "var(--color-blush)" },
  { key: "changed", title: "How my gaming changed", color: "var(--color-ice)" },
  { key: "surprises", title: "Biggest surprises", color: "#fbe7b8" },
  { key: "disappointments", title: "Biggest disappointments", color: "#e7dcfb" },
  { key: "nextYear", title: "What I want to play next", color: "#dff3d2" },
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
  <div className="v3-md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>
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
    <div className="v3-pageroot">
      <SectionHeading as="h1" className="v3-page-title flipin d2">Year in Gaming</SectionHeading>
      <div className="flipin d3">
        <YearPicker year={year} years={years} onChange={(y) => navigate(`/year-in-gaming/${y}`, { replace: true })} label="Year" />
      </div>
      <p className="v3-ysub">{years.length > 1 ? `${Math.min(...years)} – ${Math.max(...years)}` : years[0]}</p>

      {error ? (
        <TextBox name="Hmm" className="v3-intro mt-10">I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
      ) : loading ? (
        <div className="v3-skel h-80 mt-10" aria-label="Loading the year" />
      ) : !data.hasData ? (
        <TextBox name={creator.name} className="v3-intro mt-10">
          Nothing dated {year} is up yet. Reviews from {year} show up here as I publish them.
        </TextBox>
      ) : (
        <>
          <GameOfTheYear data={data} />
          <ByTheNumbers data={data} />
          <TheJourney data={data} />
        </>
      )}

      {hasWriting && <BlossomDivider />}

      {highlights.length > 0 && (
        <section className="v3-section v3-yig-block">
          <SectionHeading sub="Highlights from my year.">My year in gaming</SectionHeading>
          <div className="v3-talk">
            {highlights.map((h) => (
              <TextBox key={h.key} name={h.title} className="v3-say" style={{ background: h.color }}>
                <Markdown>{h.text}</Markdown>
              </TextBox>
            ))}
          </div>
        </section>
      )}

      {lastYearGoals.length > 0 && (
        <section className="v3-section v3-yig-block">
          <SectionHeading sub="The goals from last year's page, and how they went.">Did I hit my {year - 1} goals?</SectionHeading>
          {lastYearGoals.map((g) => (
            <div key={g.id || g.text} className="v3-goal">
              <div>
                <h3><Markdown>{g.text}</Markdown></h3>
                {filled(g.note) && <Markdown>{g.note}</Markdown>}
              </div>
              {STAMPS[g.status] && <span className={`v3-stamp is-${g.status}`}>{STAMPS[g.status]}</span>}
            </div>
          ))}
        </section>
      )}

      {goals.length > 0 && (
        <section className="v3-section v3-yig-block">
          <SectionHeading sub={`The ${year + 1} page looks back on these.`}>My {year} goals</SectionHeading>
          <div className="v3-goal-list">
            <Blossom detailed className="phc-blossom v3-panel-blossom text-mango-yellow" />
            <ol>{goals.map((g) => <li key={g.id || g.text}><Markdown>{g.text}</Markdown></li>)}</ol>
          </div>
        </section>
      )}

      {hasWriting && (
        <section className="v3-section v3-closing">
          <SectionHeading>That was {year}</SectionHeading>
          <p className="v3-sub">I played every game on this page to the end this year. Thanks for reading.</p>
          <div className="v3-btnrow">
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
    <section className="v3-section v3-yig-block">
      <SectionHeading>Game of the Year</SectionHeading>
      <div className="v3-goty flipin d4">
        <Blossom detailed className="phc-blossom v3-panel-blossom text-mango-yellow" />
        <div className="v3-goty-card"><ReviewCard review={goty} size="lg" /></div>
        <div className="min-w-0">
          <span className="v3-crown">★ Game of the Year {data.year}</span>
          <h3>{goty.title}</h3>
          <dl className="v3-goty-facts">
            {facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
          </dl>
          {data.runnersUp.length > 0 && (
            <div className="v3-runners">
              <span>Runners-up:</span>
              {data.runnersUp.map((r) => <PaperButton key={r.slug} to={`/reviews/${r.slug}`} alt className="v3-runner">{r.title}</PaperButton>)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ByTheNumbers({ data }) {
  const scored = (r) => (r ? { value: r.title, slug: r.slug } : null);
  const stats = [
    { Icon: Gamepad2, label: "Games finished", value: data.gamesFinished, color: "#6FB1E0" },
    { Icon: Star, label: "Average score", value: data.averageScore, color: "#DE5A94" },
    { Icon: Layers, label: "Top genre", value: data.mostPlayedGenre, color: "#A08FDD" },
    { Icon: Monitor, label: "Top platform", value: data.favoritePlatform, color: "#6CC4A1" },
    { Icon: Zap, label: "Highest rated", ...scored(data.highestRated), color: "#FDC76C" },
    { Icon: Frown, label: "Lowest rated", ...scored(data.lowestRated), color: "#E46A6A" },
    { Icon: Sparkles, label: "Biggest surprise", ...scored(data.biggestSurprise), color: "#b28ae0" },
    { Icon: Trophy, label: "Most reviewed franchise", value: data.mostReviewedFranchise, color: "#f19a4b" },
    { Icon: Flag, label: "Genres played", value: data.totalGenresPlayed, color: "#A9CF73" },
  ].filter((s) => s.value !== null && s.value !== undefined && s.value !== "");
  return (
    <section className="v3-section v3-yig-block">
      <SectionHeading sub="My year, tallied up.">By the Numbers</SectionHeading>
      <div className="v3-stats">
        {stats.map(({ Icon, label, value, color }) => (
          <div key={label} className="v3-stat" style={{ "--c": color }}>
            <i aria-hidden="true"><Icon /></i>
            <div className="min-w-0"><small>{label}</small><b>{value}</b></div>
          </div>
        ))}
      </div>
    </section>
  );
}

function TheJourney({ data }) {
  const months = Object.entries(data.monthlyGames || {}).sort(([a], [b]) => a.localeCompare(b)).filter(([, m]) => m.games?.length);
  if (!months.length) return null;
  return (
    <section className="v3-section v3-yig-block">
      <SectionHeading>The Journey</SectionHeading>
      {data.seriesMarathons.map(({ series, count, games }) => (
        <div key={series} className="v3-marathon">
          <h3>
            <Flag className="w-5 h-5" aria-hidden="true" />
            {series} marathon
            <span className="v3-count-badge">{count} games</span>
          </h3>
          <div className="v3-marathon-cards">
            {games.map((g) => <MiniCover key={g.slug} review={g} />)}
          </div>
        </div>
      ))}
      <ol className="v3-path">
        {months.map(([key, m]) => (
          <li key={key} className="v3-month">
            <h3>{m.monthName} <span>· {m.games.length} {m.games.length === 1 ? "game" : "games"}</span></h3>
            <div className="v3-month-cards">
              {m.games.map((g) => <MiniCover key={g.slug} review={g} />)}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
