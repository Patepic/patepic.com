import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Code2, Gamepad2, PenLine, Trophy } from "lucide-react";
import { creator } from "../data/creator";
import { PrideFlags } from "../components/PrideFlags";
import { CardBack, LoadingCard, ReviewCard, VCardFace } from "../components/ReviewCard";
import { ELEMENTS, PROFILE_ELEMENT, ElementBadge } from "../lib/elements";
import { useReviews } from "../hooks/useReviews";
import { getTier } from "../lib/tier";
import { PageHead } from "../components/paper";
import { WATCH_LINKS } from "../components/WatchLinks";
import modelImg from "../assets/model.png";
import { usePageTitle } from "../hooks/usePageTitle";

const PROFILE = [
  { label: "Birthday", value: "October 24" },
  { label: "Height", value: "169 cm" },
  { label: "Based in", value: "Eastern United States" },
  { label: "Oshi mark", value: "🎴🌸🐶" },
  { label: "Gender", value: <><PrideFlags only={["Nonbinary"]} />Nonbinary</> },
  { label: "Pronouns", value: "They/Them" },
  { label: "Orientation", value: <><PrideFlags only={["Bisexual", "Pansexual"]} />Bisexual, Pansexual</> },
  { label: "Unit", value: "Wild Card" },
  { label: "Community", value: "Handlers" },
];

// each hobby wears an element badge, like the cards
const HOBBIES = [
  { Icon: Gamepad2, title: "Gaming", desc: "RPGs and adventure titles are my go-to.", element: ELEMENTS.water },
  { Icon: PenLine, title: "Writing game reviews", desc: "I break games down after the credits roll.", element: ELEMENTS.sakura },
  { Icon: Code2, title: "Coding", desc: "I tinker with small projects and tools between streams.", element: ELEMENTS.glitch },
  { Icon: Trophy, title: "Sports", desc: "I love watching baseball and hockey.", element: ELEMENTS.grass },
];

// where to watch, in the same element badges as the hobbies
const WATCH_ELEMENTS = { Twitch: ELEMENTS.glitch, YouTube: ELEMENTS.heart };

// the hand is dealt from my best tiers only
const HAND_TIERS = ["★", "S+", "S"];

/** Three of my best games, dealt at random each visit from the reviews already loaded, so it costs no extra requests. */
function useRandomHand(reviews) {
  return useMemo(() => {
    const pool = reviews.filter((review) => HAND_TIERS.includes(getTier(review.rating, review)));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 3);
  }, [reviews]);
}

/** My profile as a face-down card: click to turn it over and read it. */
function ProfileCard() {
  const [flipped, setFlipped] = useState(false);
  const toggle = () => setFlipped((f) => !f);
  const shared = { element: PROFILE_ELEMENT, score: "★", title: creator.name, year: new Date().getFullYear(), footer: <PrideFlags />, plate: "Creator", pills: ["Unit: Wild Card", "Handlers"] };
  return (
    <div className="pc-wrap vcard creator-card profile-card">
      <div
        className={`creator-flipper${flipped ? " is-flipped" : ""}`}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={flipped ? `Turn ${creator.name}'s profile card face down` : `Turn over ${creator.name}'s profile card`}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
      >
        {/* face down: a trading card back with the Sakura emblem */}
        <div className="vcard-face creator-side" aria-hidden={flipped}>
          <CardBack name={creator.name} sub="Profile card" tap="Click to turn over" />
        </div>
        <div className="vcard-face creator-side creator-back" aria-hidden={!flipped}>
          <VCardFace {...shared} plain stats="Profile" body={`"That's ${creator.name}! They finish every game before they judge it. Pretty fair, huh?"`} />
          <dl className="profile-list">
            {PROFILE.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </div>
      </div>
    </div>
  );
}

const LIKES = ["Coffee", "Baseball", "Hockey", "RPGs", "Fried / comfort food"];
const DISLIKES = ["Slow internet", "Cold weather", "Brutal difficulty spikes"];
const FAN_TILT = [-15, 15, 0];

export default function About() {
  usePageTitle("About");
  const { reviews, loading } = useReviews();
  const hand = useRandomHand(reviews);

  return (
    <div>
      <PageHead title={`Who is ${creator.name}?`}>The person behind the reviews.</PageHead>

      {/* the intro section sits over a big faint copy of the model, cropped to the section */}
      <section className="about-intro">
        <span className="about-ghost" aria-hidden="true"><img src={modelImg} alt="" /></span>
        {/* the model breaks out of a gold full art panel, with three of my best games fanned out behind like a hand */}
        <div className="spread flipin d3">
          <div className="spread-fan">
            {loading
              ? FAN_TILT.map((tilt, i) => (
                <div key={i} className="spread-card" style={{ "--tilt": `${tilt}deg` }}><LoadingCard /></div>
              ))
              : hand.map((review, i) => (
                <div key={review.slug} className="spread-card" style={{ "--tilt": `${FAN_TILT[i]}deg` }}>
                  <ReviewCard review={review} />
                </div>
              ))}
          </div>
          <span className="spread-panel" aria-hidden="true" />
          <img src={modelImg} alt={`${creator.name}'s VTuber model`} className="spread-model" />
        </div>
        {/* the intro sits straight on the stage */}
        <div className="about-text flipin d4">
          <p>
            Hey, I'm {creator.name}! Every game I finish becomes a card in my collection. I started reviewing because I kept
            seeing games judged off a few hours, or off whatever the internet was saying that week, and I wanted a place that
            gives each game a fair shot. So I play every one start to finish, usually live on stream so you can hang out with
            me along the way, and only then does it get a score and a tier.
          </p>
          <p>
            I'm nonbinary, bi, and pan, and I'm comfortable with all three. I've called myself bi for years, and pan feels
            right too since gender doesn't really matter to me when it comes to attraction. My content isn't centered around
            LGBTQIA+, but it's still part of who I am. At the end of the day, I'm just here to share what I love and create a
            space where everyone can feel welcome and be themselves.
          </p>
          <p>
            Browse the <Link to="/reviews" className="link">reviews</Link> to see the cards, the <Link to="/tier-list" className="link">tier list</Link> to
            see the whole collection ranked, and the <Link to="/guidelines" className="link">guidelines</Link> for the rules of the game.
          </p>
        </div>
      </section>

      <section className="about-two">
        <div className="flipin d4">
          <ProfileCard />
        </div>

        <div className="about-stack">
          <div className="about-panel flipin d5">
            <h2 className="ph logo-type">Hobbies</h2>
            {HOBBIES.map(({ Icon, title, desc, element }) => (
              <div key={title} className="hobby">
                <ElementBadge element={element}><Icon /></ElementBadge>
                <div><b>{title}</b><span>{desc}</span></div>
              </div>
            ))}
          </div>
          <div className="about-panel flipin d6">
            <h2 className="ph logo-type">Likes and dislikes</h2>
            <div className="likes">
              <span className="lbl">Likes</span>
              <div>{LIKES.map((l) => <span key={l} className="like">{l}</span>)}</div>
              <span className="lbl">Dislikes</span>
              <div>{DISLIKES.map((d) => <span key={d} className="dislike">{d}</span>)}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="about-panel watch-panel flipin d6">
        <h2 className="ph logo-type">Where to watch</h2>
        <div className="watch-rows">
          {WATCH_LINKS.map(({ href, Icon, name, handle, body }) => (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="hobby watch-row">
              <ElementBadge element={WATCH_ELEMENTS[name]}><Icon /></ElementBadge>
              <div><b>{name} · {handle}</b><span>{body}</span></div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
