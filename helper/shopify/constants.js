/** Shopify Admin API version used by every call in this service. */
export const SHOPIFY_API_VERSION = "2026-01";

/** stores.tokenStatus values (owned by Retenzy-new). */
export const TOKEN_STATUS = Object.freeze({
  LEGACY: "legacy", // store.token holds a non-expiring token
  EXPIRING: "expiring", // newAccessToken (1h) + refreshToken (90d) are in use
  REAUTH_REQUIRED: "reauth_required", // merchant must open the app
});

export const ACCESS_TOKEN_SKEW_MS = 5 * 60 * 1000; // treat as expired 5 min early (same as Retenzy-new)
export const TOKEN_REQUEST_TIMEOUT_MS = 15_000;
export const TRANSIENT_RETRIES = 3;

// After a failed migration, keep using the legacy token for this long before trying
// again, so a store that cannot migrate does not cost a token request on every call.
export const MIGRATION_BACKOFF_MS = 10 * 60 * 1000;

export const LOCK_TTL_MS = 45_000;
export const LOCK_WAIT_MS = 30_000;
export const LOCK_POLL_MS = 250;

/** MUST match Retenzy-new so every service serialises refreshes of the same store. */
export const tokenLockKey = (domain) => `shopify:token-lock:${domain}`;
