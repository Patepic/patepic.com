import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Code2, Gamepad2, PenLine, Trophy } from "lucide-react";
import { creator } from "../data/creator";
import { PrideFlags } from "../components/PrideFlags";
import { ReviewCard, VCardFace } from "../components/ReviewCard";
import { ELEMENTS, ElementBadge } from "../lib/elements";
import { useReviews } from "../hooks/useReviews";
import { getTier } from "../lib/tier";
import { SectionHeading, TextBox } from "../components/v3/paper";
import { WatchTiles } from "../components/v3/WatchTiles";
import modelImg from "../assets/model.png";
import { usePageTitle } from "../hooks/usePageTitle";

const PROFILE = [
  { label: "Birthday", value: "October 24" },
  { label: "Debut", value: "TBD" },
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
  const shared = { element: ELEMENTS.sakura, score: "★", title: creator.name, year: new Date().getFullYear(), footer: <PrideFlags />, plate: "Creator", pills: ["Unit: Wild Card", "Handlers"] };
  return (
    <div className="pc-wrap v3-vcard creator-card v3-profile-card">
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
        <div className="v3-vcard-face creator-side v3-cardback" aria-hidden={flipped}>
          <span className="v3-cardback-frame">
            <ElementBadge element={ELEMENTS.sakura} className="v3-cardback-badge" />
            <span className="v3-cardback-name logo-type">{creator.name}</span>
            <span className="v3-cardback-sub">Profile card</span>
            <span className="v3-cardback-tap">Click to turn over</span>
          </span>
        </div>
        <div className="v3-vcard-face creator-side creator-back" aria-hidden={!flipped}>
          <VCardFace {...shared} plain stats="Profile" body={`"That's ${creator.name}! They finish every game before they judge it. Pretty fair, huh?"`} />
          <dl className="v3-profile-list">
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
  const { reviews } = useReviews();
  const hand = useRandomHand(reviews);

  return (
    <div className="v3-pageroot">
      <SectionHeading as="h1" className="v3-page-title flipin d2" sub="The person behind the reviews.">Who is {creator.name}?</SectionHeading>

      <section className="v3-about-intro">
        {/* the model breaks out of a gold full art panel, with three of my best games fanned out behind like a hand */}
        <div className="v3-spread flipin d3">
          <div className="v3-spread-fan">
            {hand.map((review, i) => (
              <div key={review.slug} className="v3-spread-card" style={{ "--tilt": `${FAN_TILT[i]}deg` }}>
                <ReviewCard review={review} />
              </div>
            ))}
          </div>
          <span className="v3-spread-panel" aria-hidden="true" />
          <img src={modelImg} alt={`${creator.name}'s VTuber model`} className="v3-spread-model" />
          <span className="v3-flag v3-spread-plate">Reviewer · Streamer · VTuber</span>
        </div>
        <TextBox className="v3-about-text flipin d4">
          <p>
            Hey, I'm {creator.name}! Every game I finish becomes a card in my collection. I started reviewing because I kept
            seeing games judged off a few hours, or off whatever the internet was saying that week, and I wanted a place that
            gives each game a fair shot. So I play every one start to finish, usually live on stream so you can hang out with
            me along the way, and only then does it get a score and a tier. No early calls, and no bending to hype.
          </p>
          <p>
            I'm nonbinary, and I identify as both bi and pan. I've called myself bi for a long time, and pan fits too, since
            gender doesn't play a role in who I'm attracted to. I don't make LGBTQIA+ content, but it's part of who I am,
            and I want everyone who stops by to feel safe and welcome at the table.
          </p>
          <p>
            Browse the <Link to="/reviews" className="v3-link">reviews</Link> to see the cards, the <Link to="/tier-list" className="v3-link">tier list</Link> to
            see the whole collection ranked, and the <Link to="/guidelines" className="v3-link">guidelines</Link> for the rules of the game.
          </p>
        </TextBox>
      </section>

      <section className="v3-about-two">
        <div className="flipin d4">
          <ProfileCard />
        </div>

        <div className="v3-about-stack">
          <div className="v3-about-panel flipin d5">
            <h2 className="v3-ph logo-type">Hobbies</h2>
            {HOBBIES.map(({ Icon, title, desc, element }) => (
              <div key={title} className="v3-hobby">
                <ElementBadge element={element}><Icon /></ElementBadge>
                <div><b>{title}</b><span>{desc}</span></div>
              </div>
            ))}
          </div>
          <div className="v3-about-panel flipin d6">
            <h2 className="v3-ph logo-type">Likes and dislikes</h2>
            <div className="v3-likes">
              <span className="v3-lbl">♥ Likes</span>
              <div>{LIKES.map((l) => <span key={l} className="v3-like">{l}</span>)}</div>
              <span className="v3-lbl">✕ Dislikes</span>
              <div>{DISLIKES.map((d) => <span key={d} className="v3-dislike">{d}</span>)}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="v3-yig-block">
        <SectionHeading>Where to watch</SectionHeading>
        <WatchTiles />
      </section>
    </div>
  );
}
