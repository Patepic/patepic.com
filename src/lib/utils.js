import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/** Smooth scrolling, or an instant jump for visitors who turn motion off. */
export const scrollMotion = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

export const wordCount = (markdown = "") => markdown.split(/\s+/).filter(Boolean).length;

/** Minutes to read a Markdown text at about 200 words a minute, never less than one. */
export const readMinutes = (markdown = "") => Math.max(1, Math.ceil(wordCount(markdown) / 200));
