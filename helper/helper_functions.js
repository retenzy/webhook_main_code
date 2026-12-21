import { sendCustomerEmail } from "../controller/sendgrid.js";
import Cryptr from "cryptr";
import { sendgridSendMail, sendgridSendDynamicMail } from "../controller/sendMail.js";
import {
  cryptoPassword,
  cryptrPassword,
  defaultImage as _defaultImage,
  shopify,brevo
} from "../config.js";
import db from "../models/index.js";
import { Op } from "sequelize";
import {
  pbkdf2Sync,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from "crypto";
const algorithm = "aes-256-ctr";
import axios from "axios";
import mailchimp from "@mailchimp/mailchimp_marketing";
import moment from "moment";

export function cryptoEncryption(message) {
  try {
    const SALT = "somethingrandom";
    const IV_LENGTH = 16;
    let key = pbkdf2Sync(cryptoPassword, SALT, 10000, 32, "sha512");
    const NONCE_LENGTH = 5;
    let nonce = randomBytes(NONCE_LENGTH);
    let iv = Buffer.alloc(IV_LENGTH);
    nonce.copy(iv);
    let cipher = createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(message.toString());
    message = Buffer.concat([nonce, encrypted, cipher.final()]);
    let encryptedData = message.toString("hex");
    return encryptedData;
  } catch (error) {
    console.log(error);
    throw new Error(401, "Unauthorized");
  }
}

export function cryptoDecryption(text) {
  try {
    const SALT = "somethingrandom";
    const IV_LENGTH = 16;
    let key = pbkdf2Sync(cryptoPassword, SALT, 10000, 32, "sha512");
    const NONCE_LENGTH = 5;
    let message = Buffer.from(text, "hex");
    let iv = Buffer.alloc(IV_LENGTH);
    message.copy(iv, 0, 0, NONCE_LENGTH);
    let encryptedText = message.slice(NONCE_LENGTH);
    let decipher = createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (error) {
    console.log(error);
    throw new Error(401, "Unauthorized");
  }
}

export function encrypt(message) {
  try {
    const cryptr = new Cryptr(cryptrPassword);
    const encryptedData = cryptr.encrypt(message);
    return encryptedData;
  } catch (error) {
    console.log(error);
    throw new Error(401, "Unauthorized");
  }
}

export function decrypt(message) {
  try {
    const cryptr = new Cryptr(cryptrPassword);
    const encryptedData = cryptr.decrypt(message);
    return encryptedData;
  } catch (error) {
    console.log(error);
    throw new Error(401, "Unauthorized");
  }
}

export async function reviewRequestMailTamplate(mailObject, key) {
  let returnData = { status: false, message: "INTERNAL_SERVER_ERROR" };
  try {
    // get store value to customieze template
    let customizedSample = await db.ReviewSetting.findOne({
      where: { store_id: mailObject.store_id, key: key },
    });
    customizedSample = customizedSample
      ? JSON.parse(customizedSample.value)
      : null;

    // get default value to customieze template
    let defaultSample = await db.ReviewSetting.findOne({
      where: { store_id: null, key: key },
    });
    defaultSample = defaultSample ? JSON.parse(defaultSample.value) : null;

    let storeLogo = await db.Settings.findOne({
      where: { store_id: mailObject.store_id, key: "store_logo" },
    });
    storeLogo = storeLogo ? storeLogo.value : defaultSample.posterImage;

    let template = { ...defaultSample };

    if (customizedSample) {
      template.subjectTitle = customizedSample.subjectTitle
        ? customizedSample.subjectTitle
        : defaultSample.subjectTitle;
      template.content = customizedSample.content
        ? customizedSample.content
        : defaultSample.content;
      template.posterImage = customizedSample.posterImage
        ? customizedSample.posterImage
        : storeLogo;
      template.buttonText = customizedSample.buttonText
        ? customizedSample.buttonText
        : defaultSample.buttonText;
    }

    let html = await db.EmailTemplates.findOne({
      where: { store_id: null, template_key: "review_email_template" },
    });
    html = html ? JSON.parse(JSON.stringify(html)) : null;
    html = html ? html.value : "";

    mailObject.buttonText = template.buttonText;

    let subjectTitle = template.subjectTitle;
    subjectTitle = subjectTitle.replace("[name]", mailObject.first_name);
    subjectTitle = subjectTitle.replace(
      "[order_number]",
      mailObject.order_name
    );

    let productsHtml = await getProductsHtml(mailObject);
    let mapObj = {
      subjectTitle: subjectTitle,
      content: template.content,
      posterImage: template.posterImage,
      defaultImage: _defaultImage,
      products: productsHtml,
    };

    let re = new RegExp(Object.keys(mapObj).join("|"), "gi");
    html = html.replace(re, function (matched) {
      return mapObj[matched];
    });

    returnData = { status: true, message: "SUCCESS", html };
  } catch (error) {
    console.log("errorr reviewRequestMailTamplate=>>", error);
  } finally {
    return returnData;
  }
}

export async function sendMembershipWelcomeMail(
  mailObject,
  key = "membership_welcome_mail"
) {
  let returnData = { status: false, message: "INTERNAL_SERVER_ERROR" };

  try {
    const { store, customer } = mailObject;

    // 1. Build a base object for all email providers
    const baseData = {
      store,
      customer,
      type: key, // used by getMailTemplate
      customArgs: {
        email_type: key,
        campaign_name: "membership_campaign",
      },
      category: store.username ? [store.username] : [],
    };

    // 2. Send email based on provider
    if (
      store.email_notification === "retenzy" ||
      store.email_notification === "sendgrid"
    ) {
      // Use new sendgridSendDynamicMail (which also handles templates)
      const sendMailResp = await sendgridSendDynamicMail(baseData);
      returnData = {
        status: sendMailResp.status,
        message: sendMailResp.message,
      };
    } else {
      // Build event data for 3rd party email providers
      const eventData = {
        name: "Membership Welcome",
        email: customer.customer_email || mailObject.email,
        properties: {
          store_name: store.name,
          first_name: customer.first_name || mailObject.first_name,
          last_name: customer.last_name || mailObject.last_name,
        },
      };

      let response;
      if (store.email_notification === "klaviyo") {
        response = await sendEventToKlaviyo(store.id, eventData);
      } else if (store.email_notification === "omnisend") {
        response = await sendEventToOmnisend(store.id, eventData);
      } else if (store.email_notification === "mailchimp") {
        response = await sendEventToMailchimp(store.id, eventData);
      }

      if (response?.status) {
        await insertEmailLogs(
          store.id,
          "Membership",
          "auto",
          new Date(),
          `Membership Welcome sent | Customer: ${customer.customer_email}`,
          response.email_client
        );
        returnData = { status: true, message: response.message || "SENT" };
      } else {
        returnData = { status: false, message: "Unsupported email provider" };
      }
    }
  } catch (error) {
    console.error("Error in sendMembershipWelcomeMail =>", error);
    returnData = {
      status: false,
      message: error.message || "INTERNAL_SERVER_ERROR",
    };
  } finally {
    return returnData;
  }
}



export function customername(first_name, last_name) {
  try {
    let customer_name = `${first_name || ""} ${last_name || ""}`;
    if (!customer_name.trim()) {
      customer_name = "User";
    }
    return customer_name;
  } catch (error) {
    console.log("error", error);
    return "User";
  }
}

export function getProductsHtml(mailObject) {
  console.log("mailObject", mailObject);
  try {
    let html = "<tbody>";
    mailObject.products.map((product, index) => {
      html += `<tr><td></td><td width="220"><table border="0" cellspacing="0" cellpadding="0" width="100%" style="max-width:220px;margin:0 auto"><tbody>
      <tr>
        <td align="center" style="padding:0 0 15px 0"><img alt='image_${index}'
            src="${product.image_url ? product.image_url : _defaultImage}"
            style="width:100%;border-radius: 4px;"></td>
      </tr>
      <tr>
        <td align="center" style="padding:0 0 8px;font-family:Arial;color:#010101;font-size:14px">${
          product.title
        }
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:0 0 20px;color:#a3a3a3;font-size:14px">
        ${
          product.line_item_id
            ? `<a href="https://${mailObject.domain}/products/${product.handle}">Go to product</a>`
            : `<a style="text-decoration: underline;color: blue;cursor: pointer;">Go to product</a>`
        }
        </td>
      </tr>
      <tr>
      ${
        product.line_item_id
          ? `<td align="center">
            <a class="product-button" clicktracking="off"
              href="${shopify.appUrl}/review/${cryptoEncryption(
              mailObject.store_id
            )}/${cryptoEncryption(
              mailObject.customer_email
            )}/${cryptoEncryption(mailObject.first_name)}/${cryptoEncryption(
              product.product_id
            )}/${cryptoEncryption(product.line_item_id)}?key=${cryptoEncryption(
              "new_crypto"
            )}"
              style="color:#fff;text-decoration:none;font-size: 14px;display: block;padding: 10px;background-color: #6495ed;border-radius: 10px">
              <div>${mailObject.buttonText}</div>
            </a></td>`
          : `<td align="center">
            <a class="product-button" clicktracking="off" style="color:#fff;text-decoration:none;cursor:pointer">
              <div>${mailObject.buttonText}</div>
            </a></td>`
      }
      </tr></tbody></table></td><td></td></tr><tr style="height:20px"></tr>`;
    });
    html += "</tbody>";
    return html;
  } catch (error) {
    console.log("error", error);
  }
}

export async function insertEmailLogs(
  store_id,
  email_type,
  sent_type,
  email_sent_date,
  message,
  email_client = "The Vital",
  email_message_id = null
) {
  try {
    await db.EmailLogs.create({
      store_id,
      email_type,
      sent_type,
      email_sent_date,
      message,
      email_client,
      email_message_id,
    });
  } catch (error) {
    console.log(error);
  }
}

export function ordinal_suffix_of(amount) {
  if (typeof amount != "number") {
    amount = Number(amount) ? Number(amount) : 0;
  }
  var j = amount % 10,
    k = amount % 100;
  if (j == 1 && k != 11) {
    return amount + "st";
  }
  if (j == 2 && k != 12) {
    return amount + "nd";
  }
  if (j == 3 && k != 13) {
    return amount + "rd";
  }
  return amount + "th";
}

export async function sendEventToKlaviyo(store_id, eventdata) {
  try {
    console.log("store_id inside sendMailByKlaviyo", store_id);
    let integrationData = await db.Integration.findOne({
      where: { store_id, app: "klaviyo" },
    });
    console.log("integrationData inside sendMailByKlaviyo", integrationData);

    let decryptData = decrypt(integrationData.credential);
    let api_key = JSON.parse(decryptData);
    const options = {
      method: "POST",
      headers: {
        accept: "application/json",
        revision: "2024-05-15",
        "content-type": "application/json",
        Authorization: `Klaviyo-API-Key ${api_key}`,
      },
      body: JSON.stringify({
        data: {
          type: "event",
          attributes: {
            properties: eventdata.properties,
            metric: {
              data: {
                type: "metric",
                // attributes: { name: "Reward Created" },
                attributes: { name: eventdata.name },
              },
            },
            profile: {
              data: {
                type: "profile",
                attributes: {
                  // email: "dsaurabh@techsurvi.com",
                  email: eventdata.email,
                },
              },
            },
          },
        },
      }),
    };
    const url = "https://a.klaviyo.com/api/events/";
    let data = await axios.post(url, options.body, {
      headers: options.headers,
    });
    console.log("dataa", data);
    if (data.status == 202) {
      return { status: true, message: "SUCCESS", email_client: "Klaviyo" };
    } else {
      return { status: false, message: "ERROR" };
    }
  } catch (error) {
    console.log("error=>>>>>>", error);
    return { status: false, message: error.message };
  }
}

export async function sendEventToOmnisend(store_id, eventdata) {
  try {
    let integrationData = await db.Integration.findOne({
      where: { store_id, app: "omnisend" },
    });
    let decryptData = decrypt(integrationData.credential);
    let api_key = JSON.parse(decryptData);

    const options = {
      method: "POST",
      url: "https://api.omnisend.com/v5/events",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "X-API-KEY": api_key,
      },
      data: {
        contact: { email: eventdata.email },
        properties: eventdata.properties,
        eventName: eventdata.name,
        origin: "api",
      },
    };

    eventdata?.properties?.first_name
      ? (options.data.contact.firstName = eventdata.properties.first_name)
      : null;
    eventdata?.properties?.last_name
      ? (options.data.contact.lastName = eventdata.properties.last_name)
      : null;
    let data = await axios.request(options);
    console.log("Custom event sent successfully:", data);
    return { status: true, message: "SUCCESS", email_client: "Omnisend" };
  } catch (error) {
    console.log(
      "Failed to send custom event:",
      error?.response ? error.response?.data : error.message
    );
    return { status: false, message: error.message };
  }
}

const findListIdByEmailMailchimp = async (customerEmail) => {
  try {
    const listsResponse = await mailchimp.lists.getAllLists();
    const lists = listsResponse.lists;
    for (const list of lists) {
      try {
        const memberResponse = await mailchimp.lists.getListMember(
          list.id,
          customerEmail
        );
        if (
          memberResponse.status === "subscribed" ||
          memberResponse.status === "pending" ||
          memberResponse.status === "unsubscribed"
        ) {
          console.log("list.id", list.id);
          return list.id;
        }
      } catch (error) {
        if (error.response.status !== 404) {
          console.error(`Error checking list ${list.id}:`, error);
        }
      }
    }
    await addMemberToListMailchimp(lists[0].id, customerEmail);
    console.log("customer added in list id", lists[0].id);
    return lists[0].id;
  } catch (error) {
    console.error("Error retrieving lists:", error);
    return null;
  }
};
async function addMemberToListMailchimp(listId, email) {
  try {
    const response = await mailchimp.lists.addListMember(listId, {
      email_address: email,
      status: "subscribed",
    });
    return listId;
  } catch (error) {
    console.error(`Error adding member: ${error.message}`);
  }
}
export async function sendEventToMailchimp(store_id, eventdata) {
  try {
    let integrationData = await db.Integration.findOne({
      where: { store_id, app: "mailchimp" },
    });
    let decryptData = decrypt(integrationData.credential);
    let api_key = JSON.parse(decryptData);
    mailchimp.setConfig({
      apiKey: api_key,
      server: api_key.split("-")[1],
    });
    const listId = await findListIdByEmailMailchimp(eventdata.email);
    if (!listId) {
      console.error("Customer not found in any list");
      return;
    }
    const response = await mailchimp.lists.createListMemberEvent(
      listId,
      eventdata.email,
      {
        name: eventdata.name.split(" ").join(""),
        properties: eventdata.properties,
      }
    );
    console.log("Custom event sent successfully:", response);
    return { status: true, message: "SUCCESS", email_client: "Mailchimp" };
  } catch (error) {
    console.error("Failed to send custom event:", error.response.body);
    return { status: false, message: error.message };
  }
}

// export async function checkEmailLimit(store_id) {
//   let storeResponse = await db.Store.findOne({ where: { id: store_id } });
//   let applicationCharges = await db.ApplicationCharges.findOne({
//     where: { store_id: store_id },
//   });
//   let pricingPlanData = await db.PricingPlan.findOne({
//     where: { id: storeResponse.pricing_plan_id },
//     attributes: ["email_limit"],
//   });
//   console.log("storedata:", storeResponse);
//   console.log("db.ApplicationCharges", applicationCharges);
//   const activatedOn = moment(applicationCharges.priceplan_activated_on);
//   const initialBillingOn = moment(applicationCharges.priceplan_billing_on);
//   const { startDate, endDate } = calculateBillingDateRange(
//     activatedOn,
//     initialBillingOn
//   );
//   console.log("start date:", startDate);
//   console.log("end date:", endDate);

//   function calculateBillingDateRange(activatedOn, billingOn) {
//     const now = moment();
//     const initialBilling = moment(billingOn);
//     const monthsDifference = now.diff(initialBilling, "months");
//     const lastBillingDate = initialBilling.add(monthsDifference, "months");
//     if (lastBillingDate.isBefore(now)) {
//       lastBillingDate.add(1, "months");
//     }

//     const startDate = lastBillingDate.clone().subtract(1, "months");
//     return { startDate, endDate: lastBillingDate };
//   }

//   const emailCount = await db.EmailLogs.count({
//     where: {
//       store_id: storeResponse.id,
//       [Op.and]: [
//         {
//           email_sent_date: {
//             [Op.gte]: startDate.toDate(),
//           },
//         },
//         {
//           email_sent_date: {
//             [Op.lte]: endDate.toDate(),
//           },
//         },
//       ],
//     },
//     attributes: [
//       [db.sequelize.fn("COUNT", db.sequelize.col("id")), "totalEmailSent"],
//     ],
//   });
//   console.log("email count:", emailCount);

//   return emailCount >= pricingPlanData.dataValues.email_limit;
// }

export async function checkEmailLimit(store) {
  try {
    let applicationCharges = await db.ApplicationCharges.findOne({
      where: { store_id: store.id },
    });
    let pricingPlanData = await db.PricingPlan.findOne({
      where: { id: store.pricing_plan_id },
    });
    if (!pricingPlanData) {
      throw new Error("Pricing Plan Data not found");
    }

    let startDate, endDate;

    if (applicationCharges) {
      const activatedOn = moment(applicationCharges.priceplan_activated_on);
      const initialBillingOn = applicationCharges.priceplan_billing_on
        ? moment(applicationCharges.priceplan_billing_on)
        : activatedOn.clone();

      const { startDate: calculatedStartDate, endDate: calculatedEndDate } =
        calculateBillingDateRange(activatedOn, initialBillingOn);

      startDate = calculatedStartDate;
      endDate = calculatedEndDate;
    } else {
      // Use today to last month
      endDate = moment(); // Today
      startDate = endDate.clone().subtract(1, "months"); // 1 month ago
    }

    function calculateBillingDateRange(activatedOn, billingOn) {
      const now = moment();
      const initialBilling = moment(billingOn);
      const monthsDifference = now.diff(initialBilling, "months");
      const lastBillingDate = initialBilling.add(monthsDifference, "months");
      if (lastBillingDate.isBefore(now)) {
        lastBillingDate.add(1, "months");
      }
      const startDate = lastBillingDate.clone().subtract(1, "months");
      return { startDate, endDate: lastBillingDate };
    }

    const emailCount = await db.EmailLogs.count({
      where: {
        store_id: store.id,
        [Op.and]: [
          {
            email_sent_date: {
              [Op.gte]: startDate.toDate(),
            },
          },
          {
            email_sent_date: {
              [Op.lte]: endDate.toDate(),
            },
          },
        ],
      },
    });

    if (emailCount > pricingPlanData.email_limit) {
      let isMailSended = await db.LimitReached.findOne({
        where: {
          store_id: store.id,
          type: "email",
          [Op.and]: [
            {
              created_at: {
                [Op.gte]: startDate,
              },
            },
            {
              created_at: {
                [Op.lte]: endDate,
              },
            },
          ],
        },
      });

      let templateId =
        pricingPlanData.id == 208
          ? 17
          : pricingPlanData.id == 209
          ? 18
          : pricingPlanData.id == 210
          ? 19
          : pricingPlanData.id == 211
          ? 20
          : "";
      if (!isMailSended) {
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
        let miailReached = await db.LimitReached.create({
          store_id: store.id,
          type: "email",
          created_at: new Date(),
          mail_sent_date: res?.data ? new Date() : null,
          is_mail_sent: res?.data ? "1" : "0",
        });
      }
    }
    return emailCount > pricingPlanData.email_limit;
  } catch (error) {
    console.log("Error in emailCount of apphelper", error);
    return true;
  }
}
export const  getMailSettings = async (key, store_id) => {
  const emailEnable = await db.Store.findOne({
    where: { id: store_id, email_enable: "1" },
  });

  if (!emailEnable) return false;

  const setting = await db.Settings.findOne({
    where: { store_id, key: "mail_settings" },
  });
  console.log("setting in getMailSettings", setting?.value);
  if (!setting) return false;

  let settingsObj = {};
  try {
    settingsObj = JSON.parse(setting?.value); // parse JSON string
  } catch (e) {
    console.error("Invalid JSON in mail_settings:", e);
    return false;
  }

  const keys = key.split("."); // support nested keys
  let value = settingsObj;

  for (const k of keys) {
    value = value?.[k];
    if (value === undefined) break;
  }

  return value;
};
// helper function to get referral setting by storeId
export async function getReferralSetting(storeId) {
  if (!storeId) {
    throw new Error('Invalid storeId');
  }

  const setting = await db.Settings.findOne({
    where: {
      store_id: storeId,
      key: 'referral_settings',
    },
  });

  return setting ? setting.value : null; // returns null if not found
}

