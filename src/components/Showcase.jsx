import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PaperButton } from "./paper";

// how long each slide stays before the next one slides in
const SLIDE_TIME = 7000;
// how far a finger has to drag before it counts as a swipe
const SWIPE = 50;

/**
 * The rotating banner at the top of Home. Each slide is big art (or plain dark forest green) with a dialogue box over it
 * holding a kicker, a title, a line of text and a button. The slides sit edge to edge in one strip across the page, the
 * ones either side showing past the middle one under a shade, and the strip loops round. Slides move on their own, and stop while hovered
 * or focused. A click on a side slide, a swipe, or the arrow keys move along too.
 */
export function Showcase({ slides }) {
  // index only ever counts up or down, so the strip always slides the way it's going, even as it loops
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const wrap = (i, n) => ((i % n) + n) % n;
  const at = count ? wrap(index, count) : 0;
  const go = (step) => setIndex((i) => i + step);
  // with only a few slides there aren't enough to fill both sides and still loop out of view, so the strip runs on a
  // doubled copy; the copies are hidden from screen readers
  const strip = count > 1 ? [...slides, ...slides] : slides;
  const stripAt = wrap(index, strip.length);
  // a dot goes the short way round to its slide
  const goTo = (i) => {
    let step = wrap(i - at, count);
    if (step > count / 2) step -= count;
    go(step);
  };
  const swipeFrom = useRef(null);

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setTimeout(() => setIndex((i) => i + 1), SLIDE_TIME);
    return () => clearTimeout(timer);
  }, [index, paused, count]);

  if (!count) return null;
  return (
    <section
      className="showcase flipin d2"
      aria-roledescription="carousel"
      aria-label="Highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      onPointerDown={(e) => { swipeFrom.current = e.pointerType === "mouse" ? null : e.clientX; }}
      onPointerUp={(e) => {
        if (swipeFrom.current === null) return;
        const moved = e.clientX - swipeFrom.current;
        swipeFrom.current = null;
        if (Math.abs(moved) > SWIPE) go(moved < 0 ? 1 : -1);
      }}
    >
      <div className="showcase-track">
        {strip.map((slide, j) => {
          // how many places from the current slide, wrapping round so the last sits just before the first
          let offset = wrap(j - stripAt, strip.length);
          if (offset > strip.length / 2) offset -= strip.length;
          const place = offset === 0 ? "" : Math.abs(offset) === 1 ? " is-side" : " is-away";
          const copy = j >= count;
          return (
          <div key={`${slide.key}-${j}`} className={`showcase-slide${slide.art ? "" : " is-pattern"}${place}`} style={{ "--offset": offset }} aria-roledescription={copy ? undefined : "slide"} aria-label={copy ? undefined : `${j + 1} of ${count}`} aria-hidden={copy || undefined} inert={offset !== 0}>
            {slide.art && <img src={slide.art} alt="" loading={j ? "lazy" : "eager"} />}
            {slide.score && <b className="showcase-score logo-type">{slide.score}</b>}
            <div className="showcase-cap">
              <p className="showcase-kicker">{slide.kicker}</p>
              <h2 className={`showcase-title${slide.quote ? " is-quote" : ""}`}>{slide.quote ? `“${slide.title}”` : slide.title}</h2>
              {slide.text && <p className="showcase-text">{slide.text}</p>}
              <PaperButton to={slide.to} href={slide.href} className="is-small">{slide.cta}</PaperButton>
            </div>
          </div>
          );
        })}
      </div>
      {count > 1 && (
        <>
          <button type="button" className="showcase-peek is-prev" onClick={() => go(-1)} tabIndex={-1} aria-hidden="true" />
          <button type="button" className="showcase-peek is-next" onClick={() => go(1)} tabIndex={-1} aria-hidden="true" />
          <button type="button" className="showcase-arrow is-prev" onClick={() => go(-1)} aria-label="Previous slide"><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className="showcase-arrow is-next" onClick={() => go(1)} aria-label="Next slide"><ChevronRight aria-hidden="true" /></button>
          <div className="showcase-dots">
            {slides.map((slide, i) => (
              <button key={slide.key} type="button" onClick={() => goTo(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === at} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
