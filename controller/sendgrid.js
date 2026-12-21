import db from "../models/index.js";
import client from "@sendgrid/client";
import {
  decrypt,
  ordinal_suffix_of,
  insertEmailLogs,
} from "../helper/helper_functions.js";
import { sendgridSendMail, sendgridSendDynamicMail } from "./sendMail.js";

const getSendGridDataFunc = async (store_id) => {
  try {
    let sendgridObj = {};
    // let integration = await db.db.Integration.findOne({ where: { store_id: null, app: 'sendgrid' } })
    let integration;
    integration = await db.Integration.findOne({
      where: { store_id: store_id, app: "sendgrid" },
    });
    if (!integration) {
      integration = await db.Integration.findOne({
        where: { store_id: null, app: "sendgrid" },
      });
    }

    if (integration) {
      let data = JSON.parse(integration.dataValues.otherData);
      sendgridObj.sender_id = data.sender_id;
      sendgridObj.suppression_id = data.suppression_id;
      sendgridObj.custom_fields_ids = data.custom_fields_ids;
      sendgridObj.design_ids = data.design_ids;
      let key = decrypt(integration.dataValues.credential);
      sendgridObj.apikey = JSON.parse(key);
    }
    return sendgridObj;
  } catch (error) {
    console.log("error", error);
    throw new Error(error);
  }
};

export async function addCustomersToSendgrid(sendgridContacts, store_id) {
  console.log(
    "console inside addCustomersToSendgrid",
    sendgridContacts.body.contacts
  );
  try {
    let sendgridDetails = await getSendGridDataFunc(store_id);
    console.log("sendgridDetails===>", sendgridDetails);
    client.setApiKey(sendgridDetails.apikey);
    const request = {
      url: `/v3/marketing/contacts`,
      method: "PUT",
      body: sendgridContacts,
    };
    let [response, body] = await client.request(request);
    console.log("responce fron createsendgrid responce", response.body);
    return { status: true, message: "SUCCESS" };
  } catch (error) {
    console.log("error=========", error.response.body || error);
    return { status: false, message: "Internal server error" };
  }
}

export async function sendCustomerEmail(mailObject) {
  try {
    console.log("inside sendcustomermail function");
    console.log("mailObject:",
      mailObject)
    let response = await sendgridSendDynamicMail(mailObject);
    console.log("ressponce:", response);
    if (response.status == true) {
      await insertEmailLogs(
        mailObject.store.id,
        "Reward",
        "auto",
        new Date(),
        `Credit recieved - auto | Customer: ${mailObject.customer.customer_email} | Recieved ${mailObject.rule.point} for ${mailObject.type}`,
        response?.email_client,
        response?.message_id
      );
    }
    if (!response.status) throw new Error(response.message);
    console.log("after mail send", mailObject.id);
    let creditLogs = await db.CreditLogs.findOne({
      where: { id: mailObject.id },
    });
    if (creditLogs) {
      await db.CreditLogs.update(
        { is_email_send: "1" },
        { where: { id: mailObject.id } }
      );
    }
    return { status: true, message: "SUCCESS" };
  } catch (error) {
    console.log("error=>>>>>>", error);
    return { status: false, message: "Internal server error" };
  }
}
