// import * as helper from './helper.js';
import db from "./models/index.js";
import redis from "./helper/redis.js"
import { shopifyGraphql } from "./helper/shopify/index.js";
import {
  checkEmailLimit,
  sendEventToKlaviyo,
  sendEventToMailchimp,
  sendEventToOmnisend,
  insertEmailLogs,
  getMailSettings
} from "./helper/helper_functions.js";
import { httpResponse } from "./httpResponse.js";
import {
  sendgridSendDynamicMail,
} from "./controller/sendMail.js";


function generateRandomString({
  length = 5,
  charset = 'alphanumeric',
  capitalization = 'mixed',
}) {
  let chars = '';

  // Define base character sets
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';

  // Pick base chars based on charset
  if (charset === 'alphanumeric') {
    chars = alphabet + numbers;
  } else if (charset === 'alphabetic') {
    chars = alphabet;
  } else if (charset === 'numeric') {
    chars = numbers;
  } else {
    throw new Error('Invalid charset. Use "alphanumeric", "alphabetic", or "numeric".');
  }

  // Apply capitalization rules
  if (capitalization === 'uppercase') {
    chars = chars.toUpperCase();
  } else if (capitalization === 'lowercase') {
    chars = chars.toLowerCase();
  } else if (capitalization === 'mixed') {
    // keep chars as is (alphabet is lowercase here)
    // we'll randomly choose upper/lower during generation
  } else {
    throw new Error('Invalid capitalization. Use "uppercase", "lowercase", or "mixed".');
  }

  let result = '';

  for (let i = 0; i < length; i++) {
    let char = chars[Math.floor(Math.random() * chars.length)];

    if (capitalization === 'mixed' && /[a-zA-Z]/.test(char)) {
      // Randomly capitalize letters
      char = Math.random() > 0.5 ? char.toUpperCase() : char.toLowerCase();
    }

    result += char;
  }

  return result;
}

async function createDiscountCoupon(ruleObj, store) {
  try {
    const {
      
      customer_id,
      name,
      coupon_prefix,
      rule_type,
      discount_value,
      min_order_value,
      min_order_items,
      selected_product_ids = [],
      selected_collection_ids = [],
      combine_with_product_discount,
      combine_with_order_discount,
      combine_with_shipping_discount,
      expires_after,
    } = ruleObj;

    const randomCode = `${coupon_prefix || 'RETENZY'}${generateRandomString({ length: 5 })}`;
    const startsAt = new Date().toISOString();
    const endsAt = expires_after
      ? new Date(Date.now() + expires_after * 86400000).toISOString()
      : null;

    const combinesWith = {
      orderDiscounts: !!combine_with_order_discount,
      productDiscounts: !!combine_with_product_discount,
      shippingDiscounts: !!combine_with_shipping_discount,
    };

    const customerSelection = {
      customers: {
        add: [`gid://shopify/Customer/${customer_id}`],
      },
    };

    // Corrected discount value
    let value = {};
    if (rule_type === 'percentage_discount') {
      value = {
        percentage: parseFloat(discount_value) / 100,
      };
    } else if (
      rule_type === 'fixed_amount' ||
      rule_type === 'amount_discount' ||
      rule_type === 'free_product'
    ) {
      value = {
        discountAmount: {
          amount: parseFloat(discount_value),
          appliesOnEachItem: false,
        },
      };
    }

    const productIds = selected_product_ids.map(
      (p) => `gid://shopify/Product/${p.id}`
    );
    const collectionIds = selected_collection_ids.map(
      (c) => `gid://shopify/Collection/${c.id}`
    );

    const items =
      productIds.length === 0 && collectionIds.length === 0
        ? { all: true }
        : {
            products:
              productIds.length > 0
                ? { productsToAdd: productIds }
                : undefined,
            collections:
              collectionIds.length > 0 ? { add: collectionIds } : undefined,
          };

    let minimumRequirement = null;
    if (min_order_value && parseFloat(min_order_value) > 0) {
      minimumRequirement = {
        subtotal: {
          greaterThanOrEqualToSubtotal: parseFloat(min_order_value),
        },
      };
    } else if (min_order_items) {
      minimumRequirement = {
        quantity: {
          greaterThanOrEqualToQuantity: parseInt(min_order_items),
        },
      };
    }

    let maximumShippingPrice = null;
    if (rule_type === 'free_shipping' && discount_value) {
      maximumShippingPrice = parseFloat(discount_value);
    }

    let mutation = '';
    let variables = {};

    if (rule_type === 'free_shipping') {
      mutation = `
        mutation discountCodeFreeShippingCreate($freeShippingCodeDiscount: DiscountCodeFreeShippingInput!) {
          discountCodeFreeShippingCreate(freeShippingCodeDiscount: $freeShippingCodeDiscount) {
            codeDiscountNode {
              id
              codeDiscount {
                __typename
              }
            }
            userErrors {
              field
              message
            }
          }
        }
      `;
      variables = {
        freeShippingCodeDiscount: {
          title: name,
          code: randomCode,
          startsAt,
          endsAt,
          combinesWith,
          customerSelection,
          minimumRequirement,
          maximumShippingPrice,
          appliesOncePerCustomer: true
        },
      };
    } else {
      mutation = `
        mutation discountCodeBasicCreate($basicCodeDiscount: DiscountCodeBasicInput!) {
          discountCodeBasicCreate(basicCodeDiscount: $basicCodeDiscount) {
            codeDiscountNode {
              id
              codeDiscount {
                __typename
              }
            }
            userErrors {
              field
              message
            }
          }
        }
      `;
      variables = {
        basicCodeDiscount: {
          title: name,
          code: randomCode,
          startsAt,
          endsAt,
          combinesWith,
          customerSelection,
          minimumRequirement,
          customerGets: {
            value,
            items,
          },
          appliesOncePerCustomer: true,
        },
      };
    }

    const data = await shopifyGraphql(store, mutation, variables);

    const payload =
      data?.discountCodeBasicCreate || data?.discountCodeFreeShippingCreate;
    if (!payload || payload.userErrors?.length > 0) {
      throw new Error(
        JSON.stringify(payload?.userErrors || 'Unknown error', null, 2)
      );
    }

    return {
      id: payload.codeDiscountNode.id.split('/').pop(),
      code: randomCode,
      ends_at: endsAt,
    };
  } catch (err) {
    console.error('Failed to create discount rule:', err);
    throw err;
  }
}


/////////////////



 // Get Automatic Discount and add the customer Id if that customer is member


// Example usage:



 // Example usage:
//  (async () => {
//    const store = {
//      domain: 'your-store.myshopify.com',
//      access_token: 'your-admin-access-token',
//    };
 
//  })();
 








///////////////////
// Add missing insertEmailLogs function or import it
// async function insertEmailLogs(emailLogsObj) {
//   try {
//     // Assuming you have an EmailLogs model
//     const emailLog = await db.EmailLogs.create(emailLogsObj);
//     return emailLog;
//   } catch (error) {
//     console.error('Error inserting email logs:', error);
//     throw error;
//   }
// }

const sendmailAfterCouponCreation = async (mailObject, discount_code) => {
  try {
    const { rule, store } = mailObject;
    const currency = store.currency_format;

    const formatedRule = {
      name: rule.name,
      discount_coupon_value:
        rule.rule_type === 'free_shipping'
          ? 'Free Shipping'
          : rule.rule_type === 'free_product'
            ? 'Free Product'
            : rule.rule_type === 'percentage_discount'
              ? `${rule.discount_value}%`
              : `${currency} ${rule.discount_value}`,
      discount_coupon: discount_code,
      point: rule.points,
    };

    let condition = '';
    if (rule.rule_type === 'free_shipping') {
      condition += `<p>You get free shipping up to ${currency} ${rule.discount_value} shipping value.</p>`;
    }
    if (Number(rule.min_order_value) > 0) {
      condition += `<p>This coupon is applicable on a minimum order value of ${currency} ${Number(rule.min_order_value)}.</p>`;
    }

    if (Number(rule.min_order_items) > 0) {
      condition += `<p>This coupon is applicable on a minimum of ${Number(rule.min_order_items)} item(s) in the cart.</p>`;
    }

    if (rule.selected_product_ids?.length > 0) {
      condition += `<p>This coupon is applicable only on the following products:</p><ul>`;
      rule.selected_product_ids.forEach((product) => {
        condition += `<li>${product.title}</li>`;
      });
      condition += `</ul>`;
    }

    if (rule.selected_collection_ids?.length > 0) {
      condition += `<p>This coupon is applicable only on the following collections:</p><ul>`;
      rule.selected_collection_ids.forEach((collection) => {
        condition += `<li>${collection.title}</li>`;
      });
      condition += `</ul>`;
    }
    
    if (rule.expires_after && Number(rule.expires_after)) {
      condition += `<p>This coupon will expire after ${rule.expires_after} days</p>`;
    }
    
    formatedRule.discount_condition = condition;
    mailObject.rule = formatedRule;

    // let ismailReached = await checkEmailLimit(store);
    const mailSettings = await getMailSettings('CouponRewardEmailSetup.CouponGenerated', store.id);
    if (parseInt(store.email_enable) && mailSettings) {
      let response;
      
      if (
        store.email_notification == 'retenzy' ||
        store.email_notification == 'sendgrid'
      ) {
        response = await sendgridSendDynamicMail(mailObject);
      }
      
      let eventData = {
        name: 'Retenzy-Coupon genaration',
        email: mailObject.customer.customer_email,
        properties: {
          name: formatedRule.name,
          point: formatedRule.point,
          discount_coupon: formatedRule.discount_coupon,
          discount_value: formatedRule.discount_coupon_value,
          first_name: mailObject.customer.first_name,
          last_name: mailObject.customer.last_name,
        },
      };
      
      if (store.email_notification == 'klaviyo') {
        response = await sendEventToKlaviyo(store.id, eventData);
      }
      if (store.email_notification == 'mailchimp') {
        response = await sendEventToMailchimp(store.id, eventData);
      }
      if (store.email_notification == 'omnisend') {
        response = await sendEventToOmnisend(store.id, eventData);
      }
      // console.log("respoace from  th mail===>",response)
      if (response?.status == true) {
        let emailLogsObj = {
          store_id: mailObject.store.id,
          email_type: 'Reward',
          sent_type: 'auto',
          email_sent_date: new Date(),
          message: `Coupon created - auto | Customer: ${mailObject.customer.customer_email}`,
          email_message_id: response?.message_id,
          email_client: response?.mailClient,
        };
        await insertEmailLogs(emailLogsObj);
      }
    }
  } catch (error) {
    console.error('Error in sendmailAfterCouponCreation:', error.message);
  }
};

async function createDiscountCode(store, customer, rule) {
  try {
    // Set up the rule
    rule.name = 'RETENZY - ' + rule.name;
    rule.customer_id = customer.customer_id ;
    rule.points = rule.points || 0;
   // Use existing points or default to 0
   rule.coupon_medium = 'referral';
    const response = await createDiscountCoupon(rule, store);
//////////////////////
    if (response.error) throw new Error(response);
    let condition = {};
    if (rule.min_order_value && parseFloat(rule.min_order_value) > 0) {
      condition.min_order_value = rule.min_order_value;
    } else if (rule.min_order_items) {
      condition.min_order_items = {
        min_order_items: parseInt(rule.min_order_items),
      };
    }
    if (rule.selected_product_ids && rule.selected_product_ids.length > 0) {
      condition.selected_product_ids = rule.selected_product_ids;
    }
    if (
      rule.selected_collection_ids &&
      rule.selected_collection_ids.length > 0
    ) {
      condition.selected_collection_ids = rule.selected_collection_ids;
    }
    if (rule.combine_with_product_discount) {
      condition.combine_with_product_discount =
        rule.combine_with_product_discount;
    }
    if (rule.combine_with_order_discount) {
      condition.combine_with_order_discount = rule.combine_with_order_discount;
    }
    if (rule.combine_with_shipping_discount) {
      condition.combine_with_shipping_discount =
        rule.combine_with_shipping_discount;
    }
    let discountLogObj = {
      store_id: store.id,
      customer_id: customer.customer_id,
      customerId: customer.id,
      credits: rule.points,
      discount_value: rule.discount_value,
      discount_type: rule.rule_type,
      price_rule_id: response.id,
      discount_code: response.code,
      // credits_left: Number(customerPoints) - Number(points),
      credits_left:-Number(rule.points),
      expires_on: response.ends_at,
      discount_condition:
        Object.keys(condition).length > 0 ? JSON.stringify(condition) : null,
        coupon_medium: rule.coupon_medium,
      // updated_at: params.currentDate,
    };
    let creditLogObj = {
      store_id: store.id,
      customer_credit_id: customer.id, // change customer_id 0 to customer_id
      customer_email: customer.customer_email,
      credit: -Number(rule.points),
      available: -Number(rule.points),
      action_type: 'redeem',
      comment: rule.name + '-' + response.code,
      // comment: "Reward redeemed",
    };

    let [createCreditRedemption, createcreditlog] = await Promise.all([
      db.CreditRedemption.create(discountLogObj),
      db.CreditLogs.create(creditLogObj),
    ]);


   // --- Invalidate Redis cache ---
    const cacheKey = `discounts:store:${store.id}:customer:${customer.id}`;
    await redis.del(cacheKey);

////////////////////////
    // Email trigger
    const mailObject = {
      store,
      customer,
      rule,
      type: 'referral_reward',
      customArgs: {
        email_type: 'referral_reward',
        campaign_name: 'referral_campaign',
      },
      category: [store?.username],
    };

    await sendmailAfterCouponCreation(mailObject, response.code);

    return {
      success: true,
      data: {
        id: response.id,
        code: response.code,
        ends_at: response.ends_at,
      },
    };
  } catch (error) {
    console.error('Error creating discount code:', error);
    return {
      success: false,
      error: error.message || error,
    };
  }
}

export default createDiscountCode;

// Example usage for manual function execution (for internal testing only)
// async function testCreateDiscountCode() {
//   try {
//     const store = await db.Store.findOne({ where: { id: 442 } });
//     const customer = 
//     await db.Customers.findOne({ where: { customer_id: 7979206148251 } });
//     const rule = await db.RedeemRules.findOne({
//       where: { is_referring_user: true, store_id: store.id },
//     });
    
//     if (!store || !customer || !rule) {
//       console.error('Missing required data: store, customer, or rule');
//       return;
//     }
    
//     const result = await createDiscountCode(store, customer, rule);
//     console.log('Test result:', result);
//   } catch (error) {
//     console.error('Test error:', error);
//   }
// }

// // Uncomment to run the test
// testCreateDiscountCode();