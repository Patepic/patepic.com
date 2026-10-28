import { Blossom } from "../components/ui/decor";
import { SectionHeading, TextBox, PaperButton } from "../components/v3/paper";
import { creator } from "../data/creator";
import { getTierColor, getRarity } from "../lib/tier";
import { RarityMark } from "../components/RarityMark";
import { usePageTitle } from "../hooks/usePageTitle";

const tiers = [
  { tier: "★", label: "Favorite", desc: "Personal favorite. Not always the best, but the one that stuck with me the most." },
  { tier: "S+", label: "Masterpiece", desc: "Everything I expected and more. A flawless experience that I can't stop thinking about." },
  { tier: "S", label: "Elite", desc: "Exceptional from beginning to end. A few minor flaws exist, but they never get in the way." },
  { tier: "A", label: "Excellent", desc: "Easy to recommend. Consistently engaging with only a handful of flaws." },
  { tier: "B", label: "Great", desc: "A strong experience that delivers on its promises. Some noticeable flaws hold it back." },
  { tier: "C", label: "Above Average", desc: "Moments of brilliance surrounded by too much filler." },
  { tier: "D", label: "Below Average", desc: "The vision was there. Almost nothing else was." },
  { tier: "F", label: "Avoid", desc: "Either scored 3 or below, or a game I can't recommend regardless of the score." },
];

const principles = [
  { title: "I finish the game", body: "Every review is based on a credits-rolling playthrough. I finish almost everything I play." },
  { title: "Scores are a range not a ranking", body: "An 8 and a 9 tell you something. The difference between two 8s tells you nothing." },
  { title: "I review the game I played", body: "Bugs at launch count. Day one patches I had access to also count." },
  { title: "Ignore the crowd", body: "I do not adjust scores to match others. If I disliked a beloved game I will tell you exactly why." },
  { title: "Genre over hype", body: "A great RPG and a great FPS are not competing for the same score." },
  { title: "The tier is the verdict", body: "The score rates the game. The tier says whether I think you should play it, which is why a 5 can still land in F." },
];

const NOTE_COLORS = ["var(--color-blush)", "var(--color-ice)", "#fbe7b8", "#e7dcfb", "#dff3d2", "var(--color-blush)"];

export default function Guidelines() {
  usePageTitle("Guidelines");
  return (
    <div className="v3-pageroot">
      <SectionHeading as="h1" className="v3-page-title flipin d2">Guidelines</SectionHeading>
      <TextBox name={creator.name} className="v3-intro v3-intro-wide flipin d3">
        A score tells you how good the game is. The tier tells you whether I think you should play it. Each tier below
        carries a short note on what that ranking means to me. Spot a tier on a review and look it up here.
      </TextBox>

      <section className="v3-yig-block">
        <SectionHeading>The Tiers</SectionHeading>
        <div className="v3-key">
          {tiers.map(({ tier, label, desc }, i) => {
            const rarity = getRarity(tier);
            return (
              <div key={tier} className={`v3-key-row flipin d${(i % 6) + 1}`} style={{ "--tier": getTierColor(tier) }}>
                {tier === "★" && <Blossom detailed className="phc-blossom v3-panel-blossom text-mango-yellow" />}
                <div className="v3-key-sticker"><span className="logo-type">{tier}</span></div>
                <div className="v3-key-body">
                  <h3>
                    {label}
                    <span className={`rarity-${rarity.tone}`}><RarityMark symbol={rarity.symbol} count={rarity.stars} /></span>
                  </h3>
                  <p>{desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="v3-yig-block">
        <SectionHeading>The Principles</SectionHeading>
        <ol className="v3-rules">
          {principles.map((p, i) => (
            <li key={p.title} className={`v3-rule flipin d${(i % 6) + 1}`} style={{ "--c": NOTE_COLORS[i] }}>
              <span className="v3-rule-num logo-type" aria-hidden="true">{i + 1}</span>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <TextBox name={creator.name} className="v3-quote">
        &ldquo;The score gets you in the door. The review tells you if you should stay.&rdquo;
      </TextBox>
      <div className="v3-btnrow">
        <PaperButton to="/tier-list">See the tier list</PaperButton>
        <PaperButton to="/reviews" alt>Browse reviews</PaperButton>
      </div>
    </div>
  );
}
