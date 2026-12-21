/** The store's tokens are dead: the merchant must open the Retenzy app to re-authorise. */
export class ShopifyReauthRequiredError extends Error {
  constructor(shop) {
    super(`Shopify access for ${shop} needs re-authentication: the merchant must open the Retenzy app`);
    this.name = "ShopifyReauthRequiredError";
    this.shop = shop;
  }
}

/** Shopify's token endpoint is busy/down (429, 5xx, network): safe to retry. */
export class TransientTokenError extends Error {
  constructor(message) {
    super(message);
    this.name = "TransientTokenError";
  }
}

/** Shopify's token endpoint answered 400/401 (dead token or wrong app credentials). */
export class TokenRejectedError extends Error {
  constructor(message) {
    super(message);
    this.name = "TokenRejectedError";
  }
}

/** An Admin API call failed (HTTP error or top-level GraphQL errors). */
export class ShopifyApiError extends Error {
  constructor(message, { status, requestId, body } = {}) {
    super(message);
    this.name = "ShopifyApiError";
    this.status = status;
    this.requestId = requestId;
    this.body = body;
  }
}
