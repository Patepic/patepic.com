/*
 * Loading stand-ins built from the real layouts' own classes, so the page keeps its shape while it loads: soft lines
 * where text will be, plain dark forest green where art will be, and empty album sleeves where albums will be. They wait
 * a moment before showing (skel-wait), so a quick load goes straight to the content without a flash.
 */

const Line = ({ w = "100%", title = false }) => <span className={`skel-line${title ? " is-title" : ""}`} style={{ width: w }} />;

const Lines = ({ widths }) => <span className="skel-lines">{widths.map((w, i) => <Line key={i} w={w} />)}</span>;

const UNKNOWN_TIER = { "--tier": "color-mix(in srgb, var(--accent-light) 45%, var(--paper))" };

// the same strip as the real banner, the slides either side peeking out, so it doesn't widen when the slides come in
export const ShowcaseSkeleton = () => (
  <section className="showcase" aria-label="Loading the highlights">
    <div className="showcase-track">
      {[-1, 0, 1].map((offset) => (
        <div key={offset} className={`showcase-slide is-pattern${offset ? " is-side" : ""}`} style={{ "--offset": offset }}>
          {!offset && (
            <div className="showcase-cap skel-wait">
              <Line w="90px" />
              <Line w="80%" title />
              <Lines widths={["92%", "70%"]} />
              <Line w="150px" title />
            </div>
          )}
        </div>
      ))}
    </div>
  </section>
);

export const PlayingSkeleton = () => (
  <div className="playing skel-wait" aria-hidden="true">
    <div className="playing-game">
      <span className="playing-cover" />
      <span className="min-w-0 flex-1"><Line w="110px" /><Line w="55%" title /><Line w="40%" /></span>
    </div>
  </div>
);

export const ReviewSkeleton = () => (
  <div className="review skel-wait" aria-label="Loading the review">
    <div className="review-column" style={UNKNOWN_TIER}>
      <div className="review-hero-mount"><div className="review-hero-frame skel-deck" /></div>
      <div className="skel-prose">
        <Lines widths={["98%", "95%", "97%", "60%"]} />
        <Lines widths={["96%", "98%", "92%", "94%", "45%"]} />
      </div>
    </div>
  </div>
);

export const AwardSkeleton = () => (
  <article className="award skel-wait" aria-hidden="true">
    <div className="award-head">
      <span className="award-cover skel-deck" />
      <Lines widths={["30%", "70%"]} />
    </div>
    <span className="skel-badges"><Lines widths={["80%", "64%"]} /></span>
  </article>
);

// stands in for the numbers while the reviews load; the opening above already shows the year
/** The Year in Numbers while it loads: four stat tiles, then the tier and month panels. */
export const YearSkeleton = () => (
  <section className="section yig-block skel-wait" aria-label="Loading the year">
    <div className="numbers">
      <dl className="numbers-big numbers-skel-big">
        {Array.from({ length: 4 }, (_, i) => <div key={i}><Line w="40%" title /><Line w="70%" /></div>)}
      </dl>
      <div className="numbers-panel"><Lines widths={["30%", "92%", "84%", "96%", "70%", "88%"]} /></div>
      <div className="numbers-panel"><Lines widths={["30%", "92%", "84%", "96%", "70%", "88%"]} /></div>
    </div>
  </section>
);

/** The opening's Game of the Year details while they load. */
export const WrappedSkeleton = () => (
  <div className="wrapped-goty">
    <Lines widths={["40%", "70%"]} />
    <span className="skel-lines skel-badges"><Line w="85%" /><Line w="60%" /></span>
  </div>
);
