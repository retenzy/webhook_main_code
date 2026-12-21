import db from "./models/index.js";
import { shopifyRest } from "./helper/shopify/index.js";

/**
 * Shiprocket checkout: records the Retenzy credits used on an order as an external
 * "sale" transaction in Shopify, so the order total is shown as paid.
 * The credit amount comes from the order's RETENZY_USED_CREDITS note attribute.
 */
export const updateTheSRorder = async (orderId, store_id) => {
  try {
    const store = await db.Store.findOne({ where: { id: store_id } });
    if (!store) {
      console.error(`Store not found: ${store_id}`);
      return;
    }

    const orderResp = await shopifyRest(store, "GET", `orders/${orderId}.json`);
    if (!orderResp.ok) {
      console.error("Failed to fetch Shopify order", {
        orderId,
        storeId: store.id,
        status: orderResp.status,
        requestId: orderResp.requestId,
      });
      return;
    }

    const creditNote = orderResp.data?.order?.note_attributes?.find(
      (note) => note.name === "RETENZY_USED_CREDITS"
    );
    if (!creditNote?.value) {
      console.log(`RETENZY_USED_CREDITS note attribute not found for order ${orderId}`);
      return;
    }

    const credits = Number(creditNote.value);
    if (Number.isNaN(credits)) {
      console.error(`Invalid RETENZY_USED_CREDITS value: ${creditNote.value}`);
      return;
    }

    const transactionBody = {
      transaction: {
        kind: "sale",
        amount: credits.toFixed(2), // Shopify expects a decimal string, e.g. "150.00"
        currency: store.currency || "INR",
        gateway: "Retenzy Credit",
        source: "external",
      },
    };

    const txResp = await shopifyRest(store, "POST", `orders/${orderId}/transactions.json`, transactionBody);
    if (!txResp.ok) {
      console.error("Shopify transaction creation failed", {
        orderId,
        storeId: store.id,
        status: txResp.status,
        requestId: txResp.requestId,
        response: txResp.data,
      });
      return;
    }

    const transaction = txResp.data?.transaction;
    console.log("Shopify transaction created", {
      orderId,
      transactionId: transaction?.id,
      amount: transaction?.amount,
      status: transaction?.status,
      requestId: txResp.requestId,
    });

    await db.Settings.create({
      store_id: store.id,
      key: "shiprocket_transactional_call",
      value: JSON.stringify(txResp.data),
    });

    return txResp.data;
  } catch (error) {
    console.error("Error occurred while updating Shiprocket order", {
      orderId,
      store_id,
      error: error.message,
      stack: error.stack,
    });
  }
};
