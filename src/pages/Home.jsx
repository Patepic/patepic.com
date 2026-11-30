import { useEffect, useMemo, useState } from "react";
import { useReviews } from "../hooks/useReviews";
import { useNowPlaying } from "../hooks/useNowPlaying";
import { usePageTitle } from "../hooks/usePageTitle";
import { creator } from "../data/creator";
import modelImg from "../assets/model.png";
import { PackOpener, PackWrapper } from "../components/PackOpener";
import { SectionHeading, TextBox, PaperButton, SocialStickers } from "../components/paper";
import { ShowcaseSkeleton } from "../components/ui/skeleton";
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
// how many cards each shelf holds
const SHELF_SIZE = 8;
const QUOTE_MAX = 140;
const QUOTE_MIN_SCORE = 8;

/*
 * Where the tags around the model go, in pixels from the art's centre line (the model is centred and always the
 * art's full height, so these land on the same spots on her at any width): the tag's near edge, where its line
 * bends, and the dot on her.
 */
const CALLOUT_SPOTS = [
  // favorite: from the top left down to her hair, clear of her face
  { side: "left", tag: [-82, 66], bend: [-56, 66], dot: [-27, 88] },
  // plays most on: from the right, above the panel, to her jacket
  { side: "right", tag: [95, 164], bend: [75, 164], dot: [34, 152] },
  // top genre: from the lower right, inside the panel, down to her boots
  { side: "right", tag: [73, 317], bend: [58, 317], dot: [24, 388] },
];

/** The value that turns up most often, or null when there's none. */
function mostCommon(values) {
  const counts = new Map();
  values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  let best = null;
  counts.forEach((n, v) => { if (best === null || n > counts.get(best)) best = v; });
  return best;
}

/** The banner's slides: live now (when streaming), the newest review, a quote from another, and my favorite. The awards countdown has its own spot further down. */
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
  // the game I'm playing drops off on its own once its review is up
  const [homeExtras, setHomeExtras] = useState({ playing: null, schedule: [] });
  useEffect(() => {
    let live = true;
    fetchHome().then((data) => { if (live && data) setHomeExtras(data); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const playing = homeExtras.playing && !isReviewed(homeExtras.playing, reviews) ? homeExtras.playing : null;
  // the numbers under the pitch: how many reviews, on how many platforms, and the average score
  const stats = useMemo(() => {
    if (!reviews.length) return null;
    const scores = reviews.map(scoreOf).filter((n) => !Number.isNaN(n));
    return {
      reviews: reviews.length,
      platforms: new Set(reviews.map((r) => r.platform).filter(Boolean)).size,
      average: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "–",
    };
  }, [reviews]);
  // the tags pointing at the model, like a character sheet: my favorite, and where and what I play most
  const callouts = useMemo(() => {
    if (!reviews.length) return [];
    const genres = reviews.flatMap((r) => (Array.isArray(r.genre) ? r.genre : String(r.genre || "").split(","))).map((g) => g.trim()).filter(Boolean);
    return [
      featured && { label: "Favorite", value: featured.title },
      { label: "Plays most on", value: mostCommon(reviews.map((r) => r.platform).filter(Boolean)) },
      { label: "Top genre", value: mostCommon(genres) },
    ].filter((c) => c?.value);
  }, [reviews, featured]);
  // the shelves skip games the banner already shows, so nothing repeats on the page
  const shelved = useMemo(() => {
    const inBanner = new Set(slides.map((slide) => slide.slug).filter(Boolean));
    return reviews.filter((r) => !inBanner.has(r.slug));
  }, [reviews, slides]);
  const latest = useMemo(() => [...shelved].sort(byNewest).slice(0, SHELF_SIZE), [shelved]);
  // the top of the tier list, in the tier list's own order, leaving out what Latest Reviews already shows
  const topRated = useMemo(
    () => shelved.filter((r) => TIERS.includes(getTier(r.rating, r)) && !latest.includes(r)).sort(compareReviewsByRank).slice(0, SHELF_SIZE),
    [shelved, latest],
  );

  return (
    <div className="home">
      {/* who I am, first: the pitch on one side, the model stepping out of a card panel on the other */}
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
          {stats && (
            <dl className="landing-stats flipin d5">
              <div><dt>Reviews</dt><dd>{stats.reviews}</dd></div>
              <div><dt>Platforms</dt><dd>{stats.platforms}</dd></div>
              <div><dt>Average</dt><dd>{stats.average}</dd></div>
            </dl>
          )}
          <SocialStickers email className="flipin d5" />
        </div>
        <div className="landing-art flipin d3" aria-hidden="true">
          <span className="landing-panel" />
          <img src={modelImg} alt="" className="landing-model" />
          {/* tags on thin lines pointing at the model, like a reference sheet */}
          <svg className="callout-lines" aria-hidden="true">
            {callouts.map((c, i) => {
              const { tag, bend, dot } = CALLOUT_SPOTS[i];
              return (
                <g key={c.label}>
                  <polyline points={`${tag[0]},${tag[1]} ${bend[0]},${bend[1]} ${dot[0]},${dot[1]}`} />
                  <circle cx={dot[0]} cy={dot[1]} r="5" />
                </g>
              );
            })}
          </svg>
          {callouts.map((c, i) => {
            const { side, tag: [x, y] } = CALLOUT_SPOTS[i];
            const place = side === "left" ? { right: `calc(50% + ${-x}px)`, top: y } : { left: `calc(50% + ${x}px)`, top: y };
            return <span key={c.label} className="callout" style={place}><small>{c.label}</small>{c.value}</span>;
          })}
        </div>
      </div>
      </section>

      <section className="band is-deep">
        <div className="band-inner">
          {loading ? <ShowcaseSkeleton /> : <Showcase slides={slides} />}
        </div>
      </section>


      <section className="band">
        <div className="band-inner">
          {/* waits for the reviews, so a game that's just been reviewed never shows for a moment */}
          {!loading && <PlayingCard playing={playing} schedule={homeExtras.schedule} />}

          {/* the home page only counts down the last two weeks; the Awards page counts down all year */}
          <AwardsCountdown lastDays={14} link className="section" />

          {nowPlaying && <LiveStrip game={nowPlaying} />}

          {error ? (
            <section className="section">
              <TextBox>I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
            </section>
          ) : (
            <>
              <CardRow title="Latest Reviews" sub="Fresh off stream" reviews={latest} loading={loading} to="/reviews" />
              <CardRow title="Top Rated" sub="The top of the tier list" reviews={topRated} loading={loading} to="/tier-list" />
            </>
          )}
        </div>
      </section>

      {/* on the plain page colour, so the soft peach footer under it stands apart */}
      {!error && (
      <section className="band">
        <div className="band-inner">
          <section className="section">
            <SectionHeading sub="Five cards, one pull">Open a Pack</SectionHeading>
            <PackOpener reviews={reviews}>
              {(open) => (
                <div className="pack-promo">
                  <button type="button" className="pack-promo-art" onClick={open} disabled={loading} aria-label="Open a pack">
                    <PackWrapper />
                  </button>
                  <div className="pack-promo-text">
                    {/* the model peeks over the top of the box */}
                    <span className="peek" aria-hidden="true"><img src={modelImg} alt="" /></span>
                    <TextBox>
                      Every pack deals five of my reviews as cards. Flip them over one by one, then click any card to read the review. Pull a 9 or 10 and it comes out in gold.
                    </TextBox>
                    <div className="btnrow justify-start">
                      <PaperButton onClick={open} disabled={loading}>Open a pack</PaperButton>
                    </div>
                  </div>
                </div>
              )}
            </PackOpener>
          </section>
        </div>
      </section>
      )}


    </div>
  );
}

/** What I'm playing now and when I stream next. Each half shows only when it has something in it. */
function PlayingCard({ playing, schedule }) {
  const streams = upcomingStreams(schedule);
  if (!playing && !streams.length) return null;
  const now = new Date();
  return (
    <section className="section">
      <div className={`playing flipin d3${playing && streams.length ? " has-both" : ""}`}>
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
