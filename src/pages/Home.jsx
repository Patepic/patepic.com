import { useMemo } from "react";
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
import { heroArt } from "../lib/igdb";
import { awardsReleaseDate } from "../lib/year";

const coverSrc = (url) => (!url ? null : url.startsWith("http") ? url : `https://${url}`);
const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);
const scoreOf = (review) => parseFloat(review.rating);
// how many cards each shelf holds
const SHELF_SIZE = 8;
const AWARDS_SLIDE_DAYS = 14;
const QUOTE_MAX = 140;
const QUOTE_MIN_SCORE = 8;

/** The banner's slides: live now (when streaming), the newest review, a quote from another, my favorite, and the awards when they're close. */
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
    // this year's awards only get a slide in the last two weeks before they come out
    const year = new Date().getFullYear();
    const release = awardsReleaseDate(year);
    const daysLeft = (release - new Date()) / 86400000;
    if (daysLeft > 0 && daysLeft <= AWARDS_SLIDE_DAYS) {
      const day = release.toLocaleDateString("en-US", { month: "long", day: "numeric" });
      slides.push({ key: "awards", kicker: `Out ${day}`, title: `The ${year} Awards`, text: "My picks for the best games I finished this year, each with a note on why.", to: "/awards", cta: "See the awards" });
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
  // the shelves skip games the banner already shows, so nothing repeats on the page
  const shelved = useMemo(() => {
    const inBanner = new Set(slides.map((slide) => slide.slug).filter(Boolean));
    return reviews.filter((r) => !inBanner.has(r.slug));
  }, [reviews, slides]);
  const latest = useMemo(() => [...shelved].sort(byNewest).slice(0, SHELF_SIZE), [shelved]);
  const topRated = useMemo(
    () => shelved.filter((r) => !Number.isNaN(scoreOf(r)) && !latest.includes(r)).sort((a, b) => scoreOf(b) - scoreOf(a) || byNewest(a, b)).slice(0, SHELF_SIZE),
    [shelved, latest],
  );

  return (
    <div className="home">
      {/* who I am, first: the pitch on one side, the model stepping out of a card panel on the other */}
      <section className="landing">
        <div className="landing-text">
          <p className="landing-kicker flipin d1">VTuber · Streamer · Game reviewer</p>
          <h1 className="landing-title logo-type flipin d2">Every game, finished and graded.</h1>
          <p className="landing-pitch flipin d3">
            Hi, I'm {creator.name}! I play every game start to finish, usually live on stream, and only then does it get a
            score and a tier. Every review becomes a card in my collection.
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
        </div>
      </section>

      {loading ? <ShowcaseSkeleton /> : <Showcase slides={slides} />}


      {/* the home page only counts down the last two weeks; the Awards page counts down all year */}
      <AwardsCountdown lastDays={14} link className="section" />

      {nowPlaying && <LiveStrip game={nowPlaying} />}

      {error ? (
        <section className="section">
          <TextBox>I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
        </section>
      ) : (
        <>
          <CardRow title="Latest Reviews" reviews={latest} loading={loading} to="/reviews" />
          <CardRow title="Top Rated" reviews={topRated} loading={loading} to="/tier-list" />

          <section className="section">
            <SectionHeading>Open a Pack</SectionHeading>
            <PackOpener reviews={reviews}>
              {(open) => (
                <div className="pack-promo">
                  <button type="button" className="pack-promo-art" onClick={open} disabled={loading} aria-label="Open a pack">
                    <PackWrapper />
                  </button>
                  <div>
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
        </>
      )}


    </div>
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
