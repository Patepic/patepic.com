import { LoadingCard } from "../ReviewCard";

/*
 * Loading stand-ins built from the real layouts' own classes, so the page keeps its shape while it loads: soft lines
 * where text will be, plain dark forest green where art will be, and face-down cards where cards will be. They wait
 * a moment before showing (skel-wait), so a quick load goes straight to the content without a flash.
 */

const Line = ({ w = "100%", title = false }) => <span className={`skel-line${title ? " is-title" : ""}`} style={{ width: w }} />;

const Lines = ({ widths }) => <span className="skel-lines">{widths.map((w, i) => <Line key={i} w={w} />)}</span>;

// while a tier is unknown, the tier colour is a soft blue
const UNKNOWN_TIER = { "--tier": "color-mix(in srgb, var(--accent-light) 45%, var(--paper))" };

/** Home's banner: plain dark forest green where art goes, with the words box over it holding a kicker, title and two lines. */
export const ShowcaseSkeleton = () => (
  <section className="showcase skel-wait" aria-label="Loading the highlights">
    <div className="showcase-slide is-pattern">
      <div className="showcase-cap">
        <Line w="90px" />
        <Line w="80%" title />
        <Lines widths={["92%", "70%"]} />
      </div>
    </div>
  </section>
);

/** The review page: the art hero, the graded label, then a few paragraphs. */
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

/** An award panel: the cover, the game's date and title, and a couple of badge rows. */
export const AwardSkeleton = () => (
  <article className="award skel-wait" aria-hidden="true">
    <div className="award-head">
      <span className="award-cover skel-deck" />
      <Lines widths={["30%", "70%"]} />
    </div>
    <span className="skel-badges"><Lines widths={["80%", "64%"]} /></span>
  </article>
);

/** Year in Gaming's top: the Game of the Year as a face-down card beside its details, then the stats card. */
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
