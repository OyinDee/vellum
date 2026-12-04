/**
 * Intentionally empty: this stops PostCSS from walking up to the unrelated
 * project in the parent folder, whose Tailwind v3 config would otherwise
 * shadow our Tailwind v4 pipeline (which runs inside @tailwindcss/vite).
 */
export default { plugins: {} };
