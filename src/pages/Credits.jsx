import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useReviews } from "../hooks/useReviews";
import { SectionHeading, TextBox } from "../components/v3/paper";
import { creator } from "../data/creator";
import { PlatformIcon } from "../components/PlatformIcon";
import { PrideFlags } from "../components/PrideFlags";
import { usePageTitle } from "../hooks/usePageTitle";

const PAGE_SIZE = 12;

const safeUrl = (url) => (/^https?:\/\//i.test(url || "") ? url : null);

const CreditName = ({ name, url }) => {
  const href = safeUrl(url);
  if (!href) return <span>{name}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="v3-link">
      {name} <ArrowUpRight className="inline w-4 h-4 align-[-0.15em]" aria-hidden="true" />
    </a>
  );
};

export default function Credits() {
  usePageTitle("Credits");
  const { reviews, loading } = useReviews();
  const [requestedPage, setPage] = useState(1);
  const [expandedArtists, setExpandedArtists] = useState(() => new Set());

  const toggleArtist = (key) => {
    setExpandedArtists((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const artists = useMemo(() => {
    const byName = new Map();
    for (const review of reviews) {
      const name = (review.imageCredit || "").trim();
      if (!name) continue;
      const entry = byName.get(name.toLowerCase()) || { name, games: [] };
      entry.games.push(review);
      byName.set(name.toLowerCase(), entry);
    }
    return [...byName.values()]
      .map((entry) => {
        const urls = [...new Set(entry.games.map((game) => safeUrl(game.imageCreditUrl)).filter(Boolean))];
        return {
          ...entry,
          url: urls.length === 1 ? urls[0] : null,
          perImageLinks: urls.length > 1,
          games: entry.games.sort((a, b) => a.title.localeCompare(b.title)),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [reviews]);

  const totalPages = Math.max(1, Math.ceil(artists.length / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const pageArtists = artists.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="v3-pageroot">
      <SectionHeading as="h1" className="v3-page-title flipin d2">Credits</SectionHeading>
      <TextBox name={creator.name} className="v3-intro v3-intro-wide flipin d3">
        I didn't make the art on this site. Most of it is official game art or other people's work, and the only images
        that are mine are screenshots from my own gameplay. These are the artists whose work I'm using, with links to where
        you can find more of it.
      </TextBox>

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
        {loading ? (
          <div className="v3-skel h-32" aria-label="Loading credits" />
        ) : artists.length === 0 ? (
          <p className="text-center font-bold">I'm still adding these. Each review will credit the artist of its image as I go.</p>
        ) : (
          <>
            {pageArtists.map(({ name, url, perImageLinks, games }) => {
              const isOpen = expandedArtists.has(name.toLowerCase());
              return (
                <div key={name} className="v3-credit">
                  <span className="v3-credit-who"><CreditName name={name} url={url} /></span>
                  <span className="v3-credit-dots" aria-hidden="true" />
                  <div className="v3-credit-what">
                    {games.length === 1 ? (
                      <>Artwork used on <Link to={`/reviews/${games[0].slug}`} className="v3-game">{games[0].title}</Link></>
                    ) : (
                      <>
                        <button type="button" onClick={() => toggleArtist(name.toLowerCase())} aria-expanded={isOpen} className="v3-credit-toggle">
                          Artwork used on {games.length} reviews
                          <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                        </button>
                        <div className={`v3-credit-drawer${isOpen ? " is-open" : ""}`} inert={!isOpen}>
                          <ul className="v3-credit-list">
                            {games.map((game) => (
                              <li key={game.slug}>
                                <Link to={`/reviews/${game.slug}`} className="v3-game">{game.title}</Link>
                                {perImageLinks && safeUrl(game.imageCreditUrl) && (
                                  <a href={safeUrl(game.imageCreditUrl)} target="_blank" rel="noopener noreferrer" aria-label={`Image source for ${game.title}`} className="v3-credit-source">
                                    Image source <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  </a>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {totalPages > 1 && (
              <nav className="v3-pager" aria-label="Pages">
                <button type="button" onClick={() => setPage(page - 1)} disabled={page === 1} className="v3-pg is-arrow" aria-label="Previous page">◀</button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button key={p} type="button" onClick={() => setPage(p)} aria-current={page === p ? "page" : undefined} className={`v3-pg${page === p ? " is-on" : ""}`}>{p}</button>
                ))}
                <button type="button" onClick={() => setPage(page + 1)} disabled={page === totalPages} className="v3-pg is-arrow" aria-label="Next page">▶</button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
