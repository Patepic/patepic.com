import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useReviews } from "../hooks/useReviews";
import { useNowPlaying } from "../hooks/useNowPlaying";
import { usePageTitle } from "../hooks/usePageTitle";
import { creator } from "../data/creator";
import { ReviewCard } from "../components/ReviewCard";
import { CreatorCard } from "../components/CreatorCard";
import { PokerChip } from "../components/ui/decor";
import { SectionHeading, TextBox, PaperButton, Tag, BlossomDivider, SocialStickers } from "../components/v3/paper";
import { BlogPost, BlogPostSkeleton } from "../components/v3/BlogPost";

// Flip on when streaming again.
const SHOW_LIVE_CTA = false;

const coverSrc = (url) => (!url ? null : url.startsWith("http") ? url : `https://${url}`);
const toList = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);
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

  const latest = useMemo(
    () => [...reviews].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).filter((r) => r.slug !== featured?.slug).slice(0, 3),
    [reviews, featured],
  );

  return (
    <div className="v3-read">
      <section className="v3-section v3-hero">
        <div className="v3-hero-card">
          <PokerChip still className="v3-hero-chip" />
          <div className="flipin d2">
            <CreatorCard reviews={reviews} loading={loading} />
          </div>
        </div>
        <div className="v3-hero-text">
          <h1 className="v3-hero-title logo-type flipin d3">Hi! I'm {creator.name}!</h1>
          <TextBox name={creator.name} className="flipin d4">
            I review every game off a full playthrough, no early calls. Pull up a chair and pick a card.
          </TextBox>
          <SocialStickers email className="flipin d5" />
          {SHOW_LIVE_CTA && <PaperButton href={creator.twitch.url} className="mt-5">Watch me live</PaperButton>}
        </div>
      </section>

      {nowPlaying && <LiveStrip game={nowPlaying} />}

      {error ? (
        <section className="v3-section">
          <TextBox name="Hmm">I couldn't load the reviews just now. Try refreshing in a moment.</TextBox>
        </section>
      ) : (
        <>
          <section className="v3-section" data-testid="featured-review">
            <SectionHeading sub="My top pick right now.">Featured</SectionHeading>
            {loading ? (
              <div className="v3-skel h-[380px]" aria-label="Loading the featured review" />
            ) : featured ? (
              <FeaturedReview review={featured} />
            ) : (
              <TextBox name={creator.name}>I haven't judged anything yet.</TextBox>
            )}
          </section>

          <section className="v3-section">
            <SectionHeading>Latest Reviews</SectionHeading>
            {loading
              ? Array.from({ length: 3 }, (_, i) => <BlogPostSkeleton key={i} />)
              : latest.map((r) => <BlogPost key={r.slug} review={r} />)}
            <div className="v3-btnrow">
              <PaperButton to="/reviews" alt>All reviews</PaperButton>
            </div>
          </section>
        </>
      )}

      <BlossomDivider />

      <section className="v3-section v3-approach">
        <SectionHeading>My Approach</SectionHeading>
        <TextBox name={creator.name}>
          I grade every review off a full playthrough. What you read is my actual verdict, with no early calls and no crowd-pleasing scores.
        </TextBox>
        <div className="v3-btnrow">
          <PaperButton to="/guidelines" alt>Read the guidelines</PaperButton>
          <PaperButton to="/contact">Get in touch</PaperButton>
        </div>
      </section>
    </div>
  );
}

function LiveStrip({ game }) {
  const cover = coverSrc(game.cover_url);
  return (
    <section className="v3-section" data-testid="now-playing-strip">
      <div className="v3-live flipin d4">
        <div className="v3-live-cover">
          {cover && <img src={cover} alt="" loading="lazy" />}
          <span className="v3-sticker"><span className="v3-dot" aria-hidden="true" />LIVE NOW</span>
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
    <div className="v3-featured">
      <div className="flipin d4">
        <ReviewCard review={review} size="lg" />
      </div>
      <div>
        <div className="v3-meta">
          {review.date && <span>{review.date}</span>}
          {tags.map((t) => <Tag key={t}>{t}</Tag>)}
        </div>
        <h3 className="v3-ftitle"><Link to={`/reviews/${review.slug}`}>{review.title}</Link></h3>
        {review.summary && <TextBox name="My verdict">{review.summary}</TextBox>}
        <div className="v3-btnrow justify-start">
          <PaperButton to={`/reviews/${review.slug}`}>Read the review</PaperButton>
        </div>
      </div>
    </div>
  );
}
