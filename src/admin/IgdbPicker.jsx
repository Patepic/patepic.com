import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Image as ImageIcon, Search } from "lucide-react";
import { adminSearchIgdb, adminFetchIgdbGame, errorMessage } from "./api";
import { igdbImage } from "@/lib/igdb";

/**
 * Finds the game on IGDB and picks its two images: the box art for the cards and a wide artwork or screenshot for
 * the review page. Saves IGDB ids only; the site builds the image URLs at the size each place needs.
 */
export function IgdbPicker({ title, igdbId, cardImage, heroImage, onChange }) {
  // starts as the review's title and follows it until edited
  const [query, setQuery] = useState(null);
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [game, setGame] = useState(null);

  // an existing review opens with its game's images ready to swap
  useEffect(() => {
    if (!igdbId || game?.id === igdbId) return;
    adminFetchIgdbGame(igdbId).then(setGame).catch((e) => toast.error(errorMessage(e)));
  }, [igdbId, game?.id]);

  const search = async () => {
    const q = (query ?? title).trim();
    if (!q) return;
    setSearching(true);
    try {
      setResults(await adminSearchIgdb(q));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSearching(false);
    }
  };

  const pick = async (hit) => {
    setResults(null);
    try {
      const picked = await adminFetchIgdbGame(hit.id);
      setGame(picked);
      // the API's pick: wide key art, else an in-game shot; the box art itself is the last resort
      onChange({ igdb_id: picked.id, card_image: picked.cover, hero_image: picked.hero });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const wide = game ? [...game.artworks.map((id) => ({ id, kind: "Artwork" })), ...game.screenshots.map((id) => ({ id, kind: "Screenshot" }))] : [];
  const card = igdbImage(cardImage, "cover_big");
  const hero = igdbImage(heroImage, "720p") || card;

  return (
    <div className="v3-igdb">
      <div className="flex gap-2">
        <label className="v3-field v3-search flex-1">
          <Search className="w-4 h-4" aria-hidden="true" />
          <input
            placeholder="Search IGDB…"
            value={query ?? title}
            onChange={(e) => setQuery(e.target.value)}
            // Enter searches rather than submitting the review
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
            aria-label="Search IGDB"
            data-testid="admin-igdb-search"
          />
        </label>
        <button type="button" className="v3-btn is-small" onClick={search} disabled={searching}>{searching ? "Searching…" : "Search"}</button>
      </div>

      {results && (
        results.length === 0 ? <p className="v3-empty-note">Nothing on IGDB by that name.</p> : (
          <ul className="v3-igdb-hits">
            {results.map((hit) => (
              <li key={hit.id}>
                <button type="button" className="v3-igdb-hit" onClick={() => pick(hit)}>
                  <span className="v3-igdb-thumb">{hit.cover ? <img src={igdbImage(hit.cover, "cover_small")} alt="" loading="lazy" /> : <ImageIcon className="w-4 h-4" aria-hidden="true" />}</span>
                  <span className="min-w-0">
                    <b>{hit.name}</b>
                    <small>{[hit.year, hit.platforms.join(", ")].filter(Boolean).join(" · ")}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )
      )}

      <div className="v3-igdb-picked">
        <figure>
          <span className="v3-igdb-card">{card ? <img src={card} alt="" /> : <ImageIcon className="w-6 h-6" aria-hidden="true" />}</span>
          <figcaption>Card</figcaption>
        </figure>
        <figure>
          <span className="v3-cover-pick">{hero ? <img src={hero} alt="" /> : <ImageIcon className="w-6 h-6" aria-hidden="true" />}</span>
          <figcaption>Review page{heroImage ? "" : card ? " (box art, no wide art picked)" : ""}</figcaption>
        </figure>
      </div>

      {game && (
        wide.length === 0 ? <p className="v3-empty-note">IGDB has no artworks or screenshots for {game.name}, so the review page uses the box art.</p> : (
          <>
            <span className="v3-alabel">Review page image · {game.name}</span>
            <ul className="v3-igdb-strip">
              {wide.map(({ id, kind }) => (
                <li key={id}>
                  <button type="button" onClick={() => onChange({ hero_image: id })} aria-pressed={id === heroImage} aria-label={`Use this ${kind.toLowerCase()}`} title={kind}>
                    <img src={igdbImage(id, "logo_med")} alt="" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )
      )}
    </div>
  );
}
