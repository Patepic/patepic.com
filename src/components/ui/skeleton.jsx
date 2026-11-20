import { LoadingCard } from "../ReviewCard";

/*
 * Loading stand-ins built from the real layouts' own classes, so the page keeps its shape while it loads: soft lines
 * where text will be, the face-down card print where art will be, and face-down cards where cards will be. They wait
 * a moment before showing (skel-wait), so a quick load goes straight to the content without a flash.
 */

const Line = ({ w = "100%", title = false }) => <span className={`skel-line${title ? " is-title" : ""}`} style={{ width: w }} />;

const Lines = ({ widths }) => <span className="skel-lines">{widths.map((w, i) => <Line key={i} w={w} />)}</span>;

// while a tier is unknown, the tier colour is a soft blue
const UNKNOWN_TIER = { "--tier": "color-mix(in srgb, var(--accent-light) 45%, var(--paper))" };

/** Home's banner: the words panel with a kicker, title, two lines and a button, and the card print where art goes. */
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

/** Home's featured review: a face-down card beside its tags, title, verdict box and button. */
export const FeaturedSkeleton = () => (
  <div className="featured skel-wait" aria-label="Loading the featured review">
    <LoadingCard />
    <div>
      <span className="skel-row"><Line w="72px" /><Line w="96px" /><Line w="44px" /></span>
      <Line w="58%" title />
      <div className="skel-panel"><Lines widths={["94%", "90%", "82%", "48%"]} /></div>
    </div>
  </div>
);

/** The review page: the graded slab, the art, then a few paragraphs. */
export const ReviewSkeleton = () => (
  <div className="review skel-wait" aria-label="Loading the review">
    <div className="review-column" style={UNKNOWN_TIER}>
      <div className="slab-label">
        <div className="slab-main">
          <Line w="90px" />
          <Line w="70%" title />
          <span className="skel-row skel-split"><Lines widths={["70%", "50%"]} /><Lines widths={["70%", "60%"]} /><Lines widths={["60%", "40%"]} /></span>
          <span className="skel-split-top"><Lines widths={["30%", "96%", "80%"]} /></span>
        </div>
        <div className="slab-grade"><span className="skel-grade" /></div>
      </div>
      <div className="slab-art"><div className="slab-img skel-deck" /></div>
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
