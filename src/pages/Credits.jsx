import { ArrowUpRight } from "lucide-react";
import { PageHead } from "../components/v3/paper";
import { PlatformIcon } from "../components/PlatformIcon";
import { PrideFlags } from "../components/PrideFlags";
import { usePageTitle } from "../hooks/usePageTitle";

const CreditName = ({ name, url }) => (
  <a href={url} target="_blank" rel="noopener noreferrer" className="v3-link">
    {name} <ArrowUpRight className="inline w-4 h-4 align-[-0.15em]" aria-hidden="true" />
  </a>
);

export default function Credits() {
  usePageTitle("Credits");

  return (
    <div>
      <PageHead title="Credits">
        I didn't make the art on this site. The game images are official art from each game's publisher, and the rest is
        other people's work. Here's who to thank, with links to where you can find more.
      </PageHead>

      <div className="v3-bill flipin d4">
        <h2 className="v3-act">Site art</h2>
        <div className="v3-credit">
          <span className="v3-credit-who"><CreditName name="Caz Wolf" url="https://cazwolf.itch.io/" /></span>
          <span className="v3-credit-dots" aria-hidden="true" />
          <div className="v3-credit-what">
            Pixel art for the console icons and the pride flags
            <div className="v3-credit-icons">
              {["GameCube", "Game Boy", "Switch", "SNES"].map((platform) => <PlatformIcon key={platform} platform={platform} />)}
              <PrideFlags />
            </div>
          </div>
        </div>

        <h2 className="v3-act">Review images</h2>
        <div className="v3-credit">
          <span className="v3-credit-who"><CreditName name="IGDB.com" url="https://www.igdb.com/" /></span>
          <span className="v3-credit-dots" aria-hidden="true" />
          <div className="v3-credit-what">
            Box art, artworks and screenshots on the review cards and pages. The art belongs to each game's publisher.
          </div>
        </div>
      </div>
    </div>
  );
}
