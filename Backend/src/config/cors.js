/**
 * Origins allowed by CORS + Socket.IO, read from CLIENT_URL (comma-separated).
 *
 * Trailing slashes are stripped: browsers send `Origin: https://app.vercel.app`,
 * never with a "/" — so "https://app.vercel.app/" in CLIENT_URL would silently
 * match nothing and every request from the frontend would fail CORS.
 *
 * Read at call time (not module load) so env.js / tests can set CLIENT_URL first.
 * @returns {string[]}
 */
export const getAllowedOrigins = () =>
  (process.env.CLIENT_URL ?? "")
    .split(",")
    .map((u) => u.trim().replace(/\/+$/, ""))
    .filter(Boolean);

/** First origin — used to build links sent by email (password reset) */
export const getPrimaryClientUrl = () => getAllowedOrigins()[0] || "http://localhost:5173";

/** Entries that can never match a browser Origin (missing scheme, has a path…) */
export const findInvalidOrigins = (origins = getAllowedOrigins()) =>
  origins.filter((o) => {
    try {
      const url = new URL(o);
      return url.origin !== o;
    } catch {
      return true;
    }
  });
