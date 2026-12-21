import { shopifyOrderItem } from "./order.js";
import { shopifyProducts, deleteProduct } from "./product.js";
import { shopifyCustomer, deleteCustomer } from "./customer.js";
import { shopUninstall } from "./shopUninstall.js";
import { draftOrderUpdate } from "./draft_orders.js";
// import config from "./config.js";
import db from "./models/index.js";
// import { Op, Sequelize } from "sequelize";
import { Sequelize, DataTypes, Op } from "sequelize";
// const { Sequelize, DataTypes, Op } = require('sequelize');
export const handler = async (event) => {
  try {
    const detail = event.detail;
    // console.log("detail", detail)
    // console.log("detail22==>",detail)
    // Accessing the payload and metadata
    const data = detail.payload;
    const metaData = detail.metadata;
    console.log("metaData==>>",metaData)
    console.log("payload==>>", data)
    const domain = metaData["X-Shopify-Shop-Domain"];
    // console.log("domain", domain)
    const topic = metaData["X-Shopify-Topic"];
    console.log("topic and domain=:", topic, domain);
    const result = await getStoreDetails(domain); // getting the info of that particular domain store
    const storeDetails = result;
    // console.log("storeDetails", storeDetails)
    const storeId = result.id;
    // console.log("storeId", storeId)
    const selected_plan_id = result.pricing_plan_id;

    if (storeId) {
      switch (topic) {
        case "products/create":
        case "products/update":
          await shopifyProducts(data, storeId);
          break;

        case "products/delete":
          await deleteProduct(data, storeId);
          break;

        case "orders/create":
        case "orders/updated":
          await shopifyOrderItem(topic, data, storeDetails, selected_plan_id);
          break;

        case "customers/create":
        case "customers/update":
          await shopifyCustomer(
            topic,
            data,
            storeId,
            storeDetails,
            domain,
            result.sendgrid_list_id
          );
          break;

        case "customers/delete":
          await deleteCustomer(data, storeId);
          break;

        case "draft_orders/update":
          await draftOrderUpdate(data, storeId);
          break;

        case "app/uninstalled":
          await shopUninstall(storeDetails.email, storeId);
          break;
        default:
          console.log(`Unsupported topic: ${topic}`);
      }
    }

    return result;
  } catch (error) {
    console.error("Error in exports.handler", error);
    throw error;
  }
};

const getStoreDetails = async (domain) => {
  try {
    // console.log("domain", domain)
    let storedata = await db.Store.findOne({
      where: {
        [Op.or]: [{ domain: domain }, { main_domain: domain }],
      },
    });
    // console.log("storedata", storedata)
    return storedata;
  } catch (err) {
    console.log("error", err.message);
    throw err
  }
};
