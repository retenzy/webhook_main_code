import {
  sendgridSendDynamicMail,
} from "./controller/sendMail.js";
import db from "./models/index.js";
import { addCustomerTag } from "./helper/shopify/index.js";
import { Op } from "sequelize";
import {
  checkEmailLimit,
  sendEventToKlaviyo,
  sendEventToMailchimp,
  sendEventToOmnisend,
  insertEmailLogs,
  getMailSettings
} from "./helper/helper_functions.js";

/**
 * ===========================
 * VIP Customer Eligibility Check + Tier Update
 * ===========================
 */
// NO DOWNGRADE VERSION

const vipCustomerEligibilityCheckerAndUpdater = async (store_id, customer) => {
  console.log("vipCustomerEligibilityCheckerAndUpdater START");

  if (!customer) throw new Error("Customer not found");
  const customer_id = customer.customer_id;

  const program = await db.VipProgram.findOne({
    where: { store_id, is_active: true },
    order: [["created_at", "DESC"]],
  });

  if (!program) {
    console.log("No active VIP program");
    return null;
  }

  const vip_program_id = program.id;

  let vipCustomer = await db.VipCustomer.findOne({
    where: { vip_program_id, customer_id },
  });

  let customerPoint = Number(
    await db.CreditLogs.sum("available", {
      where: {
        customer_credit_id: customer.id,
        created_at: { [Op.gte]: program.started_at },
      },
    })
  ) || 0;

  console.log("Points:", customerPoint);

  let tiers = await db.VipTier.findAll({ where: { vip_program_id } });

  if (!tiers || tiers.length === 0) {
    console.error("No tiers found");
    return null;
  }

  let processedTiers = tiers
    .map(t => ({
      id: t.id,
      name: t.tier_name || t.name,
      milestone: Number(t.milestone),
    }))
    .filter(t => Number.isFinite(t.milestone));

  processedTiers.sort((a, b) => a.milestone - b.milestone);

  const lowestTier = processedTiers[0];
  const highestTier = processedTiers[processedTiers.length - 1];

  // Determine the correct tier based on points
  let calculatedTier = null;
  for (let t of processedTiers) {
    if (customerPoint >= t.milestone) {
      calculatedTier = t;
    }
  }

  if (!calculatedTier) {
    console.log("Customer not eligible for any tier");
    return vipCustomer || null;
  }

  // Determine next tier
  let nextTier = null;
  for (let t of processedTiers) {
    if (t.milestone > calculatedTier.milestone) {
      nextTier = t;
      break;
    }
  }

  let event = null;
  let previousTier = null;
  let newTier = calculatedTier;

  const computeExpiryDate = () => {
    const months = Number(program.expired_at);
    if (!months || months <= 0) return null;
    const date = new Date();
    date.setMonth(date.getMonth() + months);
    return date;
  };

  //
  // CASE A — NEW VIP CUSTOMER
  //
  if (!vipCustomer) {
    if (customerPoint >= lowestTier.milestone) {
      vipCustomer = await db.VipCustomer.create({
        customer_id,
        vip_program_id,
        tier_id: calculatedTier.id,
        points: customerPoint.toString(),
        expire_at: computeExpiryDate(),
      });

      event = "joined";
      console.log("Customer joined VIP");
    } else {
      console.log("Not eligible for VIP join");
      return null;
    }
  }

  //
  // CASE B — EXISTING VIP CUSTOMER
  
  else {
    previousTier = processedTiers.find(t => t.id === vipCustomer.tier_id);

    if (!previousTier) previousTier = lowestTier;

    // NO DOWNGRADE LOGIC:
    // If calculated tier is LOWER than current tier → ignore (do NOT downgrade)
    if (calculatedTier.milestone < previousTier.milestone) {
      console.log("No downgrade allowed. Only updating points.");
      await vipCustomer.update({
        points: customerPoint.toString(),
      });
      return vipCustomer;
    }

    // UPGRADE ONLY
    if (calculatedTier.id !== previousTier.id) {
      event = "upgraded";
      console.log("Customer upgraded");

      await vipCustomer.update({
        tier_id: calculatedTier.id,
        points: customerPoint.toString(),
        expire_at: computeExpiryDate(),
      });
    } else {
      // Tier same → only update points
      await vipCustomer.update({
        points: customerPoint.toString(),
      });

      console.log("Tier unchanged. Only points updated.");
      return vipCustomer;
    }
  }

  // Shopify Tag Update
  const store = await db.Store.findOne({ where: { id: program.store_id } });

  if (["joined", "upgraded"].includes(event)) {
    console.log("Updating Shopify tag");
    console.log("Store:", store.domain);
    try {
      await addCustomerTag(store, customer_id, calculatedTier.name);
      console.log("Shopify tag updated");
    } catch (err) {
      console.error("Tag update error:", err.message);
    }
  }

  // Email Logic
  const mailSettings = await getMailSettings("Vip.TierProgress", store.id);

  if (parseInt(store.email_enable) && mailSettings) {
    const mailObject = {
      store,
      customer,
      vip: {
        tier_name: newTier,
        points: customerPoint,
        expire_at: vipCustomer.expire_at || null,
      },
      type: "vip_tier_progress_mail",
      customArgs: {
        email_type: "vip_tier_progress_mail",
        campaign_name: "Vip Campaign",
      },
      category: [store.username],
    };

    try {
      await sendgridSendDynamicMail(mailObject);
    } catch (err) {
      console.error("Email error:", err.message);
    }
  }

  console.log("VIP process completed (no downgrade system)");
  return vipCustomer;
};


export default vipCustomerEligibilityCheckerAndUpdater;