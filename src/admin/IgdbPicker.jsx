import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Image as ImageIcon, Search } from "lucide-react";
import { adminSearchIgdb, adminFetchIgdbGame, errorMessage } from "./api";
import { igdbImage } from "@/lib/igdb";

/**
 * Finds the game on IGDB and picks its two images: the box art for the cards and a wide artwork or screenshot for
 * the review page. Saves IGDB ids only; the site builds the image URLs at the size each place needs.
 */
export function IgdbPicker({ title, igdbId, cardImage, heroImage, gallery, minutes, onChange }) {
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
      // reviews of 5 minutes or more get two shots picked for them; shorter ones only get the ones chosen here
      onChange({ igdb_id: picked.id, card_image: picked.cover, hero_image: picked.hero, gallery: minutes >= 5 ? picked.gallery : [] });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const wide = game ? [...game.artworks.map((id) => ({ id, kind: "Artwork" })), ...game.screenshots.map((id) => ({ id, kind: "Screenshot" }))] : [];
  // up to two shots go in the review text; picking a third drops the first
  const toggleShot = (id) => onChange({ gallery: gallery.includes(id) ? gallery.filter((g) => g !== id) : [...gallery, id].slice(-2) });
  const card = igdbImage(cardImage, "cover_big");
  const hero = igdbImage(heroImage, "720p") || card;

  return (
    <div className="igdb">
      <div className="flex gap-2">
        <label className="field search flex-1">
          <Search className="w-4 h-4" aria-hidden="true" />
          <input
            placeholder="Search IGDB…"
            value={query ?? title}
            onChange={(e) => setQuery(e.target.value)}
            // Enter searches rather than submitting the review
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
            aria-label="Search IGDB"
          />
        </label>
        <button type="button" className="btn is-small" onClick={search} disabled={searching}>{searching ? "Searching…" : "Search"}</button>
      </div>

      {results && (
        results.length === 0 ? <p className="empty-note">Nothing on IGDB by that name.</p> : (
          <ul className="igdb-hits">
            {results.map((hit) => (
              <li key={hit.id}>
                <button type="button" className="igdb-hit" onClick={() => pick(hit)}>
                  <span className="igdb-thumb">{hit.cover ? <img src={igdbImage(hit.cover, "cover_small")} alt="" loading="lazy" /> : <ImageIcon className="w-4 h-4" aria-hidden="true" />}</span>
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

      <div className="igdb-picked">
        <figure>
          <span className="igdb-card">{card ? <img src={card} alt="" /> : <ImageIcon className="w-6 h-6" aria-hidden="true" />}</span>
          <figcaption>Card</figcaption>
        </figure>
        <figure>
          <span className="cover-pick">{hero ? <img src={hero} alt="" /> : <ImageIcon className="w-6 h-6" aria-hidden="true" />}</span>
          <figcaption>Review page{heroImage ? "" : card ? " (box art, no wide art picked)" : ""}</figcaption>
        </figure>
      </div>

      {game && (
        wide.length === 0 ? <p className="empty-note">IGDB has no artworks or screenshots for {game.name}, so the review page uses the box art.</p> : (
          <>
            <span className="alabel">Review page image · {game.name}</span>
            <ul className="igdb-strip">
              {wide.map(({ id, kind }) => (
                <li key={id}>
                  <button type="button" onClick={() => onChange({ hero_image: id })} aria-pressed={id === heroImage} aria-label={`Use this ${kind.toLowerCase()}`} title={kind}>
                    <img src={igdbImage(id, "logo_med")} alt="" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
            <span className="alabel">Review screenshots · pick up to 2</span>
            {gallery.length === 0 && (
              <p className="empty-note">
                {!minutes ? "No review text yet. At 5+ minutes, picking the game adds two screenshots for you."
                  : minutes < 5 ? `Short review (${minutes} min), so screenshots are up to you.`
                  : `Reads ${minutes} min, no screenshots yet.`}
              </p>
            )}
            <ul className="igdb-strip">
              {wide.map(({ id, kind }) => (
                <li key={id}>
                  <button type="button" onClick={() => toggleShot(id)} aria-pressed={gallery.includes(id)} aria-label={`${gallery.includes(id) ? "Remove" : "Add"} this ${kind.toLowerCase()}`} title={kind}>
                    <img src={igdbImage(id, "logo_med")} alt="" loading="lazy" />
                    {/* the order they go in the review: the first pick comes first */}
                    {gallery.includes(id) && <span className="igdb-order">{gallery.indexOf(id) + 1}</span>}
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
