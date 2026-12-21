import axios from "axios";
import db from "./models/index.js";
import SibApiV3Sdk from "sib-api-v3-sdk";
import { brevo } from "./config.js";
import { firstpromoter_key } from "./config.js";

let defaultClient = SibApiV3Sdk.ApiClient.instance;

// async function addCustomerToMailList(emailId, list_Id) {
//   console.log("addCustomerToMailList", emailId);
//   let apiKey = defaultClient.authentications["api-key"];
//   apiKey.apiKey = brevo.api_key;

//   let apiInstance = new SibApiV3Sdk.ContactsApi();

//   let listId = list_Id;

//   let contactEmails = new SibApiV3Sdk.AddContactToList();

//   contactEmails.emails = [emailId];

//   await apiInstance.addContactToList(listId,contactEmails)(
//     function (data) {
//       console.log("API called successfully. Returned data: " + JSON.stringify(data));
//     },
//     function (error) {
//       console.error(error);
//     }
//   );
// }

async function addCustomerToMailList(emailId, list_Id) {
  console.log("addCustomerToMailList", emailId);

  // Set up authentication
  let apiKey = defaultClient.authentications["api-key"];
  apiKey.apiKey = brevo.api_key;

  let apiInstance = new SibApiV3Sdk.ContactsApi();
  const contactData = await apiInstance.getContactInfo(emailId);
  const existingLists = contactData.listIds || [];
  if (existingLists.includes(list_Id)) {
    console.log("User already exists in the list.");
    return { success: false, message: "User already in the list" };
  }

  let contactEmails = new SibApiV3Sdk.AddContactToList();
  contactEmails.emails = [emailId];
  let listId = list_Id;

  try {
    const data = await apiInstance.addContactToList(listId, contactEmails);
    console.log(
      "API called successfully. Returned data:",
      JSON.stringify(data)
    );
    return { success: true, data };
  } catch (error) {
    console.error("Error adding contact to list:", error);
    throw error;
  }
}

export async function shopUninstall(storeEmail, storeId) {
  try {
    console.log("inside shop uninstall");
    // Validate inputs
    if (!storeId || !storeEmail) {
      throw new Error("Store ID and email are required");
    }

    const store = await db.Store.findOne({
      where: { id: storeId },
    });

    let templateId = 35;

    const createdAt = store?.created_at;
    const now = new Date();
    const diffInMinutes = now - createdAt;
    const isQuickUninstall = diffInMinutes <= 30;

    if (isQuickUninstall) {
      const options = {
        method: "POST",
        url: "https://api.brevo.com/v3/smtp/email",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "api-key": brevo.api_key,
        },
        data: {
          to: [{ email: store.email, name: store.shop_owner }],
          templateId: templateId,
        },
      };
      let res = await axios.request(options);
    }
    console.log("store.referal_Id", store.referal_Id);
    if (store.referal_Id) {
      console.log("inside referal", store.referal_Id);
      const options = {
        method: "POST",
        headers: { "X-API-KEY": firstpromoter_key },
      };

      fetch(
        `https://firstpromoter.com/api/v1/track/cancellation?email=${store.email}`,
        options
      )
        .then((response) => response.json())
        .then((response) => console.log(response))
        .catch((err) => console.error(err));
    }

    await updateStoreStatus(storeId);
    const applicationCharges = await getActiveApplicationCharges(
      storeId,
      store.is_uninstalled
    );
    await updateApplicationCharges(storeId);
    await disableAllOffers(storeId);
    await disableAllRewards(storeId);
    await addCustomerToMailList(storeEmail, 8);

    return {
      success: true,
      message: "Store uninstallation completed successfully",
      storeId,
    };
  } catch (error) {
    console.error(`Shop uninstallation failed for store ${storeId}:`, error);
    throw {
      success: false,
      message: "Uninstallation failed",
      error: error.message,
      storeId,
    };
  }
}

// Helper Functions
async function updateStoreStatus(storeId) {
  const storeUpdates = {
    pricing_plan_id: 208,
    email_enable: "0",
    is_uninstalled: "1",
  };

  const updateResponse = await db.Store.update(storeUpdates, {
    where: { id: storeId },
  });

  console.log("updateResponse:", updateResponse);
}

async function getActiveApplicationCharges(storeId, is_uninstalled) {
  if (is_uninstalled == "0") {
    const charges = await db.ApplicationCharges.findOne({
      where: {
        store_id: storeId,
        status: "active",
      },
    });

    if (!charges) {
      throw new Error(
        `No active application charges found for store ${storeId}`
      );
    }
    return charges;
  }
}

async function updateApplicationCharges(storeId) {
  const today = new Date().toISOString().split("T")[0];

  const transactionData = {
    store_id: storeId,
    id: null,
    planId: 208,
    status: "active",
    isAnnual: "0",
    billing_on: today,
    activated_on: today,
  };

  await db.ApplicationCharges.update(
    {
      charge_id: null,
      transaction_data: JSON.stringify(transactionData),
    },
    {
      where: {
        store_id: storeId,
        status: "active",
      },
    }
  );
}

async function disableAllOffers(storeId) {
  await db.Offers.update(
    { is_active: "0", is_draft: "1" },
    { where: { store_id: storeId } }
  );
}

async function disableAllRewards(storeId) {
  // Fetch all active credit rules for the store
  const activeRules = await db.CreditRules.findAll({
    where: {
      store_id: storeId,
      is_active: "1", // Fetch only active rules
    },
  });

  if (!activeRules.length) {
    console.log(`No active rewards found for store ID: ${storeId}`);
    return;
  }

  // Disable each rule or batch update
  await db.CreditRules.update(
    { is_active: "0" },
    { where: { store_id: storeId } }
  );

  console.log(
    `Disabled ${activeRules.length} rewards for store ID: ${storeId}`
  );
}
