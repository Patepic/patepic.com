import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/** Minutes to read a Markdown text at about 200 words a minute, never less than one. */
export const readMinutes = (markdown = "") => Math.max(1, Math.ceil(markdown.split(/\s+/).filter(Boolean).length / 200));
