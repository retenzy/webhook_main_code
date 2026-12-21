
import { database } from "../config.js";
import Sequelize from "sequelize";

// Initialize Sequelize
const sequelize = new Sequelize(database.db, database.user, database.password, {
  host: database.host,
  dialect: database.dialect,
  logging: false,
  dialectOptions: {
    connectTimeout: 10000,
  },
  timezone: "+00:00",
  pool: {
    max: database.pool.max,
    min: database.pool.min,
    acquire: database.pool.acquire,
    idle: database.pool.idle,
  },
});

const db = { sequelize: sequelize };

// Importing models using `import`
import platformModel from "./platform-model.js";
import storeModel from "./store-model.js";
import storeTagsModel from "./store_tags-model.js";
import usersModel from "./users-model.js";
import ordersModel from "./orders-model.js";
import orderItemsModel from "./order_items-model.js";
import orderAddressModel from "./order_address-model.js";
import productsModel from "./products-model.js";
import collectionModel from "./collection-model.js";
import productImagesModel from "./product_images-model.js";
import productVariantsModel from "./product_variants-model.js";
import customersModel from "./customers-model.js";
import customerAddressModel from "./customer_address-model.js";
import creditListModel from "./credit_list-model.js";
import creditLogsModel from "./credit_logs-model.js";
import creditRulesModel from "./credit_rules-model.js";
import offersModel from "./offers-model.js";
import reviewsModel from "./reviews-model.js";
import reviewSettingModel from "./review_setting-model.js";
import creditRedemptionModel from "./credit_redemption-model.js";
import applicationChargesModel from "./application_charge-model.js";
import pricingPlansModel from "./pricing_plans-model.js";
import pricingPlansDiscountsModel from "./pricing_plans_discounts-model.js";
import planFeaturesModel from "./plans_features-model.js";
import tourModel from "./tour-model.js";
import draftOrderModel from "./draft_order-model.js";
import codeInstallationModel from "./code_installation-model.js";
import installedThemesModel from "./installed_themes-model.js";
import integrationModel from "./integration-model.js";
import settingsModel from "./settings-model.js";
import errorLogModel from "./error_log-model.js";
import usageChargesLogModel from "./usage_charges_log-model.js";
import orderFulfillmentsModel from "./order_fulfillments-model.js";
import superAdminModel from "./super_admin-model.js";
import emailTemplatesModel from "./email_templates-model.js";
import amazonReviewsModel from "./amazon_reviews-model.js";
import referralModel from "./referral-model.js";
import creditRedeemModel from "./credit-redeem-model.js";
import emailLogsModel from "./email_logs-model.js";
import rewardWidgetSettingsModel from "./reward_widget_settings-model.js";
import customerDashboardSettingsModel from "./customer_dashboard_settings-model.js";
import limitReachedModel from "./limit_reached-model.js";
import redeemRules from "./redeem_rules-model.js";
import membershipModel from "./membership-model.js";
import VipProgram from "./vip_program-model.js";
import VipCustomer from "./vip_customer-model.js";
import VipTier from "./vip_tier-model.js";
// Initializing models
db.Platform = platformModel(sequelize);
db.Membership = membershipModel(sequelize);
db.Store = storeModel(sequelize);
db.StoreTags = storeTagsModel(sequelize);
db.User = usersModel(sequelize);
db.Order = ordersModel(sequelize);
db.OrderItems = orderItemsModel(sequelize);
db.OrderAddress = orderAddressModel(sequelize);
db.Products = productsModel(sequelize);
db.Collection = collectionModel(sequelize);
db.ProductImages = productImagesModel(sequelize);
db.ProductVariants = productVariantsModel(sequelize);
db.Customers = customersModel(sequelize);
db.CustomerAddress = customerAddressModel(sequelize);
db.CreditList = creditListModel(sequelize);
db.CreditLogs = creditLogsModel(sequelize);
db.CreditRules = creditRulesModel(sequelize);
db.Offers = offersModel(sequelize);
db.Reviews = reviewsModel(sequelize);
db.ReviewSetting = reviewSettingModel(sequelize);
db.CreditRedemption = creditRedemptionModel(sequelize);
db.ApplicationCharges = applicationChargesModel(sequelize);
db.PricingPlan = pricingPlansModel(sequelize);
db.PricingPlanDiscounts = pricingPlansDiscountsModel(sequelize);
db.PlanFeatures = planFeaturesModel(sequelize);
db.Tour = tourModel(sequelize);
db.DraftOrders = draftOrderModel(sequelize);
db.codeInstallation = codeInstallationModel(sequelize);
db.installedTheme = installedThemesModel(sequelize);
db.Integration = integrationModel(sequelize);
db.Settings = settingsModel(sequelize);
db.errorLogs = errorLogModel(sequelize);
db.usageLogs = usageChargesLogModel(sequelize);
db.OrderFulfillments = orderFulfillmentsModel(sequelize);
db.SuperAdmin = superAdminModel(sequelize);
db.EmailTemplates = emailTemplatesModel(sequelize);
db.AmazonReviews = amazonReviewsModel(sequelize);
db.Referral = referralModel(sequelize);
db.CreditRedeem = creditRedeemModel(sequelize);
db.EmailLogs = emailLogsModel(sequelize);
db.RewardWidgetSettings = rewardWidgetSettingsModel(sequelize);
db.CustomerDashboardSettings = customerDashboardSettingsModel(sequelize);
db.LimitReached = limitReachedModel(sequelize);
db.RedeemRules = redeemRules(sequelize);
db.VipProgram = VipProgram(sequelize);
db.VipCustomer = VipCustomer(sequelize);
db.VipTier = VipTier(sequelize);
// Set up associations
db.PricingPlanDiscounts.belongsTo(db.PricingPlan, { foreignKey: 'discount_id', sourceKey: 'discount_id', hooks: true });
db.PricingPlanDiscounts.belongsTo(db.Store, { foreignKey: 'store_id', sourceKey: 'id', hooks: true });
db.Store.hasOne(db.PricingPlanDiscounts, { foreignKey: 'store_id', sourceKey: 'id', hooks: true });
db.PricingPlan.hasMany(db.PricingPlanDiscounts, { foreignKey: 'discount_id', sourceKey: 'discount_id', hooks: true });
db.Store.belongsTo(db.PricingPlan, { foreignKey: 'pricing_plan_id', sourceKey: 'id', hooks: true });
db.PlanFeatures.belongsTo(db.PricingPlan, { foreignKey: 'plan_id', sourceKey: 'id', hooks: true });
db.PricingPlan.hasMany(db.PlanFeatures, { foreignKey: 'plan_id', sourceKey: 'id', hooks: true });
db.Customers.hasMany(db.CreditLogs, { foreignKey: 'customer_credit_id', sourceKey: 'id', hooks: true });
db.CreditLogs.belongsTo(db.Customers, { foreignKey: 'customer_credit_id', sourceKey: 'id', hooks: true });
db.Products.hasMany(db.Offers, { foreignKey: "product_id", sourceKey: "id", hooks: true });
db.Offers.belongsTo(db.Products, { foreignKey: "product_id", sourceKey: "id", hooks: true });
db.Offers.belongsTo(db.Store, { foreignKey: 'store_id', sourceKey: 'id', hooks: true });
db.Products.hasMany(db.ProductVariants, { foreignKey: "product_id", sourceKey: "id", hooks: true });
db.Products.hasMany(db.ProductImages, { foreignKey: "product_id", sourceKey: "id", hooks: true });
db.ProductVariants.belongsTo(db.Products, { foreignKey: "product_id", sourceKey: "id", hooks: true });
db.ProductImages.hasOne(db.ProductVariants, { foreignKey: "image_id", sourceKey: "id", hooks: true });
db.ProductVariants.belongsTo(db.ProductImages, { foreignKey: "image_id", sourceKey: "id", hooks: true });
db.Customers.hasMany(db.CustomerAddress, { foreignKey: 'customer_id', sourceKey: 'id', hooks: true });
db.CustomerAddress.belongsTo(db.Customers, { foreignKey: 'customer_id', sourceKey: 'id', hooks: true });
db.Reviews.belongsTo(db.Store, { foreignKey: 'store_id', sourceKey: 'id', hooks: true });
db.Store.hasMany(db.Reviews, { foreignKey: 'store_id', sourceKey: 'id', hooks: true });
db.Order.hasMany(db.OrderItems, { foreignKey: "order_id", sourceKey: "id", hooks: true });
db.Store.hasMany(db.CreditRules, { foreignKey: 'store_id', sourceKey: 'id', hooks: true });
db.CreditRules.belongsTo(db.Store, { foreignKey: 'store_id', sourceKey: 'id', hooks: true });
db.OrderItems.belongsTo(db.Order, { foreignKey: "order_id", sourceKey: "id", hooks: true });
db.Order.hasMany(db.OrderAddress, { foreignKey: 'order_id', sourceKey: 'id', hooks: true });
db.OrderFulfillments.belongsTo(db.OrderItems, { foreignKey: "line_item_id", sourceKey: "id", hooks: true });
db.OrderItems.hasMany(db.OrderFulfillments, { foreignKey: 'line_item_id', sourceKey: 'id', hooks: true });
db.Customers.hasMany(db.Order, { foreignKey: 'customer_id', sourceKey: 'id', hooks: true });
db.Order.belongsTo(db.Customers, { foreignKey: 'customer_id', sourceKey: 'id', hooks: true });
db.Store.hasMany(db.ReviewSetting, { foreignKey: "store_id", sourceKey: "id", hooks: true });
db.ReviewSetting.belongsTo(db.Store, { foreignKey: "store_id", sourceKey: "id", hooks: true });
db.Store.hasMany(db.RedeemRules, {
  foreignKey: 'store_id',
  sourceKey: 'id',
  hooks: true,
});
db.RedeemRules.belongsTo(db.Store, {
  foreignKey: 'store_id',
  sourceKey: 'id',
  hooks: true,
});
export default db;
