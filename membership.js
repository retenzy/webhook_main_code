import db from "./models/index.js";
import redis from "./helper/redis.js";
import { sendMembershipWelcomeMail } from "./helper/helper_functions.js";
import { addCustomerTag } from "./helper/shopify/index.js";
// import {Graphql} from "./helper/graphQL.js";

// Connect to Redis
redis
  .connect()
  .then(() => {
    console.debug("Redis client connected successfully");
  })
  .catch((err) => {
    console.error("Redis connection error:", err);
  });

/**
 * Add or assign a membership to a customer
 * @param {string|number} productId
 * @param {string|number} customerId
 * @param {string|number} storeId
 * @returns {Object} Contains product, store, membership, and customer info
 */
async function addOrAssignMembership(storeDetails, productId, customerId, storeId) {
  let product = null;
  let store = null;
  let membership = null;
  let customer = null;
  try {

    // Lookup product
    product = await db.Products.findOne({
      where: { product_id: productId, store_id: storeId },
    });

    // Product not found
    if (!product) {
      console.warn("Product not found");
    }

    // Lookup store
    store = await db.Store.findOne({ where: { id: storeId } });

    // Store not found
    if (!store) {
      console.warn("Store not found");
    }

    const today = new Date();
    let expireDate;

    // Check membership in Redis / DB only if product and store exist
    if (product && store) {
      const cacheKey = `membership:${store.id}:${product.id}`;
      const cached = await redis.get(cacheKey);

      if (cached && cached !== "not_found") {
        membership = JSON.parse(cached);
        console.debug("Membership served from Redis cache:", membership.plan_name);
      } else {
        membership = await db.Membership.findOne({
          where: { store_id: store.id, product_id: product.product_id ,is_active:true},
        });
        if (membership) {
          await redis.set(cacheKey, JSON.stringify(membership));
          await redis.expire(cacheKey, 3600);
        } else {
          await redis.set(cacheKey, "not_found", "EX", 3600);
          console.warn("Membership not found");
        }
      }
    }

    // Lookup customer
    customer = await db.Customers.findOne({
      where: { customer_id: customerId, store_id: storeId },
    });

    // Customer not found
    if (!customer) {
      console.warn("Customer not found");
    }


    console.log(" Test  the customer Membership:", membership);

    // Update membership + send welcome email only if valid customer and membership
    if (customer && customer.is_member !== 1 && membership) {
      expireDate = new Date(today.setMonth(today.getMonth() + membership.duration / 30));


      const membershipCustomer = await customer.update({
        is_member: 1,
        member_since: new Date(),
        membership_expire_on: expireDate,
      });

      try {
        const tags = await addCustomerTag(storeDetails, customerId, membership.plan_name);
        console.log("Membership tag added. Customer tags:", tags);
      } catch (error) {
        console.error("Error adding membership tag:", error.message);
      }


      // Clear customer cache
      await redis.del(`customer:${store?.id}:by_cid:${customer.customer_id}`);

      try {
        const mailResp = await sendMembershipWelcomeMail({
          store_id: store?.id,
          store,
          customer,
          first_name: customer.first_name,
          last_name: customer.last_name,
          email: customer.customer_email,
          phone: customer.phone,
          store_name: store?.name,
        });

        console.debug("Membership Welcome Mail:", mailResp?.message);
      } catch (mailErr) {
        console.error("Error sending membership welcome mail:", mailErr.message);
      }
    }


    return { product, store, membership, customer };

  } catch (err) {
    console.error("Unexpected error in addOrAssignMembership:", err.message);
    return { product, store, membership, customer };
  }
}

export default addOrAssignMembership;
