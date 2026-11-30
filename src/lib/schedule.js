// stream days are saved as a weekday (0 is Monday) and an Eastern start time, and shown in the visitor's own time
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const ZONE = "America/New_York";

// how far Eastern time is behind UTC at a moment, in minutes; it follows daylight saving
const easternOffset = (at) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(at).map((p) => [p.type, p.value]),
  );
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  return (Math.floor(at.getTime() / 60000) * 60000 - wall) / 60000;
};

/** The moment of an Eastern wall time on a given Eastern date. */
const easternMoment = (year, month, day, hours, minutes) => {
  const guess = new Date(Date.UTC(year, month, day, hours, minutes));
  return new Date(guess.getTime() + easternOffset(guess) * 60000);
};

/**
 * The next week of streams from the schedule, soonest first, each as the moment it starts. A stream already under way
 * for less than a few hours still counts as today's.
 */
export function upcomingStreams(schedule, now = new Date()) {
  const todayEastern = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", weekday: "short" })
      .formatToParts(now).map((p) => [p.type, p.value]),
  );
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(todayEastern.weekday);
  const streams = (schedule || []).map(({ day, time }) => {
    const [h, m] = time.split(":").map(Number);
    const ahead = (day - weekday + 7) % 7;
    let start = easternMoment(Number(todayEastern.year), Number(todayEastern.month) - 1, Number(todayEastern.day) + ahead, h, m);
    if (start.getTime() < now.getTime() - 3 * 3600000) {
      start = easternMoment(Number(todayEastern.year), Number(todayEastern.month) - 1, Number(todayEastern.day) + ahead + 7, h, m);
    }
    return start;
  });
  return streams.sort((a, b) => a - b);
}

const sameDay = (a, b) => a.toDateString() === b.toDateString();

/** "Today", "Tomorrow" or the weekday, in the visitor's own time. */
export const streamDay = (start, now = new Date()) => {
  if (sameDay(start, now)) return "Today";
  if (sameDay(start, new Date(now.getTime() + 86400000))) return "Tomorrow";
  return start.toLocaleDateString(undefined, { weekday: "long" });
};

export const streamTime = (start) => start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
