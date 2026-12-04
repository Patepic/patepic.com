import { LoadingCard } from "../ReviewCard";

/*
 * Loading stand-ins built from the real layouts' own classes, so the page keeps its shape while it loads: soft lines
 * where text will be, plain dark forest green where art will be, and face-down cards where cards will be. They wait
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
  <section className="section" aria-hidden="true">
    <div className="playing skel-wait">
      <div className="playing-game">
        <span className="playing-cover" />
        <span className="min-w-0 flex-1"><Line w="110px" /><Line w="55%" title /><Line w="40%" /></span>
      </div>
    </div>
  </section>
);

export const ReviewSkeleton = () => (
  <div className="review skel-wait" aria-label="Loading the review">
    <div className="review-column" style={UNKNOWN_TIER}>
      <div className="review-hero-frame skel-deck" />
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

export const YearSkeleton = () => (
  <div className="skel-wait" aria-label="Loading the year">
    <div className="goty mt-10">
      <LoadingCard />
      <div>
        <Line w="160px" />
        <Line w="60%" title />
        <Lines widths={["40%", "52%", "36%"]} />
      </div>
    </div>
    <div className="statcard skel-statcard" />
  </div>
);
