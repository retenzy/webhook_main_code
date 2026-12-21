import {dispatchQuickReplyEvent} from "./helper/quickReply.helper.js"
import moment from 'moment';
import createDiscountCode from './Discountmaker.js';
// import { chechNotify, lambdaCall } from "./helper";
import db from './models/index.js';
import { updateTheSRorder } from './shiprocketTransaction.js';
import {
  checkEmailLimit,
  sendEventToKlaviyo,
  sendEventToMailchimp,
  sendEventToOmnisend,
  getMailSettings,
  getReferralSetting,
} from './helper/helper_functions.js';
import { httpResponse } from './httpResponse.js';
import {
  getProductsHtml,
  sendgridSendDynamicMail,
} from './controller/sendMail.js';
import addOrAssignMembership from './membership.js';
import {
  memberPointProgram,
  applyMembershipPoints,
} from './membershipPointProgram.js';
import vipCustomerEligibilityCheckerAndUpdater from './vipTierCreaditAndSendMail.js';





export async function shopifyOrderItem(
  topic,
  order,
  storeDetails,
  selected_plan_id
) {
  try {
    const customerId = order.customer.id;
    const store_id = storeDetails.id;
    let isCepOrder = order.tags?.includes('CEP_ORDER'); // CEP_ORDER indicates a special type of order (e.g., shipping method)
    let isRewardUsed =
      order.payment_gateway_names?.includes('Retenzy') ||
      order.tags?.includes('Retenzy');
    let discount_source = null;
    const discountArray = order.discount_applications
      .filter((ele) => ele.code)
      .map((ele) => `${ele.code}`);

    const referralSetting = await getReferralSetting(store_id);

    if (discountArray.length) {
      const creditRedemptions = await db.CreditRedemption.findAll({
        where: {
          store_id: store_id,
          customer_id: customerId,
          discount_code: discountArray,
        },
      });

      // console.log(topic, order.fulfillment_status, referralSetting, "this is test for my patience");
      console.log('credit-redempyion', creditRedemptions);
      if (creditRedemptions.length > 0) {
        isRewardUsed = true;
        const hasReferralCoupon = creditRedemptions.some(
          (cr) => cr.coupon_medium === 'referral'
        );
        console.log('HAS-REFFERRALCOUPON ==>', hasReferralCoupon);
        if (hasReferralCoupon) {
          discount_source = 'referral'; // ✅ hardcode 'referral'
        }

        await db.CreditRedemption.update(
          { is_redeemed: '1' },
          {
            where: {
              store_id: store_id,
              customer_id: customerId,
              discount_code: discountArray,
            },
          }
        );

        // Unified referral handling
        if (
          topic === 'orders/create' &&
          (referralSetting === 'purchase' || referralSetting === null)
        ) {
          await handleReferralReward(store_id, storeDetails, customerId);
        }

        if (
          topic === 'orders/updated' &&
          order.fulfillment_status === 'fulfilled' &&
          referralSetting === 'fulfillment'
        ) {
          await handleReferralReward(store_id, storeDetails, customerId);
        }
      }
    }

    const orderDataObj = {
      store_id: store_id,
      order_id: order.id,
      order_name: order.name,
      customer_email: order.customer?.email || null,
      customer_id: customerId,
      price: order.total_price,
      fulfillment_status:
        order.fulfillment_status?.toUpperCase() || 'UNFULFILLED',
      financial_status: order.financial_status?.toUpperCase() || null,
      gateway: order.gateway,
      discount: order.total_discounts,
      is_cep_order: isRewardUsed ? '2' : isCepOrder ? '1' : '0',
      discount_source: discount_source || null,
    };

    // console.log("orderDataObj ==> ", orderDataObj)

    const cancelledAt = order.cancelled_at
      ? new Date(order.cancelled_at)
        .toISOString()
        .slice(0, 19)
        .replace('T', ' ')
      : null;

    if (topic === 'orders/create') {
      await insertOrderIntoUsageCharge(store_id, selected_plan_id, order);
      await creditRule(storeDetails, order, customerId);
      if (
        order.payment_gateway_names?.includes('Retenzy') ||
        order.tags?.includes('Retenzy')
      ) {

        // Calculate how much discount was used
        redeemPointForGokwik(order, storeDetails);
      }

      if (
        order.payment_gateway_names?.includes('RENTENZY') ||
        order.tags?.includes('RETENZY')
      ) {
        console.log("checking tags for shiprocker ==>", order.tags)
        console.log("checking payment gateway name for shiprocket ==>", order.payment_gateway_names)


        //this code create the transaction from the retenzy side for the given order

        await updateTheSRorder(order.id, store_id)
        
        await redeemPointForShipRocket(order, storeDetails)

      }
      for (const item of order.line_items) {
        // console.log("Product Name:", item);
        const info = await addOrAssignMembership(
          storeDetails,
          item.product_id,
          customerId,
          store_id
        );
      }
    }

    let creditObject = {};

    if (
      orderDataObj.financial_status === 'REFUNDED' ||
      (cancelledAt && orderDataObj.financial_status === 'PAID')
    ) {
      for (const data of order.discount_applications) {
        if (data.title === 'CustomerFlo Credit') {
          creditObject.point = Number(data.value) / 0.25;
          creditObject.rule_type = 'refund';
          creditObject.comment = `On behalf of ${order.name} order refund`;
          await creditLogsInsert(
            customerId,
            creditObject,
            'refund',
            storeDetails,
            order
          );
        }
      }
    }

    const orderId = await orderDataInsert(
      store_id,
      order,
      orderDataObj,
      cancelledAt
    );

    if (orderId) {
      await Promise.all([
        orderAddressData(store_id, orderId, order),
        orderItemsData(store_id, orderId, order),
        order.fulfillments.length > 0
          ? addFulfillmentDetails(
            store_id,
            orderId,
            order,
            storeDetails,
            referralSetting
          )
          : Promise.resolve(),
      ]);
    }
  } catch (error) {
    console.error('Error in shopifyOrderItem', error);
  }
}

// Helper function for referral reward
async function handleReferralReward(store_id, storeDetails, customerId) {
  const isReferral = await db.Referral.findOne({
    where: { store_id: store_id, referral_receiver_id: customerId },
  });

  if (isReferral && !isReferral.referrer_rewarded) {
    const redeemRule = await db.RedeemRules.findOne({
      // where: { is_referring_user: true, store_id: storeDetails.id },
      where: { target_source: 'referral_sender', store_id: storeDetails.id },
    });

    if (redeemRule) {
      const customer = await db.Customers.findOne({
        where: {
          store_id: storeDetails.id,
          customer_id: isReferral.referral_sender_id,
        },
      });

      if (customer) {
        const coupon = await createDiscountCode(
          storeDetails,
          customer,
          redeemRule
        );
        // console.log('Referral discount code created for:', customer.customer_email, coupon);

        await db.Referral.update(
          { referrer_rewarded: true },
          { where: { id: isReferral.id } }
        );
      }
    }
  }
}

const orderDataInsert = async (store_id, order, orderDataObj, cancelledAt) => {
  try {
    const createDate = order.created_at
      ? new Date(order.created_at).toISOString().slice(0, 19).replace('T', ' ')
      : null;
    const updateDate = order.updated_at
      ? new Date(order.updated_at).toISOString().slice(0, 19).replace('T', ' ')
      : null;

    orderDataObj.order_created_at = createDate;
    orderDataObj.order_updated_at = updateDate;
    orderDataObj.order_cancelled_at = cancelledAt;

    // find if order already exists
    const existingOrder = await db.Order.findOne({
      where: {
        store_id: store_id,
        order_id: orderDataObj.order_id,
      },
    });

    // Update or create order record
    let orderId;
    if (existingOrder) {
      orderDataObj.updated_at = updateDate;
      await db.Order.update(orderDataObj, {
        where: { store_id: store_id, order_id: orderDataObj.order_id },
      });
      orderId = existingOrder.id;
    } else {
      const newOrder = await db.Order.create({
        ...orderDataObj,
        created_at: createDate,
        updated_at: updateDate,
      });
      // console.log("newOrder", newOrder);
      orderId = newOrder.id;
    }

    // 💥 Handle credit log reversal if order is cancelled
    if (cancelledAt) {
      const existingCreditLogs = await db.CreditLogs.findAll({
        where: {
          store_id,
          order_id: orderDataObj.order_id,
          action_type: 'credit',
        },
      });

      if (existingCreditLogs && existingCreditLogs.length > 0) {
        for (const creditLog of existingCreditLogs) {
          await db.CreditLogs.create({
            store_id,
            customer_credit_id: creditLog.customer_credit_id,
            customer_email: creditLog.customer_email,
            credit: -Math.abs(creditLog.credit),
            available: -Math.abs(creditLog.credit),
            is_expired: '0',
            expiry_date: creditLog.expiry_date,
            action_type: 'order_cancelled',
            comment: 'Credit reversed due to order cancellation',
            order_id: orderDataObj.order_id,
          });
        }

        // console.log(
        //   `Reversed ${existingCreditLogs.length} credit log(s) for cancelled order ${orderDataObj.order_id}`
        // );
      } else {
        console.warn(
          `No existing credit logs found for order ${orderDataObj.order_id}`
        );
      }
    }

    return orderId;
  } catch (error) {
    console.error('Error inside orderDataInsert', error);
    return false;
  }
};

/////////

const insertOrderIntoUsageCharge = async (
  store_id,
  selected_plan_id,
  order
) => {
  try {
    let current_plan = null;

    // Fetch the pricing plan if a plan is selected
    if (selected_plan_id) {
      current_plan = await db.PricingPlan.findByPk(selected_plan_id);
    }

    if (current_plan) {
      // Fetch the threshold and charge rate directly from the pricing plan
      const { orders, charge_per_100_orders } = current_plan;
      // console.log(
      //   "orders, charge_per_100_orders:",
      //   orders,
      //   charge_per_100_orders
      // );

      const current_date = moment().format('YYYY-MM-DD');
      // console.log("current_date", current_date);

      // Fetch the ApplicationCharges record for the store
      const applicationCharge = await db.ApplicationCharges.findOne({
        where: { store_id: store_id },
      });
      // console.log("applicationCharge:", applicationCharge);

      if (applicationCharge) {
        let { priceplan_billing_on, order_count } = applicationCharge;
        // console.log(
        //   "priceplan_billing_on, order_count:",
        //   priceplan_billing_on,
        //   order_count
        // );

        // Check if the current date is past the next billing date (priceplan_billing_on)
        if (
          priceplan_billing_on &&
          moment(current_date).isAfter(moment(priceplan_billing_on))
        ) {
          // console.log("New billing period detected");

          // Set the billed_on date to the current date
          const new_billed_on = current_date;

          // Set the next billing date to 30 days from today
          const new_priceplan_billing_on = moment(current_date)
            .add(30, 'days')
            .format('YYYY-MM-DD');

          // Reset the order count for the new billing period
          await db.ApplicationCharges.update(
            {
              billed_on: new_billed_on,
              priceplan_billing_on: new_priceplan_billing_on,
              order_count: 1,
            },
            { where: { store_id: store_id } }
          );

          // console.log(
          //   `Billing cycle updated for store ${store_id}: Next billing date is ${new_priceplan_billing_on}`
          // );
        } else {
          // console.log("Within current billing period");

          // Increment the order count for the current billing period
          await db.ApplicationCharges.update(
            { order_count: order_count + 1 },
            { where: { store_id: store_id } }
          );
        }

        // Check if the updated order count exceeds the threshold for the current plan
        if (order_count > orders) {
          // Calculate the number of chargeable orders beyond the threshold
          const chargeableOrders = order_count - orders;
          // console.log("chargeableOrders:", chargeableOrders);

          // Calculate the number of 5-order blocks beyond the threshold
          const chargeableBlocks = Math.floor(chargeableOrders / 5);
          // console.log("chargeableBlocks", chargeableBlocks);

          // Ensure charges are applied only if at least one block of 5 orders is completed
          if (chargeableBlocks >= 1) {
            // Calculate the total charge based on charge per 100 orders
            const chargeableAmount = chargeableBlocks * charge_per_100_orders;
            // console.log("chargeableAmount", chargeableAmount);

            // Log the charge to usageLogs
            await db.usageLogs.create({
              store_id: store_id,
              order_id: order.id,
              charge: chargeableAmount,
            });
          } else {
            // No charges applied if less than one block of 5 orders is completed
            // console.log(
            //   `Not enough chargeable orders to apply charges. Only ${chargeableOrders} orders beyond the threshold.`
            // );
          }
        } else {
          // If the order count is below the threshold, no charge is applied
          // console.log(
          //   `Order count (${order_count}) is below the threshold (${orders}), no charge.`
          // );
        }
      }
    }
  } catch (error) {
    console.error('Error in insertOrderIntoUsageCharge', error);
  }
};

const insertEmailLogs = async (
  store_id,
  email_type,
  sent_type,
  email_sent_date,
  message,
  email_client = 'Retenzy',
  email_message_id = null
) => {
  try {
    // console.log("inside insert emaillogs");
    const emailLogRes = await db.EmailLogs.create({
      store_id,
      email_type,
      sent_type,
      email_sent_date,
      message,
      email_client,
      email_message_id,
    });
    // console.log("email log response:", emailLogRes);
  } catch (error) {
    console.log('Error in insertemailLogs', error);
  }
};

const addFulfillmentDetails = async (
  store_id,
  order_id,
  order,
  store,
  referralSetting
) => {
  try {
    console.log('inside the addFulfillmentDetails what is the store', store);
    const customer_id = order.customer.id;
    const order_name = order.name;

    const createDate = order.created_at
      ? new Date(order.created_at).toISOString().slice(0, 19).replace('T', ' ')
      : null;
    const updateDate = order.updated_at
      ? new Date(order.updated_at).toISOString().slice(0, 19).replace('T', ' ')
      : null;

    // Fetch order line items
    const lineItems = await db.OrderItems.findAll({
      where: { store_id, order_id },
    });

    // Fetch email timing setting
    let emailSendTiming = await db.ReviewSetting.findOne({
      where: { store_id, key: 'review_request_email_timing' },
    });

    if (emailSendTiming) {
      emailSendTiming = emailSendTiming.value
        ? JSON.parse(emailSendTiming.value)
        : null;
    }

    const notReviewedItems = [];

    if (lineItems.length > 0) {
      for (const fulfillment of order.fulfillments) {
        for (const fulfill_item of fulfillment.line_items) {
          for (const line_item of lineItems) {
            if (fulfill_item.id === line_item.line_item_id) {
              // Handle membership
              try {
                await addOrAssignMembership(
                  line_item.product_id,
                  customer_id,
                  store_id
                );
              } catch (err) {
                console.error('Membership check failed:', err.message);
              }

              const dataObj = {};

              // Update shipment status
              if (line_item.shipment_status !== 'delivered') {
                dataObj.shipment_status = fulfillment.shipment_status;

                if (fulfillment.shipment_status === 'delivered') {
                  dataObj.delivery_date = fulfillment.updated_at
                    ? new Date(fulfillment.updated_at)
                      .toISOString()
                      .slice(0, 19)
                      .replace('T', ' ')
                    : null;
                }
              }

              // 🔹 Referral logic — give coupon on fulfillment

              // 🔹 Fulfillment update
              if (
                line_item.fulfillment_status !== 'fulfilled' &&
                fulfill_item.fulfillment_status === 'fulfilled'
              ) {
                // console.log(
                //   "Order fulfillment status:",
                //   order.fulfillment_status
                // );

                dataObj.fulfillment_date = fulfillment.updated_at
                  ? new Date(fulfillment.updated_at)
                    .toISOString()
                    .slice(0, 19)
                    .replace('T', ' ')
                  : null;
              }

              // 🔹 Review email logic
              if (
                store?.email_enable === '1' &&
                emailSendTiming &&
                emailSendTiming.emailTiming === '0' &&
                line_item.review_status === '0'
              ) {
                let tempCheck = false;

                if (
                  emailSendTiming.orderStatus === 'delivered' &&
                  fulfillment.shipment_status === 'delivered'
                )
                  tempCheck = true;

                if (
                  emailSendTiming.orderStatus === 'fulfilled' &&
                  fulfill_item.fulfillment_status === 'fulfilled'
                )
                  tempCheck = true;

                if (tempCheck) {
                  notReviewedItems.push({
                    line_item_id: line_item.line_item_id,
                    product_id: line_item.product_id,
                    review_status: line_item.review_status,
                  });
                }
              }

              // 🔹 Update item and insert fulfillment
              if (Object.keys(dataObj).length > 0) {
                await updateLineItemReviewStatus(
                  store_id,
                  order_id,
                  line_item,
                  dataObj
                );
              }

              await insertFulfillment(
                store_id,
                order_id,
                fulfill_item,
                createDate,
                updateDate,
                line_item.id
              );
            }
          }
        }
      }

      // 🔹 Send review emails if needed
      if (notReviewedItems.length > 0) {
        const productIds = notReviewedItems.map((ele) => ele.product_id);

        const productsData = await db.Products.findAll({
          where: { store_id, product_id: productIds },
          attributes: ['id', 'title', 'product_id', 'handle', 'description'],
          include: [
            { model: db.ProductImages, attributes: ['image_url'], limit: 1 },
          ],
        });

        const productArray = productsData.map((product) => ({
          title: product.title,
          image_url: product.product_images[0]?.image_url || null,
          product_url: `https://${store.domain}/products/${product.handle}`,
          handle: product.handle,
        }));

        const customerResponse = await db.Customers.findOne({
          where: { store_id: store.id, customer_id },
        });

        const mailObject = {
          store,
          customer: customerResponse,
          type: 'review_request',
          products: productArray,
          order: { name: order_name },
          customArgs: {
            email_type: 'review_request',
            campaign_name: 'review_campaign',
          },
          category: [store?.username],
        };

        const isLimitReached = await checkEmailLimit(store);
        const mailSettings = await getMailSettings(
          'ReviewRequestEmails.ReviewRequest',
          store.id
        );

        // console.log("mailSettings", mailSettings);

        let isMailSent = null;

        if (mailSettings) {
          // Send mail based on provider
          if (
            store.email_notification === 'retenzy' ||
            store.email_notification === 'sendgrid'
          ) {
            mailObject.products = getProductsHtml(mailObject);
            isMailSent = await sendgridSendDynamicMail(mailObject);
            // console.log("isMailSent", isMailSent);
          }

          const eventData = {
            name: `Retenzy-${mailObject.type}`,
            email: mailObject.customer.customer_email,
            properties: {
              first_name: mailObject.customer.first_name,
              last_name: mailObject.customer.last_name,
              products: mailObject.products,
              order_name: mailObject.order.name,
            },
          };

          if (store.email_notification === 'klaviyo')
            isMailSent = await sendEventToKlaviyo(store.id, eventData);
          if (store.email_notification === 'omnisend')
            isMailSent = await sendEventToOmnisend(store.id, eventData);
          if (store.email_notification === 'mailchimp')
            isMailSent = await sendEventToMailchimp(store.id, eventData);

       

          const lineItemIds = notReviewedItems.map((ele) => ele.line_item_id);

          await db.OrderItems.update(
            {
              review_status: '1',
              review_date: new Date(),
              email_sent_date: new Date(),
            },
            { where: { line_item_id: lineItemIds } }
          );

          if (isMailSent?.status) {
            await insertEmailLogs(
              store_id,
              'review',
              'auto',
              new Date(),
              `Send by merchant lambda - auto | order: ${order_name} | customer: ${customerResponse.customer_email}`,
              isMailSent?.email_client,
              isMailSent?.message_id
            );
          }
        }
      }
    }
  } catch (error) {
    console.error('Error in addFulfillmentDetails', error);
  }
};

//addFulfillmentDetails Function end
const insertFulfillment = async (
  storeId,
  order_id,
  fulfill_item,
  createDate,
  updateDate,
  line_item_id
) => {
  try {
    const existingFulfillment = await db.OrderFulfillments.findOne({
      where: {
        store_id: storeId,
        order_id: order_id,
        line_item_id: line_item_id,
        fulfillment_id: fulfill_item.id,
      },
    });

    if (existingFulfillment) {
      const updatedFulfillment = {
        store_id: storeId,
        order_id: order_id,
        line_item_id: line_item_id,
        fulfillment_id: fulfill_item.id,
        location_id: fulfill_item.location_id,
        fulfillable_quantity: fulfill_item.fulfillable_quantity,
        shipment_status: fulfill_item.shipment_status,
        tracking_number: fulfill_item.tracking_number,
        tracking_company: fulfill_item.tracking_company,
        tracking_url: fulfill_item.tracking_url,
        updated_at: updateDate,
      };

      await db.OrderFulfillments.update(updatedFulfillment, {
        where: {
          store_id: storeId,
          order_id: order_id,
          line_item_id: line_item_id,
          fulfillment_id: fulfill_item.id,
        },
      });
    } else {
      await db.OrderFulfillments.create({
        store_id: storeId,
        order_id: order_id,
        line_item_id: line_item_id,
        fulfillment_id: fulfill_item.id,
        location_id: fulfill_item.location_id,
        fulfillable_quantity: fulfill_item.fulfillable_quantity,
        shipment_status: fulfill_item.shipment_status,
        tracking_number: fulfill_item.tracking_number,
        tracking_company: fulfill_item.tracking_company,
        tracking_url: fulfill_item.tracking_url,
        created_at: createDate,
        updated_at: updateDate,
      });
    }
  } catch (error) {
    console.error('Error in insertFulfillment', error);
  }
};

const updateLineItemReviewStatus = async (
  storeId,
  order_id,
  line_item,
  dataObj
) => {
  try {
    await db.OrderItems.update(dataObj, {
      where: {
        store_id: storeId,
        order_id: order_id,
        id: line_item.id,
      },
    });
  } catch (error) {
    console.error('Error in updateLineItemReviewStatus', error);
  }
};

const creditRule = async (store, order, customer_id) => {
  try {
    const totalAmount = Math.round(order.total_price);
    const applicableRules = [];

    const creditRules = await db.CreditRules.findAll({
      where: {
        store_id: store.id,
        is_active: '1',
      },
    });

    const memberResult = await memberPointProgram({
      storeID: store.id,
      customerId: customer_id,
    });

    for (let element of creditRules) {
      const ruleType = element.rule_type;
      // Delayed-delivery rules are granted by the cron, not at purchase.
      // Rules with no value set keep working exactly as today.
      const delivery = element.points_delivery || 'default_purchase';
      if (delivery !== 'default_purchase') continue;
      if (ruleType === 'amount') {
        const amount = parseInt(element.value);

        if (totalAmount >= amount) {
          const existingIndex = applicableRules.findIndex(
            (rule) => rule.rule_type === 'amount'
          );

          if (existingIndex !== -1) {
            const existingAmount = parseInt(
              applicableRules[existingIndex].value
            );

            if (amount > existingAmount) {
              // Apply membership points to current element before replacing
              element.point = applyMembershipPoints(
                element.point,
                memberResult
              );

              applicableRules[existingIndex] = element;
            }
          } else {
            // Apply membership points to new element
            element.point = applyMembershipPoints(element.point, memberResult);
            applicableRules.push(element);
          }
        }
      }

      if (ruleType == 'quantity') {
        const quantity = element.value;
        const quantityRuleData = await creditRuleCheck(store, customer_id);
        if (
          quantityRuleData &&
          quantity == quantityRuleData.customer_order_count
        ) {
          element.point = applyMembershipPoints(element.point, memberResult);

          console.log('Whant is the element quantity', element.point);
          applicableRules.push(element);
        }
      }

      if (ruleType === 'order') {
        const point = element.point;
        const valueObject = JSON.parse(element.value);

        // Condition for product or collections
        if (valueObject.applyCondition) {
          const ProductIdsInOrder = order.line_items.map((item) => ({
            id: item.product_id,
            price: parseFloat(item.price),
            quantity: item.quantity || 1,
          }));

          const ProductIdsInRule = valueObject.selectedProducts.map(Number);

          const selectedProducts = ProductIdsInOrder.filter((item) =>
            ProductIdsInRule.includes(item.id)
          );

          if (selectedProducts.length) {
            // For incremenatal
            if (!valueObject.fixed) {
              let totalPoints = 0;
              for (let item of selectedProducts) {
                totalPoints += item.price * item.quantity * point;
              }
              // isMember Logic
              element.point = applyMembershipPoints(
                Math.round(totalPoints),
                memberResult
              );
            }

            if (element.point) {
              applicableRules.push(element);
            }
          }
        } else {
          // No applyCondition - apply to whole order
          if (!valueObject.fixed) {
            element.point = applyMembershipPoints(
              Math.round(point * totalAmount),
              memberResult
            );

            console.log("this is point ",element.point)
          }
          if (element.point) {
            applicableRules.push(element);
          }
        }
      }
    }

    if (applicableRules.length) {
      for (const rule of applicableRules) {
        console.log("credit log inserted -------> storeid", store.id, " points are ", rule);
        const response = await creditLogsInsert(
          customer_id,
          rule,
          'credit',
          store,
          totalAmount,
          order
        );
        // console.log("Response for creditLogsInsert rule:", response);
      }
    }
  } catch (error) {
    console.error('Error in creditRule', error);
  }
};

const creditRuleCheck = async (store, customer_id) => {
  try {
    const response = await db.Order.count({
      where: {
        store_id: store.id,
        customer_id: customer_id,
      },
    });

    return { customer_order_count: response };
  } catch (error) {
    console.error('Error in creditRuleCheck', error);
    return null;
  }
};

// Function to format address data and save it
const orderAddressData = async (store_id, order_id, order) => {
  try {
    // console.log("Inside orderAddressData");

    if (order.shipping_address) {
      const shippingAddress = addressObj(
        store_id,
        order_id,
        order.shipping_address,
        'shipping'
      );
      saveAddress(store_id, order_id, shippingAddress, 'shipping');
    }
    if (order.billing_address) {
      const billingAddress = addressObj(
        store_id,
        order_id,
        order.billing_address,
        'billing'
      );
      saveAddress(store_id, order_id, billingAddress, 'billing');
    }
    return true;
  } catch (error) {
    console.error('Error in orderAddressData:', error);
    return false;
  }
};

// Function to save address data
const saveAddress = async (storeId, order_id, addressObject, type) => {
  try {
    const date = new Date().toISOString().slice(0, 19).replace('T', ' ');

    const existingAddress = await db.OrderAddress.findOne({
      where: {
        store_id: storeId,
        order_id: order_id,
        address_type: type,
      },
    });

    if (existingAddress) {
      addressObject.updated_at = date;
      await db.OrderAddress.update(addressObject, {
        where: {
          store_id: storeId,
          order_id: addressObject.order_id,
          address_type: type,
        },
      });
    } else {
      await db.OrderAddress.create({
        ...addressObject,
        created_at: date,
        updated_at: date,
      });
    }
  } catch (error) {
    console.error('Error in saveAddress:', error);
  }
};

// Function to format address object
const addressObj = (store_id, order_id, object, type) => {
  try {
    return {
      store_id,
      order_id,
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
  } catch (error) {
    console.error('Error in addressObj:', error);
  }
};

// Function to save order items data
const orderItemsData = async (store_id, order_id, order) => {
  try {
    // console.log("Inside orderItemsData");

    // Array to hold bulk data
    const itemsToUpsert = [];

    // Loop through line items to process data
    for (let lineItems of order.line_items) {
      const title = lineItems.title || null;
      const variantTitle = lineItems.variant_title || null;
      const dataObj = {
        store_id,
        order_id,
        line_item_id: lineItems.id,
        product_id: lineItems.product_id,
        variant_id: lineItems.variant_id,
        product_title: title,
        variant_title: variantTitle,
        quantity: lineItems.quantity,
        price: lineItems.price,
        sku: lineItems.sku,
        item_discount_amount: lineItems.total_discount,
        fulfillment_status: lineItems.fulfillment_status || 'unfulfilled',
        updated_at: order.updated_at
          ? new Date(order.updated_at)
            .toISOString()
            .slice(0, 19)
            .replace('T', ' ')
          : null,
        created_at: order.created_at
          ? new Date(order.created_at)
            .toISOString()
            .slice(0, 19)
            .replace('T', ' ')
          : null,
      };

      // Add the data object to the array for bulk upsert
      itemsToUpsert.push(dataObj);
    }

    // Perform bulk insert or update if duplicates found
    if (itemsToUpsert.length > 0) {
      await db.OrderItems.bulkCreate(itemsToUpsert, {
        updateOnDuplicate: [
          'product_title',
          'variant_title',
          'quantity',
          'price',
          'sku',
          'item_discount_amount',
          'fulfillment_status',
          'updated_at',
          'is_review',
          'review_received_date',
        ],
      });
      // console.log(`Upserted ${itemsToUpsert.length} order items.`);
    }
  } catch (error) {
    console.error('Error in orderItemsData:', error);
    throw error; // Rethrow the error to propagate it further if needed
  }
};

// Function to insert credit logs
export async function creditLogsInsert(
  customer_id,
  element,
  type,
  store,
  totalAmount,
  order
) {
  try {
    // Step 1: Fetch the customer details
    const customerResponse = await db.Customers.findOne({
      where: {
        store_id: store.id,
        customer_id: customer_id,
      },
    });

    // console.log("Test the customerResponse", customerResponse);

    if (!customerResponse) {
      // console.log("Customer not found");
      return 'Customer not found';
    }

    // Step 2: Check and update customer credit status
    if (customerResponse.is_credit != '1') {
      await db.Customers.update(
        { is_credit: '1' },
        { where: { store_id: store.id, customer_id: customer_id } }
      );
    } else {
      // console.log("Customer already has credit status.");
    }

    // Step 3: Calculate expiry date if applicable
    let expiryDate = null;
    if (element.expiry_days && element.expiry_days > 0) {
      const date = new Date();
      date.setDate(date.getDate() + parseInt(element.expiry_days));
      expiryDate = moment(date).format('YYYY-MM-DD');
    }
    // Step 4: Insert credit log entry
    // console.log("test order is reched or not ", order)
    const creditLog = await db.CreditLogs.create({
      store_id: store.id,
      customer_credit_id: customerResponse.id,
      customer_email: customerResponse.customer_email ? customerResponse.customer_email : customerResponse.phone ,
      credit: element.point,
      available: element.point,
      is_expired: '0',
      expiry_date: expiryDate,
      action_type: 'credit',
      comment: element.comment,
      order_id: order.id,
    });

    console.log("credit log inserted now checking for quick reply")

    let quickReply = await db.Integration.findOne({
      where:{store_id: store?.id, app: "quickreply", is_connected: 1}
    })

    console.log("quick reply check===============>", quickReply)
    if(quickReply && (customerResponse.phone === "+918056330387"|| customerResponse.phone === "+917620384967" 
      || customerResponse.phone === "+917053093049" || customerResponse.phone === "+917218087576")){


      dispatchQuickReplyEvent({
        store_id: store?.id,
        store: store,
        event: "order",
        customer: {
          id: customerResponse?.customer_id ,
          first_name: customerResponse?.first_name || customerResponse?.name || "User",
          last_name: customerResponse?.last_name,
          customer_email: customerResponse?.customer_email,
          phone: customerResponse?.phone
        },
        order: order || null,
        rule: element || null,
        extraData: {   }
      });

      console.log("this was hit in quick reply if statement ======================>")
    
    }
    vipCustomerEligibilityCheckerAndUpdater(store.id, customerResponse);
    // console.log("Test the creditLog", creditLog);
    // console.log("Credit log inserted successfully:", creditLog.credit);
    // console.log("Credit log inserted successfully:", creditLog);

    // Step 5: Handle email notification logic
    let isLimitReached = await checkEmailLimit(store);
    let mailSettings;

    if (element.rule_type === 'order') {
      mailSettings = await getMailSettings(
        'RewardEmailSetup.PlaceAnOrder',
        store.id
      );
      // console.log("Test the mailSettings", mailSettings);
    } else {
      mailSettings = await getMailSettings(
        'RewardEmailSetup.OrderMilestone',
        store.id
      );
      // console.log("Test the mailSettings", mailSettings);
    }

    // console.log("Test the isLimitReached", isLimitReached);  // getting false
    // Email Enable is now 1 so check this now

    if (!mailSettings) return httpResponse('Email is trun off');

    if (
      type == 'credit' &&
      (element.rule_type == 'amount' ||
        element.rule_type == 'quantity' ||
        element.rule_type == 'order') &&
      parseInt(store.email_enable) &&
      mailSettings
    ) {
      console.log("Preparing to send credit data====================================");

      const creditRule = {
        comment: element.comment,
        expiry_days: parseInt(element.expiry_days),
        point: element.point,
        value: element.value || null,
        rule_type: element.rule_type,
        store_id: store.id,
      };
      const mailObject = {
        store: store,
        customer: customerResponse,
        id: creditLog.id,
        rule: creditRule,
        type:
          element.rule_type == 'order'
            ? 'place_an_order_reward'
            : 'order_reward_earned',
        customArgs: {
          email_type:
            element.rule_type == 'order'
              ? 'place_an_order_reward'
              : `order_reward_earned`,
          campaign_name: 'reward_campaign',
        },
        category: [store?.username],
      };
      // console.log("Test the store data creditLogsInsert", store);
      // const data = {
      //   action: "send_credit_mail",
      //   NODE_ENV: process.env.NODE_ENV,
      //   store_id: store.id,
      //   body: mailObject,
      // };
      let response;
      if (
        store.email_notification == 'retenzy' ||
        store.email_notification == 'sendgrid'
      ) {
        // console.log("Test the hit");
        response = await sendgridSendDynamicMail(mailObject);
        // console.log("Test the response", response);


      } else {
        let eventData = {
          name: `Retenzy-${element.rule_type
            .trim()[0]
            .toUpperCase()}${element.rule_type.trim().slice(1)} Reward`,
          email: customerResponse.customer_email,
          properties: {
            rewardName: `${element.rule_type
              .trim()[0]
              .toUpperCase()}${element.rule_type.trim().slice(1)} Reward`,
            comment: element.comment,
            expiry_days:
              element.expiry_days == 0 ? 'never expire' : element.expiry_days,
            point: element.point,
            first_name: customerResponse.first_name,
            last_name: customerResponse.last_name,
          },
        };
        if (store.email_notification == 'klaviyo') {
          response = await sendEventToKlaviyo(store.id, eventData);
        }
        if (store.email_notification == 'omnisend') {
          response = await sendEventToOmnisend(store.id, eventData);
        }
        if (store.email_notification == 'mailchimp') {
          response = await sendEventToMailchimp(store.id, eventData);
        }

       
      }

      
      // console.log("Test the response creditLogsInsert", response);
      if (response?.status) {
        const result = await insertEmailLogs(
          store.id,
          'Reward',
          'auto',
          new Date(),
          `Credit recieved - auto | Customer: ${customerResponse.customer_email} | Recieved ${creditRule.point} for ${creditRule.rule_type}`,
          response?.email_client
        );
        // console.log("response?.status", result);
      }

      return httpResponse(response?.message);
      // await lambdaCall(data); // Assuming lambdaCall is defined elsewhere
      // console.log("Credit email sent successfully.");
      return true;
    } else {
      // console.log(
      //   "Email notification not enabled or email limit reached or rule type is not amount/quantity"
      // );
      const creditRule = {
        comment: element.comment,
        expiry_days: parseInt(element.expiry_days),
        point: element.point,
        value: element.value || null,
        rule_type: element.rule_type,
        store_id: store.id,
      };
      const mailObject = {
        store: store,
        customer: customerResponse,
        id: creditLog.id,
        rule: creditRule,
        type:
          element.rule_type == 'order'
            ? 'place_an_order_reward'
            : 'order_reward_earned',
        customArgs: {
          email_type:
            element.rule_type == 'order'
              ? 'place_an_order_reward'
              : `order_reward_earned`,
          campaign_name: 'reward_campaign',
        },
        category: [store?.username],
      };

      return 'Email notification not enabled or email limit reached or rule type is not amount/quantity';
    }
  } catch (error) {
    console.error('Error in creditLogsInsert:', error);
    return false;
  }
}

const redeemPointForGokwik = async (order, storeDetails) => {
  try {
    let store_id = storeDetails.id;
    const retenzyDiscountUsed =
      Number(order.total_price) - Number(order.total_outstanding);
    console.log('retenzyDiscountUsed', retenzyDiscountUsed);
    if (retenzyDiscountUsed <= 0) return;
    const redeemRule = await db.RedeemRules.findOne({
      where: { store_id, target_source: 'goKwik' },
    });
    if (redeemRule && redeemRule.rule_type === 'amount_discount') {
      let pointsUsed = 0;
      if (
        redeemRule.discount_type === 'incremented' ||
        redeemRule.discount_type === 'fixed'
      ) {
        pointsUsed =
          (retenzyDiscountUsed / redeemRule.discount_value) * redeemRule.points;
        pointsUsed = Math.round(pointsUsed); // round to nearest whole number
      }

      console.log(
        `GoKwik Discount Used: ₹${retenzyDiscountUsed}, Points Used: ${pointsUsed}`
      );

      const customer = await db.Customers.findOne({
        where: { customer_id: order.customer.id, store_id: store_id },
      });

      const creditLogObj = {
        store_id: store_id,
        customer_credit_id: customer.id,
        customer_email: order.customer.email || order.email,
        credit: -pointsUsed,
        available: -pointsUsed,
        action_type: 'redeem',
        comment: `${storeDetails.currency_format}${retenzyDiscountUsed} Gokwik Discount`,
      };
      await db.CreditLogs.create(creditLogObj);
    }
  } catch (error) {
    console.log('error in redeemPointForGokwik', error);
  }
};


const redeemPointForShipRocket = async (order, storeDtl) => {
  try {
    const store_id = storeDtl.id;
    const creditNote = order.note_attributes?.find(
      (note) => note.name === "RETENZY_USED_CREDITS"
    );

    if (!creditNote?.value) {
      console.log(
        `RETENZY_USED_CREDITS note attribute not found for order ${orderId}`
      );
      return;
    }
    
    const discoutnAmt = Number(creditNote.value);
    if (discoutnAmt <= 0) {
      console.log(`no retenzy discount used store_id:${store_id}`)
      return
    }


    const redeemRules = await db.RedeemRules.findOne({
      where: { store_id: store_id, target_source: "shiprocket" }
    })

    if (!redeemRules) {
      console.error("shiprocker redeem rule not found for the store " + store_id)
      return
    }

    if (redeemRules.rule_type !== "amount_discount") {
      console.error("the  rule type is not amount discount")
      return
    }

    let pointsUsed = 0;
    if (redeemRules.discount_type === "incremented" || redeemRules.discount_type === "fixed") {
      pointsUsed = Math.round((discoutnAmt / redeemRules.discount_value) * redeemRules.points);

    }

    console.log(`shiprocket discount : ${discoutnAmt} , equivalent points : ${pointsUsed}`)

    const customer = await db.Customers.findOne({
      where: {
        customer_id: order.customer.id, store_id: store_id
      }
    })

    const creditLogObj = {
      store_id: store_id,
      customer_credit_id: customer.id,
      customer_email: order.customer.email || order.email,
      credit: -pointsUsed,
      available: -pointsUsed,
      action_type: "redeem",
      comment: `${storeDtl.currency_format}${discoutnAmt} ShipRocket Discount`,
    }

    await db.CreditLogs.create(creditLogObj);


    return

  } catch (error) {
    console.error("error occured while deducting point for shiprocket", error)
    return
  }
}
