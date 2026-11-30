// titles match whatever their case, spacing or accents, so "Pokémon" and "Pokemon" count as the same game
const sameTitle = (title) => String(title || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Whether the game I'm playing has a review up yet, by the same IGDB game or the same name. */
export const isReviewed = (playing, reviews) =>
  (reviews || []).some((r) => (playing.igdb_id && r.igdb_id === playing.igdb_id) || sameTitle(r.title) === sameTitle(playing.title));
