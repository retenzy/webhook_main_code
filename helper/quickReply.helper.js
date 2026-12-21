// QuickReply is an external WhatsApp/template-messaging service.
// The service itself owns all QuickReply integration logic (integration lookup,
// credential decryption, variable mapping, API call, logging) and exposes a
// single route: POST /send-quickreply-event
//
// This helper only forwards the in-app event to that external route.
// Override the host via the QUICKREPLY_SERVICE_URL env var if needed.

let base_url =  "https://njac6o6qa2.execute-api.us-east-2.amazonaws.com";

/**
 * Dispatches an in-app event to the external QuickReply service as a WhatsApp
 * template message.
 *
 * @param {Object} params
 * @param {number} params.store_id - Retenzy store id (integration lookup key).
 * @param {Object} [params.store] - Store record; feeds store_name/store variables.
 * @param {string} params.event - Logical event key (e.g. points_earned).
 * @param {Object} [params.customer] - Customer record (id, first_name, last_name, customer_email, phone).
 * @param {Object} [params.extraData={}] - Fallback bag for additional variable values.
 * @param {Object} [params.order] - Order record; feeds order-based variables.
 * @param {Object} [params.rule] - Reward rule; rule.point feeds reward_point/points/point.
 * @param {string} [params.coupon_code] - Coupon code string.
 */
export const dispatchQuickReplyEvent = async ({ store_id, store, event, customer, extraData = {}, order, rule, coupon_code }) => {
  try {

    console.log("called dispathc event", event);
    const targetUrl = base_url ? `${base_url}/quickreply-webhook` : "http://localhost:3000/quickreply-webhook ";

    const response = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ store_id, store, event, customer, extraData, order, rule, coupon_code }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.warn(` Failed to trigger event "${event}". Status: ${response.status}. Response: ${errorText}`);
      return { success: false, status: response.status, error: errorText };
    }

    const data = await response.json();

    console.log("data from the dispatch quick reply event", data)
    return { success: true, data };
  } catch (error) {
    console.error(`Exception for event "${event}" for store ${store_id}:`, error);
    return { success: false, error: error.message };
  }
};