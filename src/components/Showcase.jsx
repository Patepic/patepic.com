import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PaperButton } from "./paper";

// how long each slide stays before the next one slides in
const SLIDE_TIME = 7000;

/**
 * The rotating banner at the top of Home. Each slide is big art (or the card-back print) with a dialogue box holding
 * a kicker, a title, a line of text and a button. Slides move on their own, and stop while hovered or focused.
 */
export function Showcase({ slides }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const at = count ? index % count : 0;
  const go = (step) => setIndex((i) => (i + step + count) % count);

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_TIME);
    return () => clearTimeout(timer);
  }, [at, paused, count]);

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
    >
      <div className="showcase-track" style={{ "--at": at }}>
        {slides.map((slide, i) => (
          <div key={slide.key} className={`showcase-slide${slide.art ? "" : " is-pattern"}`} aria-roledescription="slide" aria-label={`${i + 1} of ${count}`} inert={i !== at}>
            {slide.art && <img src={slide.art} alt="" loading={i ? "lazy" : "eager"} />}
            {slide.score && <b className="showcase-score logo-type">{slide.score}</b>}
            <div className="showcase-cap">
              <p className="showcase-kicker">{slide.kicker}</p>
              <h2 className={`showcase-title${slide.quote ? " is-quote" : ""}`}>{slide.quote ? `“${slide.title}”` : slide.title}</h2>
              {slide.text && <p className="showcase-text">{slide.text}</p>}
              <PaperButton to={slide.to} href={slide.href} className="is-small">{slide.cta}</PaperButton>
            </div>
          </div>
        ))}
      </div>
      {count > 1 && (
        <>
          <button type="button" className="showcase-arrow is-prev" onClick={() => go(-1)} aria-label="Previous slide"><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className="showcase-arrow is-next" onClick={() => go(1)} aria-label="Next slide"><ChevronRight aria-hidden="true" /></button>
          <div className="showcase-dots">
            {slides.map((slide, i) => (
              <button key={slide.key} type="button" onClick={() => setIndex(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === at} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
