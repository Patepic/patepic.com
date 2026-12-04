import { useEffect, useMemo, useState } from "react";
import { useReviews } from "../hooks/useReviews";
import { useNowPlaying } from "../hooks/useNowPlaying";
import { usePageTitle } from "../hooks/usePageTitle";
import { creator } from "../data/creator";
import modelImg from "../assets/model.webp";
import { SectionHeading, TextBox, PaperButton, SocialStickers } from "../components/paper";
import { PlayingSkeleton, ShowcaseSkeleton } from "../components/ui/skeleton";
import { AwardsCountdown } from "../components/AwardsCountdown";
import { Showcase } from "../components/Showcase";
import { CardRow } from "../components/CardRow";
import { heroArt, igdbImage } from "../lib/igdb";
import { fetchHome } from "../lib/api";
import { isReviewed } from "../lib/playing";
import { upcomingStreams, streamDay, streamTime } from "../lib/schedule";
import { TIERS, getTier, compareReviewsByRank } from "../lib/tier";

const coverSrc = (url) => (!url ? null : url.startsWith("http") ? url : `https://${url}`);
const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);
const scoreOf = (review) => parseFloat(review.rating);
const SHELF_SIZE = 8;
const QUOTE_MAX = 140;
const QUOTE_MIN_SCORE = 8;

function mostCommon(values) {
  const counts = new Map();
  values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  let best = null;
  counts.forEach((n, v) => { if (best === null || n > counts.get(best)) best = v; });
  return best;
}

function useSlides(reviews, featured, nowPlaying) {
  return useMemo(() => {
    const slides = [];
    if (nowPlaying) {
      slides.push({ key: "live", art: coverSrc(nowPlaying.cover_url), kicker: "Live now", title: nowPlaying.title, text: nowPlaying.note || "Come hang out on Twitch.", href: creator.twitch.url, cta: "Watch me live" });
    }
    const newest = [...reviews].sort(byNewest)[0];
    if (newest) {
      slides.push({ key: "new", slug: newest.slug, art: heroArt(newest, "1080p"), score: newest.rating, kicker: "New review", title: newest.title, text: newest.summary, to: `/reviews/${newest.slug}`, cta: "Read the review" });
    }
    // a line from one of my better-scored reviews, a different one each visit, picked from notes short enough to read
    // at a glance
    const quotable = reviews.filter((r) => r.slug !== newest?.slug && r.slug !== featured?.slug && r.hero_image && r.summary?.length <= QUOTE_MAX && scoreOf(r) >= QUOTE_MIN_SCORE);
    const quoted = quotable[Math.floor(Math.random() * quotable.length)];
    if (quoted) {
      slides.push({ key: "quote", slug: quoted.slug, art: heroArt(quoted, "1080p"), quote: true, kicker: `${quoted.title}${quoted.rating ? ` · ${quoted.rating}/10` : ""}`, title: quoted.summary, to: `/reviews/${quoted.slug}`, cta: "Read the review" });
    }
    if (featured && featured.slug !== newest?.slug) {
      slides.push({ key: "fav", slug: featured.slug, art: heroArt(featured, "1080p"), score: featured.rating, kicker: "My favorite", title: featured.title, text: featured.summary, to: `/reviews/${featured.slug}`, cta: "Read the review" });
    }
    return slides;
  }, [reviews, featured, nowPlaying]);
}

export default function Home() {
  usePageTitle(null);
  const { reviews, loading, error } = useReviews();
  const nowPlaying = useNowPlaying();

  const featured = useMemo(() => {
    const scored = reviews.filter((r) => !Number.isNaN(parseFloat(r.rating)));
    const highest = scored.length ? Math.max(...scored.map((r) => parseFloat(r.rating))) : null;
    return reviews.find((r) => r.isFeatured) || scored.find((r) => parseFloat(r.rating) === highest);
  }, [reviews]);

  const slides = useSlides(reviews, featured, nowPlaying);
  const [homeExtras, setHomeExtras] = useState({ playing: null, schedule: [] });
  const [homeLoaded, setHomeLoaded] = useState(false);
  useEffect(() => {
    let live = true;
    fetchHome()
      .then((data) => { if (live && data) setHomeExtras(data); })
      .catch(() => {})
      .finally(() => { if (live) setHomeLoaded(true); });
    return () => { live = false; };
  }, []);
  const playing = homeExtras.playing && !isReviewed(homeExtras.playing, reviews) ? homeExtras.playing : null;
  const stats = useMemo(() => {
    if (!reviews.length) return null;
    const scores = reviews.map(scoreOf).filter((n) => !Number.isNaN(n));
    const genres = reviews.flatMap((r) => (Array.isArray(r.genre) ? r.genre : String(r.genre || "").split(","))).map((g) => g.trim()).filter(Boolean);
    return {
      reviews: reviews.length,
      platforms: new Set(reviews.map((r) => r.platform).filter(Boolean)).size,
      average: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "–",
      favorite: featured?.title,
      platform: mostCommon(reviews.map((r) => r.platform).filter(Boolean)),
      genre: mostCommon(genres),
    };
  }, [reviews, featured]);
  const shelved = useMemo(() => {
    const inBanner = new Set(slides.map((slide) => slide.slug).filter(Boolean));
    return reviews.filter((r) => !inBanner.has(r.slug));
  }, [reviews, slides]);
  const latest = useMemo(() => [...shelved].sort(byNewest).slice(0, SHELF_SIZE), [shelved]);
  const topRated = useMemo(
    () => shelved.filter((r) => TIERS.includes(getTier(r.rating, r)) && !latest.includes(r)).sort(compareReviewsByRank).slice(0, SHELF_SIZE),
    [shelved, latest],
  );

  return (
    <div className="home">
      <section className="band">
      <div className="band-inner landing">
        <div className="landing-text">
          <h1 className="landing-title logo-type flipin d2">Hi, I'm {creator.name}!</h1>
          <p className="landing-sub flipin d2">Every game, finished and graded.</p>
          <p className="landing-pitch flipin d3">
            I play every game start to finish, usually live on stream, and only then does it get a score and a tier. Every
            review becomes a card in my collection.
          </p>
          <div className="landing-actions flipin d4">
            <PaperButton to="/reviews">Browse the reviews</PaperButton>
            <PaperButton href={creator.twitch.url} alt>Watch on Twitch</PaperButton>
          </div>
          {/* there from the start, so the buttons below don't move when the numbers come in */}
          {!error && (
            <dl className="landing-stats flipin d5">
              {[["Reviews", stats?.reviews], ["Platforms", stats?.platforms], ["Average", stats?.average]].map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd className={stats ? "fade-in" : "is-waiting"}>{value ?? "–"}</dd></div>
              ))}
              {[["Favorite", stats?.favorite], ["Plays most on", stats?.platform], ["Top genre", stats?.genre]].filter(([, value]) => !stats || value).map(([label, value]) => (
                <div key={label} className="is-fact"><dt>{label}</dt><dd className={stats ? "fade-in" : "is-waiting"}>{value ?? "–"}</dd></div>
              ))}
            </dl>
          )}
          <SocialStickers email className="flipin d5" />
        </div>
        <div className="landing-art flipin d3" aria-hidden="true">
          <span className="landing-panel" />
          <img src={modelImg} alt="" className="landing-model" />
        </div>
      </div>
      </section>

      <section className="band is-deep">
        {/* the entrance is on the frame around it, so it plays once and the real banner just takes the stand-in's place */}
        <div className="band-inner flipin d2">
          {loading ? <ShowcaseSkeleton /> : <Showcase slides={slides} />}
        </div>
      </section>


      <section className="band">
        <div className="band-inner">
          {/* waits for the reviews, so a game that's just been reviewed never shows for a moment */}
          {loading || !homeLoaded ? <PlayingSkeleton /> : <PlayingCard playing={playing} schedule={homeExtras.schedule} />}

          <AwardsCountdown lastDays={14} link className="section" />

          {nowPlaying && <LiveStrip game={nowPlaying} />}

          {error ? (
            <section className="section">
              <TextBox>I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
            </section>
          ) : (
            <>
              <CardRow title="Latest Reviews" sub="The newest cards in my collection" reviews={latest} loading={loading} to="/reviews" />
              <CardRow title="Top Rated" sub="The top of the tier list" reviews={topRated} loading={loading} to="/tier-list" />
            </>
          )}
        </div>
      </section>



    </div>
  );
}

function PlayingCard({ playing, schedule }) {
  const streams = upcomingStreams(schedule);
  if (!playing && !streams.length) return null;
  const now = new Date();
  return (
    <section className="section">
      <div className={`playing fade-in${playing && streams.length ? " has-both" : ""}`}>
        {playing && (
          <div className="playing-game">
            <span className="playing-cover">{playing.cover && <img src={igdbImage(playing.cover, "cover_big")} alt="" loading="lazy" />}</span>
            <div className="min-w-0">
              <p className="playing-kicker">Currently playing</p>
              <h3>{playing.title}</h3>
              <p>{playing.note || "The review comes once I've finished it."}</p>
            </div>
          </div>
        )}
        {streams.length > 0 && (
          <div className="playing-schedule">
            <p className="playing-kicker">Stream schedule</p>
            <ul>
              {streams.map((start) => {
                const day = streamDay(start, now);
                return <li key={start.getTime()} className={day === "Today" ? "is-today" : undefined}><b>{day}</b>{streamTime(start)}</li>;
              })}
            </ul>
            <small>In your time zone</small>
          </div>
        )}
      </div>
    </section>
  );
}

function LiveStrip({ game }) {
  const cover = coverSrc(game.cover_url);
  return (
    <section className="section">
      <div className="live flipin d4">
        <div className="live-cover">
          {cover && <img src={cover} alt="" loading="lazy" />}
          <span className="sticker"><span className="dot" aria-hidden="true" />LIVE NOW</span>
        </div>
        <div className="min-w-0">
          <h3>{game.title}</h3>
          <p>{game.note || "Live on Twitch now"}</p>
          <PaperButton href={creator.twitch.url}>Watch me live</PaperButton>
        </div>
      </div>
    </section>
  );
}
