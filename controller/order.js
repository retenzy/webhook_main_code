// import axios from "axios";
import moment from "moment";
import { resolve } from "path";
// const { chechNotify, lambdaCall } = require('./helper')
// let { appUrl, con, NODE_ENV } = require('./sqlConnection')
import db from "../models/index.js";


export async function shopifyOrderItem(topic, order, storeDetails, selected_plan_id) {
  try {
    let customerId = order.customer.id;
    let store_id = storeDetails.id;
    let isCepOrder = order.tags.includes("CEP_ORDER");
    let orderDataObj = {
      store_id: store_id,
      order_id: order.id,
      order_name: order.name,
      customer_email: order.customer ? order.customer.email : null,
      customer_id: order.customer ? order.customer.id : null,
      price: order.total_price,
      fulfillment_status: order.fulfillment_status ? order.fulfillment_status.toUpperCase() : "UNFULFILLED",
      financial_status: order.financial_status ? order.financial_status.toUpperCase() : null,
      gateway: order.gateway,
      discount: order.total_discounts,
      is_cep_order: isCepOrder ? "1" : "0",
    };

    const cancelledAt = order.cancelled_at ? new Date(order.cancelled_at).toISOString().slice(0, 19).replace("T", " ") : null;

    if (topic == "orders/create") {
      if (isCepOrder) {
        console.log("inisde isCepOrder");
        insertOrderIntoUsageCharge(store_id, selected_plan_id, order);
      }
      creditRule(storeDetails, order, customerId);

      //send order create mail is commented
      // if (orderDataObj.customer_email) {
      //   //order create mail send
      //   let data = {
      //     action: "order_create_mail",
      //     NODE_ENV: NODE_ENV,
      //     store_id: store_id,
      //     body: {
      //       customer_email: orderDataObj.customer_email,
      //       customer_id: orderDataObj.customer_id,
      //       cusotmer_state: order.customer.state,
      //       order_name: orderDataObj.order_name
      //     }
      //   }
      //   await chechNotify(data)
      // }
    }
    let creditObject = {};
    if (orderDataObj.financial_status == "refunded" || (cancelledAt != null && orderDataObj.financial_status == "paid")) {
      for (let data of order.discount_applications) {
        if (data.title == "CustomerFlo Credit") {
          creditObject.point = Number(data.value) / 0.25;
          creditObject.rule_type = `refund`;
          creditObject.comment = `Behalf of ${order.name} order refund`;
          creditLogsInsert(customerId, creditObject, "refund", storeDetails);
        }
      }
    }
    let orderId = await orderDataInsert(store_id, order, orderDataObj, cancelledAt);
    if (orderId) {
      orderAddressData(storeDetails.id, orderId, order);
     await  orderItemsData(storeDetails.id, orderId, order);
      if (order.fulfillments.length > 0) {
       await  addFulfillmentDetails(storeDetails.id, orderId, order);
      }
    }
  } catch (error) {
    console.log(error);
  }
}

const orderDataInsert = async (store_id, order, orderDataObj, cancelledAt) => {
  try {
    let orderId;
    const createDate = order.created_at ? new Date(order.created_at).toISOString().slice(0, 19).replace("T", " ") : null;
    const updateDate = order.updated_at ? new Date(order.updated_at).toISOString().slice(0, 19).replace("T", " ") : null;

    orderDataObj.order_created_at = createDate;
    orderDataObj.order_updated_at = updateDate;
    orderDataObj.order_cancelled_at = cancelledAt;

    const existingOrder = await db.Order.findOne({ where: { store_id, order_id: orderDataObj.order_id } });

    if (existingOrder) {
      orderId = existingOrder.id;
      orderDataObj.updated_at = updateDate;

      await  db.Order.update(orderDataObj, { where: { store_id, order_id: orderDataObj.order_id } });

      return orderId;
    } else {
      const newOrder = await  db.Order.create({
        store_id,
        order_id: orderDataObj.order_id,
        order_name: orderDataObj.order_name,
        order_created_at: createDate,
        order_updated_at: updateDate,
        order_cancelled_at: cancelledAt,
        customer_email: orderDataObj.customer_email,
        customer_id: orderDataObj.customer_id,
        price: orderDataObj.price,
        fulfillment_status: orderDataObj.fulfillment_status ? orderDataObj.fulfillment_status.toUpperCase() : "UNFULFILLED",
        financial_status: orderDataObj.financial_status,
        gateway: orderDataObj.gateway,
        discount: orderDataObj.discount,
        is_cep_order: orderDataObj.is_cep_order,
        created_at: createDate,
        updated_at: updateDate,
      });

      orderId = newOrder.id;
      return orderId;
    }
  } catch (error) {
    console.log("error inside orderDataInsert", error);
    return false;
  }
};

const insertOrderIntoUsageCharge = async (store_id, selected_plan_id, order) => {
  try {
    let current_plan;
    if (selected_plan_id) {
      current_plan = await  db.PricingPlan.findOne({ where: { id: selected_plan_id } });
    }
    let upsellPercent = current_plan ? current_plan.upsell_percentage || 2 : 2;
    let chargebleAmount = (Number(order.total_price) * Number(upsellPercent)) / 100;
    await  db.usageLogs.create({
      store_id,
      order_id: order.id,
      charge: chargebleAmount,
    });

    if (current_plan) {
      let current_date = moment().format("YYYY-MM-DD");
      let orderCountStartDate;
      let periouseCount = 0;

      const application_charge = await db.ApplicationCharges.findOne({ where: { store_id } });
      if (application_charge) {
        orderCountStartDate = application_charge.order_count_from;
        periouseCount = application_charge.order_count;
        if (orderCountStartDate && moment(current_date).diff(moment(orderCountStartDate), "days") > 30) {
          while (moment(current_date).diff(moment(orderCountStartDate), "days") > 30) {
            orderCountStartDate = moment(orderCountStartDate).add(30, "days").format("YYYY-MM-DD");
          }
          await db.ApplicationCharges.update(
            {
              order_count_from: orderCountStartDate,
              order_count: 1,
            },
            { where: { store_id } }
          );
        } else {
          await db.ApplicationCharges.update(
            {
              order_count: periouseCount + 1,
            },
            { where: { store_id } }
          );
        }
      }
    }
  } catch (err) {
    console.log("error", `order not count in usagecharge ID:${order.id}`, err);
  }
};

async function addFulfillmentDetails(store_id, order_id, order) {
    try {
        const customer_id = order.customer.id;
        const order_name = order.name;
        const createDate = order.created_at ? new Date(order.created_at).toISOString().slice(0, 19).replace("T", " ") : null;
        const updateDate = order.updated_at ? new Date(order.updated_at).toISOString().slice(0, 19).replace("T", " ") : null;

        const lineItemResult = await db.OrderItems.findAll({ where: { store_id, order_id } });

        let dataObj = {};
        let notReviewedItems = [];
        if (lineItemResult.length > 0) {
            for (const ele of order.fulfillments) {
                const fulfill_line_items = ele.line_items;
                for (const fulfill_item of fulfill_line_items) {
                    for (const line_item of lineItemResult) {
                        if (fulfill_item.id == line_item.line_item_id) {
                            if (line_item.shipment_status != "delivered") {
                                dataObj.shipment_status = ele.shipment_status;
                                if (ele.shipment_status == "delivered") {
                                    dataObj.delivery_date = updateDate;
                                }
                            }
                            if (fulfill_item.fulfillment_status == "fulfilled") {
                                dataObj.fulfillment_date = updateDate;
                            }
                            if (Object.keys(dataObj).length > 0) {
                                await updateLineItemReviewStatus(store_id, order_id, line_item, dataObj);
                            }
                            await insertFulfillment(store_id, order_id, fulfill_item, createDate, updateDate, line_item.id);
                        }
                    }
                }
            }
        }
    } catch (error) {
        console.log("console in catch of addFulfillmentDetails", error);
    }
}

const insertFulfillment = async (storeId, order_id, fulfill_item, createDate, updateDate, line_item_id, ele) => {
  try {
    const existingFulfillment = await db.OrderFulfillments.findOne({
      where: { store_id: storeId, order_id: order_id, line_item_id: line_item_id, fulfillment_id: ele.id },
    });

    if (existingFulfillment) {
      await db.OrderFulfillments.update(
        {
          store_id: storeId,
          order_id: order_id,
          line_item_id: line_item_id,
          fulfillment_id: ele.id,
          location_id: ele.location_id,
          fulfillable_quantity: fulfill_item.fulfillable_quantity,
          shipment_status: ele.shipment_status,
          tracking_number: ele.tracking_number,
          tracking_company: ele.tracking_company,
          tracking_url: ele.tracking_url,
          updated_at: updateDate,
        },
        {
          where: { store_id: storeId, order_id: order_id, line_item_id: line_item_id, fulfillment_id: ele.id },
        }
      );
    } else {
      await db.OrderFulfillments.create({
        store_id: storeId,
        order_id: order_id,
        line_item_id: line_item_id,
        fulfillment_id: ele.id,
        location_id: ele.location_id,
        fulfillable_quantity: fulfill_item.fulfillable_quantity,
        shipment_status: ele.shipment_status,
        tracking_number: ele.tracking_number,
        tracking_company: ele.tracking_company,
        tracking_url: ele.tracking_url,
        created_at: createDate,
        updated_at: updateDate,
      });
    }
    return true;
  } catch (error) {
    console.log("error", error);
    return false;
  }
};

const updateLineItemReviewStatus = async (storeId, order_id, line_item, dataObj) => {
  try {
    await db.OrderItems.update(dataObj, {
      where: { store_id: storeId, order_id: order_id, id: line_item.id },
    });
  } catch (error) {
    console.log("Error updating line item review status:", error);
  }
};

const creditRule = async (store, order, customer_id) => {
  try {
    const totalAmount = parseInt(order.total_price);
    let appliedRule;
    let applicableRules = [];

    const resp = await db.CreditRules.findAll({
      where: { store_id: store.id, is_active: "1" },
    });

    for (let element of resp) {
      let ruleType = element.rule_type;
      if (ruleType == "amount") {
        let amount = parseInt(element.value);
        if (totalAmount >= amount) {
          applicableRules.push(element);
        }
      }
      if (ruleType == "quantity") {
        let quantity = element.value;
        let quantityRuleData = await creditRuleCheck(store, customer_id);
        if (quantityRuleData && quantity == quantityRuleData.customer_order_count) {
          applicableRules.push(element);
        }
      }
    }

    if (applicableRules.length) {
      appliedRule = applicableRules.sort((a, b) => parseInt(b.point) - parseInt(a.point))[0];
      await creditLogsInsert(customer_id, appliedRule, "credit", store);
    }
  } catch (error) {
    console.log(error);
  }
};

const creditRuleCheck = async (store, customer_id) => {
  try {
    const response = await  db.Order.count({
      where: { store_id: store.id, customer_id: customer_id },
    });

    if (response !== null) {
      return { customer_order_count: response };
    } else {
      return null;
    }
  } catch (error) {
    console.log("error", error);
    return null;
  }
};



const orderAddressData = async (store_id, order_id, order) => {
  try {
    if (order.shipping_address) {
      const shippingAddress = await addressObj(store_id, order_id, order.shipping_address, "shipping");
      await saveAddress(store_id, order_id, shippingAddress, "shipping");
    }
    if (order.billing_address) {
      const billingAddress = await addressObj(store_id, order_id, order.billing_address, "billing");
      await saveAddress(store_id, order_id, billingAddress, "billing");
    }
    return true;
  } catch (error) {
    console.log(error);
  }
};

const saveAddress = async (store_id, order_id, addressObject, type) => {
  try {
    const date = new Date().toISOString().slice(0, 19).replace("T", " ");
    const existingOrderAddress = await db.OrderAddress.findOne({ where: { store_id, order_id, address_type: type } });
    if (existingOrderAddress) {
      addressObject.updated_at = date;
      await db.OrderAddress.update(addressObject, { where: { store_id, order_id, address_type: type } });
    } else {
      await db.OrderAddress.create({
        store_id: addressObject.store_id,
        order_id: addressObject.order_id,
        address_type: addressObject.address_type,
        address1: addressObject.address1,
        address2: addressObject.address2,
        city: addressObject.city,
        country: addressObject.country,
        first_name: addressObject.first_name,
        last_name: addressObject.last_name,
        phone: addressObject.phone,
        province: addressObject.province,
        province_code: addressObject.province_code,
        country_code: addressObject.country_code,
        zip_code: addressObject.zip_code,
        created_at: date,
        updated_at: date,
      });
    }
  } catch (error) {
    console.log(error);
  }
};

let addressObj = async (store_id, order_id, object, type) => {
  try {
    let addressObj = {
      store_id: store_id,
      order_id: order_id,
      address_type: type,
      address1: object.address1,
      address2: object.address2,
      city: object.city,
      country: object.country,
      first_name: object.first_name,
      last_name: object.last_name,
      phone: object.phone,
      province: object.province,
      province_code: object.province_code,
      country_code: object.country_code,
      zip_code: object.zip,
    };
    return addressObj;
  } catch (error) {
    console.log(error);
  }
};

const orderItemsData = async (store_id, order_id, order) => {
  try {
    for (let lineItems of order.line_items) {
      const title = lineItems.title ? mysql_real_escape_string(lineItems.title) : null;
      const variantTitle = lineItems.variant_title ? mysql_real_escape_string(lineItems.variant_title) : null;
      let dataObj = {
        store_id: store_id,
        order_id: order_id,
        line_item_id: lineItems.id,
        product_id: lineItems.product_id,
        variant_id: lineItems.variant_id,
        product_title: title,
        variant_title: variantTitle,
        quantity: lineItems.quantity,
        price: lineItems.price,
        sku: lineItems.sku,
        item_discount_amount: lineItems.total_discount,
        fulfillment_status: lineItems.fulfillment_status ? lineItems.fulfillment_status : "unfulfilled",
      };
      const createDate = order.created_at ? new Date(order.created_at).toISOString().slice(0, 19).replace("T", " ") : null;
      const updateDate = order.updated_at ? new Date(order.updated_at).toISOString().slice(0, 19).replace("T", " ") : null;

      const existingOrderItem = await db.OrderItems.findOne({ where: { store_id, order_id: dataObj.order_id, line_item_id: dataObj.line_item_id } });


      if (existingOrderItem) {
        dataObj.updated_at = updateDate;
        await db.OrderItems.update(dataObj, { where: { store_id, order_id: dataObj.order_id, line_item_id: lineItems.id } });
      } else {
        await db.OrderItems.create({
          store_id: store_id,
          order_id: dataObj.order_id,
          line_item_id: dataObj.line_item_id,
          product_id: dataObj.product_id,
          variant_id: dataObj.variant_id,
          product_title: dataObj.product_title,
          variant_title: dataObj.variant_title,
          quantity: dataObj.quantity,
          fulfillment_status: dataObj.fulfillment_status ? dataObj.fulfillment_status : "unfulfilled",
          price: dataObj.price,
          sku: dataObj.sku,
          item_discount_amount: dataObj.item_discount_amount,
          created_at: createDate,
          updated_at: updateDate,
        });
      }
    }
  } catch (error) {
    console.log("console inise catch of orderItemsData", error);
    throw error; // Rethrow the error to propagate it further if needed
  }
};

function mysql_real_escape_string(str) {
  return str.replace(/[\0\x08\x09\x1a\n\r"'\\\%]/g, function (char) {
    switch (char) {
      case "\0":
        return "\\0";
      case "\x08":
        return "\\b";
      case "\x09":
        return "\\t";
      case "\x1a":
        return "\\z";
      case "\n":
        return "\\n";
      case "\r":
        return "\\r";
      case '"':
      case "'":
      case "\\":
      case "%":
        return "\\" + char;
    }
  });
}
export async function creditLogsInsert(customer_id, element, type, store) {
  try {
    let expiryDate = null;
    const customer = await db.Customers.findOne({ where: { store_id: store.id, customer_id } });
    if (customer) {
      if (customer.is_credit != "1") {
        await db.Customers.update({ is_credit: "1" }, { where: { store_id: store.id, customer_id } });
      }
      if (element.expiry_days && element.expiry_days > 0) {
        const currentDate = new Date();
        const newDate = currentDate.setDate(currentDate.getDate() + parseInt(element.expiry_days));
        expiryDate = moment(new Date(newDate)).format("YYYY-MM-DD");
      }
      const creditLog = await db.CreditLogs.create({
        store_id: store.id,
        customer_credit_id: customer.id,
        customer_email: customer.customer_email,
        credit: element.point,
        available: element.point,
        is_expired: "0",
        expiry_date: expiryDate,
        action_type: "credit",
        comment: element.comment,
      });
      if (creditLog && type === "credit") {
        const object = {
          store_name: store.username,
          store_domain: store.domain,
          customer_email: customer.customer_email,
          first_name: customer.first_name,
          credit_point: element.point,
          credit_value: element.value ? element.value : null,
          credit_expiry_days: parseInt(element.expiry_days),
          credit_worth: `${store.currency_format}${store.credit_worth || 0.25}`,
          credit_type: element.rule_type,
          credit_comment: element.comment,
          id: creditLog.id,
        };
        // Uncomment the code below to send a credit mail using Lambda function
        // const data = {
        //   action: "send_credit_mail",
        //   NODE_ENV: NODE_ENV,
        //   store_id: store.id,
        //   body: object
        // };
        // await lambdaCall(data);
      }
    }
  } catch (error) {
    console.log(error);
  }
}
