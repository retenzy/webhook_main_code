/**
 * Per-store Redis lock shared with Retenzy-new and the other services, so only one
 * of them refreshes a store's token at a time (each refresh invalidates the old
 * refresh token, so two parallel refreshes would break the store).
 */
import crypto from "node:crypto";
import redis from "../../redis.js";
import { LOCK_POLL_MS, LOCK_TTL_MS, LOCK_WAIT_MS, tokenLockKey } from "../constants.js";
import { sleep } from "../utils.js";

const RELEASE_SCRIPT = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
end
return 0`;

// helper/redis.js is only connected when membership.js is loaded, so connect on demand.
let connecting = null;
const ensureRedis = async () => {
  if (redis.isReady) return true;
  if (!redis.isOpen && !connecting) {
    connecting = redis
      .connect()
      .catch((err) => console.error("[token] Redis connect failed:", err.message))
      .finally(() => {
        connecting = null;
      });
  }
  if (connecting) await connecting;
  // Socket opened by someone else and still handshaking: give it a moment.
  const until = Date.now() + 5_000;
  while (!redis.isReady && redis.isOpen && Date.now() < until) await sleep(100);
  return redis.isReady;
};

/**
 * @returns {Promise<(() => Promise<void>) | null>} a release function, or null when
 *   the lock could not be taken in time. Without Redis it returns a no-op release.
 */
export const acquireTokenLock = async (domain) => {
  if (!(await ensureRedis())) {
    console.warn("[token] Redis unavailable, refreshing without a cross-service lock");
    return async () => {};
  }
  const key = tokenLockKey(domain);
  const owner = crypto.randomUUID();
  const deadline = Date.now() + LOCK_WAIT_MS;
  while (Date.now() < deadline) {
    if ((await redis.set(key, owner, { NX: true, PX: LOCK_TTL_MS })) === "OK") {
      return async () => {
        try {
          await redis.eval(RELEASE_SCRIPT, { keys: [key], arguments: [owner] });
        } catch (e) {
          console.error("[token] failed to release lock", e.message);
        }
      };
    }
    await sleep(LOCK_POLL_MS);
  }
  return null;
};
