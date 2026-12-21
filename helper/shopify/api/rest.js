import { adminRequest } from "./request.js";

/**
 * REST Admin API call, e.g. shopifyRest(store, "GET", `orders/${id}.json`).
 * @returns {Promise<{ ok: boolean, status: number, requestId: string|null, data: any }>}
 *   without throwing on HTTP errors, so callers can log the details.
 */
export const shopifyRest = (store, method, path, body) => adminRequest(store, method, path, body);
