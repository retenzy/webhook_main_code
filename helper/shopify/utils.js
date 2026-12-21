export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Parses a response body as JSON, falling back to the raw text (or null when empty). */
export const parseBody = (text) => {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

/** "YYYY-MM-DD HH:MM:SS" (UTC, as read with DATE_FORMAT) -> epoch ms. */
export const utcDatetimeToMs = (value) =>
  value ? Date.parse(`${String(value).replace(" ", "T")}Z`) : NaN;

/** epoch ms -> "YYYY-MM-DD HH:MM:SS" (UTC), for writing a DATETIME column. */
export const msToUtcDatetime = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
