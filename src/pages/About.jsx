import { useState } from "react";
import { creator } from "../data/creator";
import { PrideFlags } from "../components/PrideFlags";
import { CardBack, VCardFace } from "../components/ReviewCard";
import { PROFILE_ELEMENT } from "../lib/elements";
import { PaperButton, Slab } from "../components/paper";
import { WATCH_LINKS } from "../components/WatchLinks";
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

const HOBBIES = [
  { title: "Gaming", desc: "RPGs and adventure titles are my go-to." },
  { title: "Writing game reviews", desc: "I break games down after the credits roll." },
  { title: "Coding", desc: "I tinker with small projects and tools in my spare time." },
  { title: "Sports", desc: "I love watching baseball and hockey." },
];

const LIKES = ["Coffee", "Baseball", "Hockey", "RPGs", "Fried / comfort food"];
const DISLIKES = ["Slow internet", "Cold weather", "Brutal difficulty spikes"];

function ProfileCard() {
  const [flipped, setFlipped] = useState(false);
  const toggle = () => setFlipped((f) => !f);
  const shared = { element: PROFILE_ELEMENT, score: "★", title: creator.name, year: new Date().getFullYear(), footer: <PrideFlags />, plate: "Creator", pills: ["Unit: Wild Card", "Handlers"] };
  return (
    <Slab title={creator.name} sub="Profile card" grade="★">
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
    </Slab>
  );
}

export default function About() {
  usePageTitle("About");

  // a VTuber-style profile: the card (flip it for the details) beside the intro and a likes and dislikes ledger,
  // then hobbies and where to watch side by side
  return (
    <article className="about-doc flipin d2">
      <h1 className="about-bar">About</h1>
      <div className="about-top">
        <div className="about-figure"><ProfileCard /></div>
        <div className="about-profile">
          <div className="about-intro">
            <p>
              Hey, I'm {creator.name} (they/them)! I'm a <b>VTuber</b> and <b>game reviewer</b> from the Eastern United States, and I
              have one rule: I finish every game before I judge it. Every game I beat gets a score, a tier, and a card in my
              collection, and over 100 games in, that rule hasn't changed. I'm <b>nonbinary</b> and <b>bi/pan</b>, and I want everyone
              who stops by to feel welcome exactly as they are.
            </p>
          </div>
          <h2 className="about-tag">Likes and dislikes</h2>
          {/* the same pros and cons ledger the reviews use, so I get reviewed too */}
          <section className="ledger" aria-label="Likes and dislikes">
            <div className="is-pro">
              <h2>Likes</h2>
              <ul>{LIKES.map((like) => <li key={like}>{like}</li>)}</ul>
            </div>
            <div className="is-con">
              <h2>Dislikes</h2>
              <ul>{DISLIKES.map((dislike) => <li key={dislike}>{dislike}</li>)}</ul>
            </div>
          </section>
        </div>
      </div>

      <div className="about-cols">
        <section>
          <h2 className="about-tag">Hobbies</h2>
          <dl className="about-list">
            {HOBBIES.map(({ title, desc }) => <div key={title}><dt>{title}</dt><dd>{desc}</dd></div>)}
          </dl>
        </section>
        <section>
          <h2 className="about-tag">Where to watch</h2>
          <div className="watch-cards">
            {WATCH_LINKS.map(({ href, Icon, name, handle, body }) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="soc-tile">
                <Icon aria-hidden="true" />
                <span><small>{name}</small>{handle}<em>{body}</em></span>
              </a>
            ))}
          </div>
        </section>
      </div>

      <div className="about-end">
        <PaperButton to="/reviews">Browse the reviews</PaperButton>
      </div>
    </article>
  );
}
