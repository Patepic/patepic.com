import { useEffect, useState } from "react";
import { awardsReleaseDate } from "../lib/year";
import { PaperButton } from "./paper";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The same moment a number of calendar months later, kept to the month's last day (Jan 31 plus a month is Feb 28). */
const addMonths = (time, months) => {
  const d = new Date(time);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d.getTime();
};

/** Whole calendar months from `now` until `release`. */
const monthsBetween = (now, release) => {
  let months = 0;
  while (addMonths(now, months + 1) <= release) months += 1;
  return months;
};

/**
 * Time left until this year's awards, ticking every second. It runs from January 1 until they come out, or only for
 * the last `lastDays` days when given; outside that it's null.
 */
function useAwardsCountdown(lastDays) {
  const [now, setNow] = useState(() => Date.now());
  const release = awardsReleaseDate(new Date(now).getFullYear());
  const left = release.getTime() - now;
  const active = left > 0 && (lastDays == null || left <= lastDays * DAY);
  useEffect(() => {
    if (!active) return undefined;
    const tick = setInterval(() => setNow(Date.now()), SECOND);
    return () => clearInterval(tick);
  }, [active]);
  return active ? { release, now, left } : null;
}

export function AwardsCountdown({ lastDays, link = false, className = "" }) {
  const countdown = useAwardsCountdown(lastDays);
  if (!countdown) return null;
  const { release, now, left } = countdown;
  const months = monthsBetween(now, release.getTime());
  const rest = months ? release.getTime() - addMonths(now, months) : left;
  const parts = [
    ...(months ? [[months === 1 ? "Month" : "Months", months]] : []),
    ["Days", Math.floor(rest / DAY)],
    ["Hours", Math.floor((rest % DAY) / HOUR)],
    ["Min", Math.floor((rest % HOUR) / MINUTE)],
    ["Sec", Math.floor((rest % MINUTE) / SECOND)],
  ];
  // shown in the visitor's own time, so 10am EST reads as whatever that is where they are
  const day = release.toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  return (
    <section className={`countdown ${className}`} aria-label={`The ${release.getFullYear()} awards come out ${day}`}>
      {/* a ticket: the countdown on the main part, a stub past the perforation */}
      <div className="ticket-main">
        <div className="countdown-head">
          <h2 className="countdown-title logo-type">The {release.getFullYear()} Awards</h2>
          <p className="countdown-date">Out {day}</p>
        </div>
        <div className="countdown-tiles" role="timer" aria-hidden="true">
          {parts.map(([label, n]) => (
            <span key={label} className="count-tile">
              {/* keyed by the number, so each new number flips in like a departure board */}
              <b key={n}>{String(n).padStart(2, "0")}</b>
              <small>{label}</small>
            </span>
          ))}
        </div>
      </div>
      <div className="ticket-stub">
        <small>Admit one</small>
        <b className="logo-type">{release.getFullYear()}</b>
        {link && <PaperButton to="/awards" alt className="is-small">See the awards</PaperButton>}
      </div>
    </section>
  );
}
