const coverSrc = (url) => (!url ? null : url.startsWith("http") ? url : `https://${url}`);

export function NowPlayingStrip({ game }) {
  const cover = coverSrc(game.cover_url);

  return (
    <div className="np-strip" data-testid="now-playing-strip">
      <div className="np-body">
        <div className="np-media">
          {cover && <img src={cover} alt="" loading="lazy" className="np-cover" />}
          <p className="np-pill">
            <span className="np-dot" aria-hidden="true" />
            Live now
          </p>
        </div>
        <div className="min-w-0">
          <h2 className="wordmark text-2xl sm:text-3xl text-charcoal-brown">{game.title}</h2>
          {game.note && <p className="mt-2 max-w-[32ch] text-sm sm:text-base leading-relaxed text-pretty text-charcoal-brown">{game.note}</p>}
        </div>
      </div>
    </div>
  );
}
