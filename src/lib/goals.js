import { awardsReleaseDate } from "./year";

/**
 * The three kinds of goal: a checklist of named steps, a count toward a target (each one optionally named once it's
 * done), and a single yes or no.
 */
export const GOAL_KINDS = [["list", "Checklist"], ["count", "Count"], ["once", "Yes/No"]];

/** How far along a goal is: how many are done out of how many. */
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
