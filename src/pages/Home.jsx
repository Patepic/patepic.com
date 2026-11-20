import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useReviews } from "../hooks/useReviews";
import { useNowPlaying } from "../hooks/useNowPlaying";
import { usePageTitle } from "../hooks/usePageTitle";
import { creator } from "../data/creator";
import { ReviewCard } from "../components/ReviewCard";
import { CreatorCard } from "../components/CreatorCard";
import { PackOpener, PackWrapper } from "../components/PackOpener";
import { SectionHeading, TextBox, PaperButton, Tag, SocialStickers } from "../components/paper";
import { FeaturedSkeleton, ShowcaseSkeleton } from "../components/ui/skeleton";
import { AwardsCountdown } from "../components/AwardsCountdown";
import { Showcase } from "../components/Showcase";
import { CardRow } from "../components/CardRow";
import { heroArt } from "../lib/igdb";
import { awardsReleaseDate } from "../lib/year";

// Flip on when streaming again.
const SHOW_LIVE_CTA = false;

const coverSrc = (url) => (!url ? null : url.startsWith("http") ? url : `https://${url}`);
const toList = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);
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
      slides.push({ key: "new", art: heroArt(newest, "1080p"), score: newest.rating, kicker: "New review", title: newest.title, text: newest.summary, to: `/reviews/${newest.slug}`, cta: "Read the review" });
    }
    // a line from one of my better-scored reviews, a different one each visit, picked from notes short enough to read
    // at a glance
    const quotable = reviews.filter((r) => r.slug !== newest?.slug && r.slug !== featured?.slug && r.hero_image && r.summary?.length <= QUOTE_MAX && scoreOf(r) >= QUOTE_MIN_SCORE);
    const quoted = quotable[Math.floor(Math.random() * quotable.length)];
    if (quoted) {
      slides.push({ key: "quote", art: heroArt(quoted, "1080p"), quote: true, kicker: `${quoted.title}${quoted.rating ? ` · ${quoted.rating}/10` : ""}`, title: quoted.summary, to: `/reviews/${quoted.slug}`, cta: "Read the review" });
    }
    if (featured && featured.slug !== newest?.slug) {
      slides.push({ key: "fav", art: heroArt(featured, "1080p"), score: featured.rating, kicker: "My favorite", title: featured.title, text: featured.summary, to: `/reviews/${featured.slug}`, cta: "Read the review" });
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

const reviewTags = (review) => [...toList(review.genre), review.platform].filter(Boolean).map((t) => t.toLowerCase());

export default function Home() {
  usePageTitle(null);
  const { reviews, loading, error } = useReviews();
  const nowPlaying = useNowPlaying();

  const featured = useMemo(() => {
    const scored = reviews.filter((r) => !Number.isNaN(parseFloat(r.rating)));
    const highest = scored.length ? Math.max(...scored.map((r) => parseFloat(r.rating))) : null;
    return reviews.find((r) => r.isFeatured) || scored.find((r) => parseFloat(r.rating) === highest);
  }, [reviews]);

  const latest = useMemo(() => [...reviews].sort(byNewest).slice(0, SHELF_SIZE), [reviews]);
  const topRated = useMemo(
    () => reviews.filter((r) => !Number.isNaN(scoreOf(r))).sort((a, b) => scoreOf(b) - scoreOf(a) || byNewest(a, b)).slice(0, SHELF_SIZE),
    [reviews],
  );
  const slides = useSlides(reviews, featured, nowPlaying);

  return (
    <div className="read">
      {loading ? <ShowcaseSkeleton /> : <Showcase slides={slides} />}

      <section className="section hero">
        <div className="hero-card">
          <div className="flipin d2">
            <CreatorCard reviews={reviews} loading={loading} />
          </div>
        </div>
        <div className="hero-text">
          <h1 className="hero-title logo-type flipin d3">Hi! I'm {creator.name}!</h1>
          <TextBox className="flipin d4">
            I review every game off a full playthrough, no early calls. Pull up a chair and pick a card.
          </TextBox>
          <SocialStickers email className="flipin d5" />
          {SHOW_LIVE_CTA && <PaperButton href={creator.twitch.url} className="mt-5">Watch me live</PaperButton>}
        </div>
      </section>

      {/* the home page only counts down the last two weeks; the Awards page counts down all year */}
      <AwardsCountdown lastDays={14} link className="section" />

      {nowPlaying && <LiveStrip game={nowPlaying} />}

      {error ? (
        <section className="section">
          <TextBox>I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
        </section>
      ) : (
        <>
          <section className="section">
            <SectionHeading>Featured</SectionHeading>
            {loading ? (
              <FeaturedSkeleton />
            ) : featured ? (
              <FeaturedReview review={featured} />
            ) : (
              <TextBox>I haven't judged anything yet.</TextBox>
            )}
          </section>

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

function FeaturedReview({ review }) {
  const tags = reviewTags(review);
  return (
    <div className="featured load-in">
      <div className="flipin d4">
        <ReviewCard review={review} size="lg" />
      </div>
      <div>
        <div className="meta">
          {review.date && <span>{review.date}</span>}
          {tags.map((t) => <Tag key={t}>{t}</Tag>)}
        </div>
        <h3 className="ftitle"><Link to={`/reviews/${review.slug}`}>{review.title}</Link></h3>
        {review.summary && <TextBox name="My verdict">{review.summary}</TextBox>}
        <div className="btnrow justify-start">
          <PaperButton to={`/reviews/${review.slug}`}>Read the review</PaperButton>
        </div>
      </div>
    </div>
  );
}
