import { Link } from "react-router-dom";
import { Code2, Gamepad2, PenLine, Trophy } from "lucide-react";
import { creator } from "../data/creator";
import { PrideFlags } from "../components/PrideFlags";
import { ELEMENTS, EMBLEM, ElementBadge } from "../lib/elements";
import { PaperButton, PageHead, SectionHeading } from "../components/paper";
import { WATCH_LINKS } from "../components/WatchLinks";
import { usePageTitle } from "../hooks/usePageTitle";
import { useReviews } from "../hooks/useReviews";

const PROFILE = [
  { label: "Birthday", value: "October 24" },
  { label: "Height", value: "169 cm" },
  { label: "Based in", value: "Eastern United States" },
  { label: "Oshi mark", value: "🖤🌸🐶" },
  { label: "Gender", value: <><PrideFlags only={["Nonbinary"]} />Nonbinary</> },
  { label: "Pronouns", value: "They/Them" },
  { label: "Orientation", value: <><PrideFlags only={["Bisexual", "Pansexual"]} />Bisexual, Pansexual</> },
  { label: "Unit", value: "Wild Card" },
  { label: "Community", value: "Handlers" },
];

const HOBBIES = [
  { Icon: Gamepad2, title: "Gaming", desc: "RPGs and adventure titles are my go-to.", element: ELEMENTS.water },
  { Icon: PenLine, title: "Writing game reviews", desc: "I break games down after the credits roll.", element: ELEMENTS.sakura },
  { Icon: Code2, title: "Coding", desc: "I tinker with small projects and tools in my spare time.", element: ELEMENTS.glitch },
  { Icon: Trophy, title: "Sports", desc: "I love watching baseball and hockey.", element: ELEMENTS.grass },
];

const LIKES = ["Coffee", "Baseball", "Hockey", "RPGs", "Fried / comfort food"];
const DISLIKES = ["Slow internet", "Cold weather", "Brutal difficulty spikes"];

/** My profile, laid out like a talent page: emblem and name up top, the details listed underneath. */
const ProfilePanel = () => (
  <section className="profile-panel" aria-label={`${creator.name}'s profile`}>
    <div className="profile-panel-head">
      <ElementBadge element={EMBLEM} className="profile-panel-badge" />
      <div>
        <p className="profile-panel-name">{creator.name}</p>
        <p className="profile-panel-role">VTuber · Game reviewer</p>
      </div>
    </div>
    <dl className="profile-panel-list">
      {PROFILE.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </section>
);

export default function About() {
  usePageTitle("About");
  const { reviews } = useReviews();
  const favorite = reviews.find((r) => r.isFeatured);

  // a VTuber-style profile: my details beside the intro and a likes and dislikes ledger,
  // then hobbies and where to watch side by side
  return (
    <>
    <PageHead title="About" />
    <article className="about-doc flipin d2">
      <div className="about-top">
        <div className="about-figure"><ProfilePanel /></div>
        <div className="about-profile">
          <div className="about-intro">
            <p>
              Hey, I'm {creator.name} (they/them)! I'm a <b>VTuber</b> and <b>game reviewer</b> from the Eastern United States, and
              I'm the kind of player who has to see the credits. If I start a game, I finish it, and I don't judge a game until I
              have. That stubbornness is what got me reviewing in the first place.
            </p>
            <p>
              {/* the Favorite set in the admin, so this line follows it without anyone editing the page */}
              {favorite && <>My favorite game of all time? <Link to={`/reviews/${favorite.slug}`} className="link">{favorite.title}</Link>, no contest. </>}
              I'm <b>nonbinary</b> and <b>bi/pan</b>, and I want everyone who stops by, my Handlers included, to feel welcome
              exactly as they are.
            </p>
          </div>
          <SectionHeading>Likes and Dislikes</SectionHeading>
          {/* the same pros and cons ledger the reviews use, so I get reviewed too */}
          <section className="ledger" aria-label="Likes and Dislikes">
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
          <SectionHeading>Hobbies</SectionHeading>
          <ul className="hobby-tiles">
            {HOBBIES.map(({ Icon, title, desc, element }) => (
              <li key={title}>
                <ElementBadge element={element}><Icon /></ElementBadge>
                <div><b>{title}</b><span>{desc}</span></div>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <SectionHeading>Where to Watch</SectionHeading>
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
    </>
  );
}
