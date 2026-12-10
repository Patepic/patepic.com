export const AWARDS_START_YEAR = 2026;

// in UTC, the same way the worker and the API count years, so around New Year the site never asks for a year they refuse
export const CURRENT_YEAR = new Date().getUTCFullYear();

const CURRENT_MONTH = new Date().getUTCMonth();

export function getYearFromDate(dateStr) {
  const m = String(dateStr || "").match(/(\d{4})/);
  return m ? parseInt(m[1], 10) : null;
}

export function buildYearRange(start = AWARDS_START_YEAR, end = CURRENT_YEAR) {
  const years = [];
  for (let y = end; y >= Math.min(start, end); y--) years.push(y);
  return years;
}

export function defaultAwardsYear() {
  const years = buildYearRange();
  const preferred = CURRENT_MONTH === 11 ? CURRENT_YEAR : CURRENT_YEAR - 1;
  return years.includes(preferred) ? preferred : years[0];
}

// the awards go out at 10am Eastern; December is always on standard time (EST, UTC-5), so that's 15:00 UTC
const RELEASE_HOUR_UTC = 15;

/**
 * The year's awards come out at 10am EST on the second Saturday of December, the same moment for everyone wherever
 * they are, and the same moment its Year in Gaming page opens.
 */
export const awardsReleaseDate = (year) => {
  const firstDay = new Date(Date.UTC(year, 11, 1)).getUTCDay();
  return new Date(Date.UTC(year, 11, 1 + ((6 - firstDay + 7) % 7) + 7, RELEASE_HOUR_UTC));
};

/** Whether a review's year has had its awards handed out; until then its awards stay hidden, whatever the data says. */
export const awardsOut = (date, now = new Date()) => {
  const year = getYearFromDate(date);
  return !year || now >= awardsReleaseDate(year);
};

/** Last year's page, until this year's awards come out, when this year's opens. Never before the first year. */
export function defaultYearInGamingYear(today = new Date()) {
  const year = today.getUTCFullYear();
  const showThisYear = today >= awardsReleaseDate(year);
  return Math.max(AWARDS_START_YEAR, showThisYear ? year : year - 1);
}

const reviewTime = (review) => {
  const d = new Date(review?.date || 0);
  return isNaN(d.getTime()) ? 0 : d.getTime();
};

/** Oldest first by review date; reviews from the same day keep the order they were created in. */
export const byReviewDate = (a, b) => reviewTime(a) - reviewTime(b) || new Date(a.created_at || 0) - new Date(b.created_at || 0);

/** Each review with its collector number, like a card in a numbered set: 1 for the first one I reviewed, counting up. */
export function withCollectorNumbers(reviews) {
  const order = new Map([...reviews].sort(byReviewDate).map((r, i) => [r.slug, i + 1]));
  return reviews.map((r) => ({ ...r, number: order.get(r.slug) }));
}
