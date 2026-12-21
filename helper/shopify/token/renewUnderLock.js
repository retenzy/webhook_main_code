import { TOKEN_STATUS } from "../constants.js";
import { ShopifyReauthRequiredError } from "../errors.js";
import { readSecret } from "../secrets.js";
import { migrateLegacyToken } from "./migrateLegacyToken.js";
import { acquireTokenLock } from "./redisLock.js";
import { saveTokenPair } from "./saveTokenPair.js";
import { requestRefresh } from "./tokenEndpoint.js";
import { accessTokenIsFresh, loadTokenRow, statusOf } from "./tokenRow.js";

/** Lock held elsewhere for too long: use what the DB has now if it is usable. */
const afterLockTimeout = async (row, force) => {
  const latest = await loadTokenRow({ id: row.id });
  if (latest && statusOf(latest) === TOKEN_STATUS.LEGACY && readSecret(latest.token)) {
    return readSecret(latest.token);
  }
  if (latest && !force && accessTokenIsFresh(latest)) return readSecret(latest.newAccessToken);
  throw new Error(`timed out waiting for token lock on ${row.domain}`);
};

/**
 * Migrates (legacy) or refreshes (expiring) a store's token while holding the
 * Redis lock shared with Retenzy-new, the extension and the cron service.
 * Re-reads the row first: another service may have done the work while we waited.
 *
 * @param {object} row            token row of the store
 * @param {boolean} force         renew even if the stored token looks valid
 * @param {string|null} rejectedToken  the token Shopify just rejected (with force)
 */
export const renewUnderLock = async (row, { force, rejectedToken }) => {
  const release = await acquireTokenLock(row.domain);
  if (!release) return afterLockTimeout(row, force);
  try {
    const latest = await loadTokenRow({ id: row.id });
    if (!latest) throw new Error(`store ${row.domain} disappeared during token renewal`);

    const status = statusOf(latest);
    if (status === TOKEN_STATUS.REAUTH_REQUIRED) throw new ShopifyReauthRequiredError(latest.domain);
    if (status === TOKEN_STATUS.LEGACY) return await migrateLegacyToken(latest);

    if (accessTokenIsFresh(latest)) {
      const current = readSecret(latest.newAccessToken);
      if (!force || current !== rejectedToken) return current;
    }

    const refreshToken = readSecret(latest.refreshToken);
    if (!refreshToken) throw new ShopifyReauthRequiredError(latest.domain);

    const startedAt = Date.now();
    const tokenResponse = await requestRefresh(latest.domain, refreshToken);
    return await saveTokenPair(latest.id, tokenResponse, startedAt);
  } finally {
    await release();
  }
};
