import { ShopifyApiError } from "../errors.js";
import { adminRequest } from "./request.js";

/**
 * GraphQL Admin API call.
 *
 * @param {object} store  store row (needs `domain`; `id` is used when present)
 * @returns {Promise<object>} the `data` field of the response
 * @throws {ShopifyApiError} on an HTTP error or top-level GraphQL `errors`.
 *   Mutation `userErrors` are NOT thrown: they are in the returned data.
 */
export const shopifyGraphql = async (store, query, variables = {}) => {
  const resp = await adminRequest(store, "POST", "graphql.json", { query, variables });

  if (!resp.ok) {
    throw new ShopifyApiError(`Shopify GraphQL HTTP ${resp.status} for ${store.domain}`, resp);
  }
  const errors = resp.data?.errors;
  if (errors) {
    const first = Array.isArray(errors) ? errors[0]?.message : errors;
    throw new ShopifyApiError(`Shopify GraphQL error for ${store.domain}: ${first}`, resp);
  }
  return resp.data?.data;
};
