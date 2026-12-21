import  db from "./models/index.js";
export async function draftOrderUpdate(data, storeId) {
  try {
    console.log("In draft order");

    const customerId = data.customer.id;

    // Check if draft order exists and is completed
    const draftOrder = await db.DraftOrders.findOne({
      where: {
        draft_order_id: data.id,
        store_id: storeId
      }
    });
      
    if (draftOrder && data.status === 'completed') {
      // Update draft order status
      await db.DraftOrders.update(
        { status: 'completed' },
        {
          where: {
            draft_order_id: data.id,
            store_id: storeId
          }
        }
      );

      // Get customer details
      const customer = await db.Customers.findOne({
        where: {
          store_id: storeId,
          customer_id: customerId
        }
      });

      if (customer) {
        if (data.applied_discount && data.applied_discount.title === 'Thevital Credit') {
          const creditAmount = Number(data.applied_discount.amount) / 0.25;

          // Insert new credit log
          await db.CreditLogs.create({
            store_id: storeId,
            customer_credit_id: customer.id,
            customer_email: data.customer.email,
            credit: creditAmount,
            available: creditAmount,
            is_expired: '0',
            action_type: 'redeem'
          });

          // Retrieve available credit logs
          const creditLogs = await db.CreditLogs.findAll({
            where: {
              store_id: storeId,
              customer_email: data.customer.email,
              action_type: 'credit',
              // is_expired: '0',
              available: {
                [Sequelize.Op.gt]: 0
              }
            },
            order: [['created_at', 'ASC']]
          });

          let amount = creditAmount;

          for (const log of creditLogs) {
            if (log.available <= amount) {
              amount -= log.available;
              log.available = 0;
            } else {
              log.available -= amount;
              amount = 0;
            }

            await log.save();

            if (amount === 0) break;
          }
        }
      }
    }
  } catch (error) {
    console.error("Error in exports.draftOrderUpdate", error);
  }
}
