import { Link } from "react-router-dom";
import { Code2, Gamepad2, PenLine, Trophy } from "lucide-react";
import { creator } from "../data/creator";
import { PrideFlags } from "../components/PrideFlags";
import { Blossom } from "../components/ui/decor";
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

const HOBBIES = [
  { Icon: Gamepad2, title: "Gaming", desc: "RPGs and adventure titles are my go-to.", color: "#6FB1E0" },
  { Icon: PenLine, title: "Writing game reviews", desc: "I break games down after the credits roll.", color: "#DE5A94" },
  { Icon: Code2, title: "Coding", desc: "I tinker with small projects and tools between streams.", color: "#A08FDD" },
  { Icon: Trophy, title: "Sports", desc: "I love watching baseball and hockey.", color: "#6CC4A1" },
];

const LIKES = ["Coffee", "Baseball", "Hockey", "RPGs", "Fried / comfort food"];
const DISLIKES = ["Slow internet", "Cold weather", "Brutal difficulty spikes"];

export default function About() {
  usePageTitle("About");

  return (
    <div className="v3-pageroot">
      <SectionHeading as="h1" className="v3-page-title flipin d2" sub="The person behind the reviews.">Who is {creator.name}?</SectionHeading>

      <section className="v3-about-intro">
        <div className="v3-stage flipin d3">
          <span className="v3-curtain is-left" aria-hidden="true" />
          <span className="v3-curtain is-right" aria-hidden="true" />
          <img src={modelImg} alt={`${creator.name}'s VTuber model`} className="v3-stage-model" />
          <span className="v3-stage-floor" aria-hidden="true" />
          <span className="v3-flag v3-stage-plate">Reviewer · Streamer · VTuber</span>
          <Blossom detailed className="phc-blossom v3-stage-b1 text-mango-yellow" />
          <Blossom detailed className="phc-blossom v3-stage-b2 text-pink-dusty" />
        </div>
        <TextBox name={creator.name} className="v3-about-text flipin d4">
          <p>
            I'm a game reviewer, streamer and VTuber with strong opinions on games. Most of what I review gets played live on
            stream, and some of it off stream when a game is better that way. Either way, I don't review anything until the
            credits roll, and I don't change a score to match the crowd.
          </p>
          <p>
            I'm nonbinary and use both bi and pan to describe my sexuality. I've identified as bi for a long time, and pan fits
            me too since gender doesn't play a role in who I'm attracted to. I don't make LGBTQIA+ content, but I want everyone
            to feel welcome in my space.
          </p>
          <p>
            The <Link to="/reviews" className="v3-link">reviews</Link> are the main event, the <Link to="/tier-list" className="v3-link">tier list</Link> is
            where they all settle, and the <Link to="/guidelines" className="v3-link">guidelines</Link> explain why a 5 can still land in F.
          </p>
        </TextBox>
      </section>

      <section className="v3-about-two">
        <div className="v3-tattle flipin d4">
          <div className="v3-tattle-head"><span className="v3-tt-tag">Tattle</span><b>{creator.name}</b></div>
          <dl>
            {PROFILE.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          <p className="v3-tattle-quote">"That's {creator.name}! They finish every game before they judge it. Pretty fair, huh?"</p>
        </div>

        <div className="v3-about-stack">
          <div className="v3-about-panel flipin d5">
            <h2 className="v3-ph logo-type">Hobbies</h2>
            {HOBBIES.map(({ Icon, title, desc, color }) => (
              <div key={title} className="v3-hobby">
                <i style={{ "--c": color }} aria-hidden="true"><Icon /></i>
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
