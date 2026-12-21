import db from "../../../models/index.js";
import { TOKEN_STATUS } from "../constants.js";
import { encryptSecret } from "../secrets.js";
import { msToUtcDatetime } from "../utils.js";

/**
 * Stores a refreshed token pair (encrypted) in the shared `stores` row.
 * Expiry times are measured from when the refresh request started.
 *
 * @returns {Promise<string>} the plaintext access token
 */
export const saveTokenPair = async (storeId, tokenResponse, requestStartedAt) => {
  const expiresIn = Number(tokenResponse.expires_in) || 3600;
  const refreshExpiresIn = Number(tokenResponse.refresh_token_expires_in) || 90 * 24 * 3600;
  const hasRefresh = Boolean(tokenResponse.refresh_token);

  await db.sequelize.query(
    `UPDATE stores
        SET newAccessToken = :access, newAccessTokenExp = :accessExp,
            refreshToken = :refresh, refreshTokenExp = :refreshExp, tokenStatus = :status
      WHERE id = :id`,
    {
      replacements: {
        id: storeId,
        access: encryptSecret(tokenResponse.access_token),
        accessExp: msToUtcDatetime(requestStartedAt + expiresIn * 1000),
        refresh: hasRefresh ? encryptSecret(tokenResponse.refresh_token) : null,
        refreshExp: hasRefresh ? msToUtcDatetime(requestStartedAt + refreshExpiresIn * 1000) : null,
        status: TOKEN_STATUS.EXPIRING,
      },
    },
  );
  return tokenResponse.access_token;
};
