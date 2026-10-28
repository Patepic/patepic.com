import { useMemo, useState } from "react";
import { Gamepad2, Star, CalendarDays, Sparkles } from "lucide-react";
import { creator } from "../data/creator";
import modelImg from "../assets/model.png";
import { RarityMark } from "./RarityMark";
import { PrideFlags } from "./PrideFlags";
import { Blossom } from "./ui/decor";
import { getYearFromDate } from "../lib/year";

const reviewYear = (review) => {
  const fromDate = getYearFromDate(review.date);
  if (fromDate) return fromDate;
  const d = review.created_at ? new Date(review.created_at) : null;
  return d && !Number.isNaN(d.getTime()) ? d.getFullYear() : null;
};

function useCardStats(reviews, loading) {
  return useMemo(() => {
    if (loading) return null;
    const scores = reviews.map((r) => parseFloat(r.rating)).filter((n) => !Number.isNaN(n));
    const year = new Date().getFullYear();
    const latest = [...reviews].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
    return {
      total: reviews.length,
      average: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "N/A",
      thisYear: reviews.filter((r) => reviewYear(r) === year).length,
      year,
      latest,
    };
  }, [reviews, loading]);
}

function StatRow({ Icon, name, text, value, clip = false }) {
  return (
    <div className="creator-move">
      <span className="creator-cost" aria-hidden="true"><Icon /></span>
      <div className="min-w-0">
        <div className="creator-move-name">{name}</div>
        <p className={`creator-move-text${clip ? " truncate" : ""}`}>{text}</p>
      </div>
      <span className="creator-dmg">{value}</span>
    </div>
  );
}

export function CreatorCard({ reviews = [], loading = false, className = "" }) {
  const [flipped, setFlipped] = useState(false);
  const toggle = () => setFlipped((f) => !f);
  const year = new Date().getFullYear();
  const stats = useCardStats(reviews, loading);
  const wait = "…";

  const frontStats = (
    <>
      <StatRow Icon={Gamepad2} name="Games Reviewed" text="I finish every game before I review it." value={stats ? stats.total : wait} />
      <StatRow Icon={Star} name="Average Score" text="Across every review, scored 1 to 10." value={stats ? stats.average : wait} />
    </>
  );

  const backStats = (
    <>
      <StatRow Icon={CalendarDays} name={`Reviews in ${year}`} text="Games I finished and reviewed this year." value={stats ? stats.thisYear : wait} />
      <StatRow Icon={Sparkles} name="Latest Review" clip text={stats?.latest?.title || "Nothing yet."} value={stats?.latest?.rating || wait} />
    </>
  );

  const side = (back) => (
    <div className={`cc-card creator-side${back ? " creator-back cc-full" : ""}`} aria-hidden={back ? !flipped : flipped}>
      {back && (
        <span className="cc-bg" aria-hidden="true">
          <img src={modelImg} alt="" />
        </span>
      )}
      <span className="phc-tab-wrap" aria-hidden="true"><span className="phc-tab"><Star className="cc-tab-star" fill="currentColor" /></span></span>
      <Blossom detailed className="phc-blossom phc-b1 text-mango-yellow" />
      <Blossom detailed className="phc-blossom phc-b2 text-pink-dusty" />

      <p className="cc-title">{creator.name}</p>

      <div className="cc-window">
        {!back && <img src={modelImg} alt="" />}
      </div>

      <div className="cc-body">
        <p className="cc-strip">Game reviewer and streamer</p>
        <div className="creator-moves">{back ? backStats : frontStats}</div>
        <div className="cc-traits">
          <span><b>Gacha</b>Dislikes</span>
          <span><b>Hype</b>Ignores</span>
          <span><b>Never</b>Gives up</span>
        </div>
        <div className="cc-setline">
          <span>©{year}</span>
          <PrideFlags />
          <RarityMark symbol="★" count={2} />
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`pc-wrap creator-card rarity-gold ${className}`}
    >
      <div
        className={`creator-flipper${flipped ? " is-flipped" : ""}`}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={flipped ? `Flip ${creator.name}'s card back` : `Flip ${creator.name}'s card to the full-art side`}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
      >
        {side(false)}
        {side(true)}
      </div>
    </div>
  );
}
