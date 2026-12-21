import { shopifyGraphql } from "./api/graphql.js";

const TAGS_ADD = `mutation AddCustomerTag($id: ID!, $tags: [String!]!) {
  tagsAdd(id: $id, tags: $tags) {
    node {
      ... on Customer {
        id
        tags
      }
    }
    userErrors {
      field
      message
    }
  }
}`;

/**
 * Adds one tag (lower-cased) to a Shopify customer.
 * Used for membership plan names and VIP tier names.
 *
 * @param {object} store              store row
 * @param {string|number} customerId  numeric Shopify customer id
 * @param {string} tag
 * @returns {Promise<string[]>} the customer's tags after the update
 * @throws on API errors and on mutation userErrors
 */
export const addCustomerTag = async (store, customerId, tag) => {
  const data = await shopifyGraphql(store, TAGS_ADD, {
    id: `gid://shopify/Customer/${customerId}`,
    tags: [String(tag).toLowerCase()],
  });

  const { node, userErrors } = data.tagsAdd;
  if (userErrors?.length) {
    throw new Error(`tagsAdd failed: ${userErrors.map((e) => e.message).join("; ")}`);
  }
  return node?.tags ?? [];
};
