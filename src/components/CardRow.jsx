import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ReviewCard, LoadingCard } from "./ReviewCard";
import { SectionHeading, PaperButton } from "./paper";

/** A shelf of cards that scrolls sideways: four across on a wide screen, swiped on a phone, with arrows, and a View all button under it. */
export function CardRow({ title, sub, reviews, loading = false, to }) {
  const row = useRef(null);
  const scroll = (dir) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.9, behavior: "smooth" });

  return (
    <section className="section shelf">
      <div className="shelf-head">
        <div>
          <SectionHeading sub={sub}>{title}</SectionHeading>
        </div>
        <span className="shelf-nav">
          <button type="button" className="shelf-arrow" onClick={() => scroll(-1)} aria-label={`Scroll ${title} back`}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className="shelf-arrow" onClick={() => scroll(1)} aria-label={`Scroll ${title} on`}><ChevronRight aria-hidden="true" /></button>
        </span>
      </div>
      <div ref={row} className={`shelf-row${loading ? "" : " load-in"}`}>
        {loading
          ? Array.from({ length: 4 }, (_, i) => <LoadingCard key={i} />)
          : reviews.map((r) => <ReviewCard key={r.slug} review={r} />)}
      </div>
      {to && (
        <div className="btnrow shelf-more">
          <PaperButton to={to} alt>View all</PaperButton>
        </div>
      )}
    </section>
  );
}
