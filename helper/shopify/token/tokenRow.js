/**
 * Reads a store's token columns from the shared `stores` table.
 *
 * Raw SQL on purpose: the expiry DATETIMEs are read as UTC strings (DATE_FORMAT),
 * so the result never depends on the Sequelize connection timezone.
 */
import { QueryTypes } from "sequelize";
import db from "../../../models/index.js";
import { ACCESS_TOKEN_SKEW_MS, TOKEN_STATUS } from "../constants.js";
import { utcDatetimeToMs } from "../utils.js";

// Set when the token columns do not exist yet (DB migration not run). Re-checked every
// minute so running the migration is picked up without a restart.
const COLUMN_RECHECK_MS = 60_000;
let tokenColumnsMissingUntil = 0;

export const tokenColumnsMissing = () => Date.now() < tokenColumnsMissingUntil;

const lookup = (storeOrDomain) => {
  const isObj = typeof storeOrDomain === "object" && storeOrDomain !== null;
  if (isObj && storeOrDomain.id) return { where: "id = :key", key: storeOrDomain.id };
  const key = isObj ? storeOrDomain.domain : String(storeOrDomain);
  return { where: "domain = :key OR main_domain = :key", key };
};

const selectRow = async (columns, { where, key }) => {
  const rows = await db.sequelize.query(
    `SELECT ${columns} FROM stores WHERE ${where} ORDER BY (domain = :key) DESC LIMIT 1`,
    { replacements: { key }, type: QueryTypes.SELECT },
  );
  return rows[0] ?? null;
};

/** @param {object|string} storeOrDomain a store row (uses its id) or a shop domain */
export const loadTokenRow = async (storeOrDomain) => {
  const target = lookup(storeOrDomain);
  if (!target.key) return null;

  if (!tokenColumnsMissing()) {
    try {
      return await selectRow(
        `id, domain, token, newAccessToken, refreshToken, tokenStatus,
         DATE_FORMAT(newAccessTokenExp, '%Y-%m-%d %H:%i:%s') AS newAccessTokenExpUtc,
         DATE_FORMAT(refreshTokenExp, '%Y-%m-%d %H:%i:%s') AS refreshTokenExpUtc`,
        target,
      );
    } catch (err) {
      const code = err?.original?.code ?? err?.parent?.code;
      if (code !== "ER_BAD_FIELD_ERROR") throw err;
      tokenColumnsMissingUntil = Date.now() + COLUMN_RECHECK_MS;
      console.warn("[token] stores token columns missing; using legacy store.token only");
    }
  }
  return selectRow("id, domain, token", target);
};

export const statusOf = (row) => {
  if (tokenColumnsMissing()) return TOKEN_STATUS.LEGACY;
  if (row.tokenStatus) return row.tokenStatus;
  return row.refreshToken ? TOKEN_STATUS.EXPIRING : TOKEN_STATUS.LEGACY;
};

export const accessTokenIsFresh = (row) =>
  Boolean(row.newAccessToken) &&
  utcDatetimeToMs(row.newAccessTokenExpUtc) > Date.now() + ACCESS_TOKEN_SKEW_MS;
