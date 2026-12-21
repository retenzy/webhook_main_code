import { MIGRATION_BACKOFF_MS } from "../constants.js";
import { readSecret } from "../secrets.js";
import { saveTokenPair } from "./saveTokenPair.js";
import { hasTokenCredentials, requestMigration } from "./tokenEndpoint.js";

const backoffUntil = new Map(); // domain -> epoch ms
let warnedNoCredentials = false;

/** False while a recent migration of this store failed, or without credentials. */
export const canMigrate = (domain) => {
  if (!hasTokenCredentials()) {
    if (!warnedNoCredentials) {
      console.warn("[token] SHOPIFY_TOKEN_CLIENT_ID/SECRET not set: legacy stores are NOT migrated by this service");
      warnedNoCredentials = true;
    }
    return false;
  }
  return (backoffUntil.get(domain) ?? 0) <= Date.now();
};

/**
 * Migrates a legacy store to an expiring token pair. Call with the token lock held
 * and a freshly read row.
 *
 * Never makes a store worse: on ANY failure (rejected, Shopify down, DB error) it
 * returns the legacy token and leaves the row as it is. A rejection can mean wrong
 * credentials in this service, so it is not treated as "the store needs re-auth";
 * Retenzy-new decides that when the merchant opens the app.
 *
 * @returns {Promise<string>} the new access token, or the legacy token on failure
 */
export const migrateLegacyToken = async (row) => {
  const legacy = readSecret(row.token);
  if (!legacy) throw new Error(`store ${row.domain} has no Shopify token`);

  const startedAt = Date.now();
  try {
    const tokenResponse = await requestMigration(row.domain, legacy);
    const accessToken = await saveTokenPair(row.id, tokenResponse, startedAt);
    backoffUntil.delete(row.domain);
    console.log(`[token] ${row.domain} migrated to expiring offline tokens`);
    return accessToken;
  } catch (err) {
    backoffUntil.set(row.domain, Date.now() + MIGRATION_BACKOFF_MS);
    console.warn(`[token] migration failed for ${row.domain}, using the legacy token: ${err.message}`);
    return legacy;
  }
};
