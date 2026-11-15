import { SectionHeading, PaperButton, PageHead } from "../components/paper";
import { getTierColor } from "../lib/tier";
import { getElement, ElementBadge } from "../lib/elements";
import { usePageTitle } from "../hooks/usePageTitle";

const tiers = [
  { tier: "★", label: "Favorite", desc: "My personal favorites. Not always the best games, but the ones that stuck with me most." },
  { tier: "S+", label: "Masterpiece", desc: "As good as it gets for me. I'd change almost nothing, and I still think about it." },
  { tier: "S", label: "Elite", desc: "Great from start to end. It has a few small flaws, but they never got in my way." },
  { tier: "A", label: "Excellent", desc: "Easy to recommend. It has a few flaws, but I had fun almost the whole time." },
  { tier: "B", label: "Great", desc: "Worth playing, but it has some flaws I couldn't ignore." },
  { tier: "C", label: "Above Average", desc: "Some really good parts, with too much filler around them." },
  { tier: "D", label: "Below Average", desc: "It had some good ideas, but not much else worked." },
  { tier: "F", label: "Avoid", desc: "Scored 3 or below, or a game I wouldn't recommend no matter the score." },
];

const principles = [
  { title: "I finish the game", body: "Every review comes after I finish the game. I finish almost everything I play." },
  { title: "Scores aren't a ranking", body: "Two games with the same score aren't ranked against each other. An 8 is just an 8." },
  { title: "I review the game I played", body: "Bugs I ran into count, and so do the patches I had when I played." },
  { title: "My score is my own", body: "I don't change scores to match anyone else. If I didn't like a game people love, I'll tell you why." },
  { title: "I judge a game against its genre", body: "I compare an RPG to other RPGs, not to shooters." },
  { title: "The tier is what matters", body: "The score rates the game. The tier says if I think you should play it, which is why a 5 can still end up in F." },
];

export default function Guidelines() {
  usePageTitle("Guidelines");
  return (
    <div>
      <PageHead title="Guidelines">
        The score is how good I think a game is. The tier is whether I think you should play it.
      </PageHead>

      <section className="yig-block">
        <SectionHeading>The Tiers</SectionHeading>
        <div className="key">
          {tiers.map(({ tier, label, desc }, i) => {
            const element = getElement(tier);
            return (
              <div key={tier} className={`key-row flipin d${(i % 6) + 1}`} style={{ "--tier": getTierColor(tier) }}>
                <div className="key-sticker"><span className="logo-type">{tier}</span></div>
                <div className="key-body">
                  <h3>
                    {label}
                    {/* the element the tier's cards wear, so a card's badge can be looked up here */}
                    <span className="key-element"><ElementBadge element={element} />{element.name}</span>
                  </h3>
                  <p>{desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="yig-block">
        <SectionHeading>The Principles</SectionHeading>
        <ol className="rules">
          {principles.map((p, i) => (
            <li key={p.title} className={`rule flipin d${(i % 6) + 1}`}>
              <span className="rule-num logo-type" aria-hidden="true">{i + 1}</span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="btnrow is-spaced">
        <PaperButton to="/tier-list">See the tier list</PaperButton>
        <PaperButton to="/reviews" alt>Browse reviews</PaperButton>
      </div>
    </div>
  );
}
