export const AWARDS_START_YEAR = 2026;

export const CURRENT_YEAR = new Date().getFullYear();

const CURRENT_MONTH = new Date().getMonth();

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

/** The second Saturday of December in a given year. */
const secondSaturdayOfDecember = (year) => {
  const firstDay = new Date(year, 11, 1).getDay();
  return new Date(year, 11, 1 + ((6 - firstDay + 7) % 7) + 7);
};

/** The year's awards come out on the second Saturday of December, the same day its Year in Gaming page opens. */
export const awardsReleaseDate = (year) => secondSaturdayOfDecember(year);

/** Last year's page, until the second Saturday of December, when this year's opens. Never before the first year. */
export function defaultYearInGamingYear(today = new Date()) {
  const year = today.getFullYear();
  const showThisYear = today >= secondSaturdayOfDecember(year);
  return Math.max(AWARDS_START_YEAR, showThisYear ? year : year - 1);
}

const reviewTime = (review) => {
  const d = new Date(review?.date || 0);
  return isNaN(d.getTime()) ? 0 : d.getTime();
};

/** Oldest first by review date; reviews from the same day keep the order they were created in. */
export const byReviewDate = (a, b) => reviewTime(a) - reviewTime(b) || new Date(a.created_at || 0) - new Date(b.created_at || 0);
