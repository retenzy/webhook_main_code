import { SHOPIFY_API_VERSION } from "../constants.js";
import { getShopifyAccessToken } from "../token/getShopifyAccessToken.js";
import { parseBody } from "../utils.js";

/**
 * Authenticated Admin API request. On a 401 it renews the token once and retries
 * (the token was revoked or rotated under us).
 *
 * Never throws on an HTTP error status.
 * @returns {Promise<{ ok: boolean, status: number, requestId: string|null, data: any }>}
 */
export const adminRequest = async (store, method, path, body) => {
  const url = `https://${store.domain}/admin/api/${SHOPIFY_API_VERSION}/${path}`;
  const send = async (token) =>
    fetch(url, {
      method,
      headers: {
        "X-Shopify-Access-Token": token,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  let resp = await send(await getShopifyAccessToken(store));
  if (resp.status === 401) {
    resp = await send(await getShopifyAccessToken(store, { force: true }));
  }

  return {
    ok: resp.ok,
    status: resp.status,
    requestId: resp.headers.get("x-request-id"),
    data: parseBody(await resp.text()),
  };
};
