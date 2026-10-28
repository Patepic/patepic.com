import { useState } from "react";
import { Blossom } from "../components/ui/decor";
import { SectionHeading, TextBox, PaperButton } from "../components/v3/paper";
import { creator } from "../data/creator";
import { usePageTitle } from "../hooks/usePageTitle";

export default function NotFound() {
  usePageTitle("Page not found");
  // hover flips it on desktop; a tap flips it on touch screens
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="v3-pageroot v3-notfound">
      <button
        type="button"
        className={`v3-flipcard flipin d2${flipped ? " is-flipped" : ""}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label="A face-down card. Flip it over."
      >
        <span className="v3-flipcard-face is-back" aria-hidden="true">
          <Blossom className="text-mango-yellow" stroke="var(--ink)" strokeWidth={10} />
        </span>
        <span className="v3-flipcard-face is-front" aria-hidden="true">
          <span className="v3-flipcard-tab">?</span>
          <span className="v3-flipcard-big logo-type">404</span>
          <span className="v3-flipcard-name">Missing card</span>
        </span>
      </button>

      <SectionHeading as="h1" className="v3-notfound-title flipin d3">Page not found</SectionHeading>
      <TextBox name={creator.name} className="v3-notfound-box flipin d4">
        Hmm, this card isn't in the deck. The page doesn't exist or it moved.
      </TextBox>
      <div className="v3-btnrow flipin d5">
        <PaperButton to="/">Back to home</PaperButton>
        <PaperButton to="/reviews" alt>Browse reviews</PaperButton>
      </div>
    </div>
  );
}
