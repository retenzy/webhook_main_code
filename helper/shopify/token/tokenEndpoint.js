/**
 * Shopify's token endpoint (POST /admin/oauth/access_token).
 * Uses the EMBEDDED APP's credentials: only the app that issued a token can exchange
 * or refresh it.
 */
import { TOKEN_REQUEST_TIMEOUT_MS, TRANSIENT_RETRIES } from "../constants.js";
import { TokenRejectedError, TransientTokenError } from "../errors.js";
import { parseBody, sleep } from "../utils.js";

const readCredentials = () => ({
  clientId: process.env.SHOPIFY_TOKEN_CLIENT_ID,
  clientSecret: process.env.SHOPIFY_TOKEN_CLIENT_SECRET,
});

/** False when this service cannot talk to the token endpoint at all. */
export const hasTokenCredentials = () => {
  const { clientId, clientSecret } = readCredentials();
  return Boolean(clientId && clientSecret);
};

const credentials = () => {
  if (!hasTokenCredentials()) {
    throw new Error(
      "SHOPIFY_TOKEN_CLIENT_ID / SHOPIFY_TOKEN_CLIENT_SECRET are not set. They must be the " +
        "embedded Retenzy app's SHOPIFY_API_KEY / SHOPIFY_API_SECRET (the app that issued the tokens).",
    );
  }
  return readCredentials();
};

const requestOnce = async (domain, params) => {
  const { clientId, clientSecret } = credentials();
  let resp;
  try {
    resp = await fetch(`https://${domain}/admin/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...params }),
      signal: AbortSignal.timeout(TOKEN_REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    // Network error or timeout: the request may or may not have reached Shopify.
    throw new TransientTokenError(`token request failed: ${err.message}`);
  }

  const body = parseBody(await resp.text());
  if (resp.ok && body?.access_token) return body;

  const summary = `${resp.status} ${body?.error ?? ""} ${body?.error_description ?? ""}`.trim();
  if (resp.status === 429 || resp.status >= 500 || resp.ok) {
    throw new TransientTokenError(`Shopify token endpoint: ${summary}`);
  }
  // 400/401: rejected. Callers never write this to the DB: with wrong credentials
  // Shopify answers the same way, and wiping tokens would break the other services.
  throw new TokenRejectedError(`Shopify token endpoint rejected the request for ${domain}: ${summary}`);
};

/** Retries 429/5xx/network errors with the SAME token (it is still the valid one). */
const withTransientRetry = async (fn) => {
  let lastErr;
  for (let attempt = 0; attempt < TRANSIENT_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!(err instanceof TransientTokenError)) throw err;
      lastErr = err;
      await sleep(500 * 2 ** attempt);
    }
  }
  throw lastErr;
};

/**
 * Refresh token -> new pair. Every refresh invalidates the refresh token it used.
 * @returns {Promise<object>} Shopify's token response (access_token, refresh_token, ...)
 */
export const requestRefresh = (domain, refreshToken) =>
  withTransientRetry(() =>
    requestOnce(domain, { grant_type: "refresh_token", refresh_token: refreshToken }),
  );

/**
 * Non-expiring (legacy) offline token -> expiring pair. Same request as Retenzy-new's
 * token_manager.js. Shopify invalidates the legacy token once this succeeds, but
 * repeating the exchange with the same legacy token returns the same pair for up to
 * 7 days, so a lost response or a failed DB write can be recovered by retrying.
 * @returns {Promise<object>} Shopify's token response (access_token, refresh_token, ...)
 */
export const requestMigration = (domain, legacyToken) =>
  withTransientRetry(() =>
    requestOnce(domain, {
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      subject_token: legacyToken,
      subject_token_type: "urn:shopify:params:oauth:token-type:offline-access-token",
      requested_token_type: "urn:shopify:params:oauth:token-type:offline-access-token",
      expiring: "1",
    }),
  );
