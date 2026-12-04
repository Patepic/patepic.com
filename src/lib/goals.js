// with the extension, so the tests can import this file straight into Node
import { awardsReleaseDate } from "./year.js";

/**
 * The three kinds of goal: a checklist of named steps, a count toward a target (each one optionally named once it's
 * done), and a single yes or no.
 */
export const GOAL_KINDS = [["list", "Checklist"], ["count", "Count"], ["once", "Yes/No"]];

/** How far along a goal is: how many are done out of how many. A count past its target doesn't overfill the bar. */
export function goalProgress(goal) {
  if (goal?.kind === "count") {
    const total = Math.max(1, Number(goal.target) || 1);
    const done = Math.min(total, Math.max(0, Number(goal.count) || 0));
    return { done, total, pct: done / total };
  }
  if (goal?.kind === "once") return { done: goal.done ? 1 : 0, total: 1, pct: goal.done ? 1 : 0 };
  const steps = (goal?.steps || []).filter((s) => String(s.text || "").trim());
  const done = steps.filter((s) => s.done).length;
  return { done, total: steps.length, pct: steps.length ? done / steps.length : 0 };
}

/**
 * A goal's optional stretch, the extra to go for once the main goal is hit: for a count it's a higher target (play a
 * 3rd game after the 2), otherwise a single extra I tick off. Null when the goal has none. It never changes the
 * goal's status, it just shows as a bonus.
 */
export function goalStretch(goal) {
  const text = String(goal?.stretch || "").trim();
  if (goal?.kind === "count") {
    const target = Number(goal.stretchTarget) || 0;
    const main = Math.max(1, Number(goal.target) || 1);
    if (target <= main) return null;
    const count = Math.max(0, Number(goal.count) || 0);
    return { text: text || `Reach ${target}`, met: count >= target, progress: `${Math.min(count, target)} / ${target}` };
  }
  if (!text) return null;
  return { text, met: !!goal.stretchDone, progress: null };
}

/**
 * Where a goal stands. Goals written on a year's page are for the year after, and lock when that year's awards come
 * out: fully done is Completed straight away; until the lock it's In progress; after it, half or more is Partially
 * completed and less is Incomplete.
 */
export function goalStatus(goal, targetYear, now = new Date()) {
  const { done, total, pct } = goalProgress(goal);
  if (total > 0 && done === total) return { key: "met", label: "Completed" };
  if (now < awardsReleaseDate(targetYear)) return { key: "progress", label: "In progress" };
  return pct >= 0.5 ? { key: "partly", label: "Partially completed" } : { key: "missed", label: "Incomplete" };
}

/**
 * Which goals Home shows, from the `year` page's data. A year's page holds its own goals (written the year before, as
 * previousGoals) and the next year's; a year's goals lock on its awards day, which is when the next year's take over,
 * once they're written.
 */
export function pickGoals(data, year, now = new Date()) {
  const filled = (list) => (list || []).filter((g) => String(g.text || "").trim());
  const next = filled(data?.goals);
  if (now >= awardsReleaseDate(year) && next.length) return { year: year + 1, list: next };
  return { year, list: filled(data?.previousGoals) };
}
