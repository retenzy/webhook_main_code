/**
 * Admin API access token for a store, compatible with Shopify expiring offline tokens.
 *
 * Every Retenzy service that calls Shopify (Retenzy-new, the extension, cron and this
 * webhook) migrates a legacy store to expiring tokens the first time it needs a token,
 * so a store is migrated whichever service touches it first.
 *
 * What this service does by status:
 *   legacy           migrates (./migrateLegacyToken.js). If that fails it keeps using
 *                    store.token and tries again after a back-off.
 *   expiring         returns newAccessToken, refreshing it when it expires.
 *   reauth_required  throws ShopifyReauthRequiredError.
 *
 * Retenzy-new still owns re-auth: this service never marks a store reauth_required
 * and never clears tokens (a rejection may just mean wrong credentials here).
 */
import { TOKEN_STATUS } from "../constants.js";
import { ShopifyReauthRequiredError } from "../errors.js";
import { readSecret } from "../secrets.js";
import { canMigrate } from "./migrateLegacyToken.js";
import { renewUnderLock } from "./renewUnderLock.js";
import { accessTokenIsFresh, loadTokenRow, statusOf, tokenColumnsMissing } from "./tokenRow.js";

// One renewal per store at a time inside this process; parallel callers share it.
const inflight = new Map(); // domain -> Promise<string>

/**
 * @param {object|string} storeOrDomain  a store row (uses its id) or a shop domain
 * @param {{ force?: boolean }} [options] force: renew even if the stored token looks
 *   valid. Use after the Admin API answered 401 with the token this returned.
 * @returns {Promise<string>} plaintext access token
 * @throws {ShopifyReauthRequiredError} the merchant must open the Retenzy app
 */
export const getShopifyAccessToken = async (storeOrDomain, { force = false } = {}) => {
  if (!storeOrDomain) throw new Error("getShopifyAccessToken: store or domain is required");

  // Always re-read: callers often hold a store row with stale token fields.
  const row = await loadTokenRow(storeOrDomain);
  if (!row) throw new Error(`getShopifyAccessToken: store ${storeOrDomain?.domain ?? storeOrDomain} not found`);

  const status = statusOf(row);
  if (status === TOKEN_STATUS.REAUTH_REQUIRED) throw new ShopifyReauthRequiredError(row.domain);

  if (status === TOKEN_STATUS.LEGACY) {
    const legacy = readSecret(row.token);
    if (!legacy) throw new Error(`store ${row.domain} has no Shopify token`);
    // No token columns (DB migration not run), no credentials, or a recent failure.
    if (tokenColumnsMissing() || !canMigrate(row.domain)) return legacy;
  } else if (!force && accessTokenIsFresh(row)) {
    return readSecret(row.newAccessToken);
  }

  const existing = inflight.get(row.domain);
  if (existing) return existing;

  const rejectedToken = force ? readSecret(row.newAccessToken) : null;
  const pending = renewUnderLock(row, { force, rejectedToken }).finally(() => inflight.delete(row.domain));
  inflight.set(row.domain, pending);
  return pending;
};
