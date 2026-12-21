import { INTEGER, JSON, STRING, DOUBLE, DataTypes } from "sequelize";

export default (sequelize) => {
  return sequelize.define("pricing_plans", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
      unique: true,
    },
    discount_id: {
      type: INTEGER(11),
      references: {
        model: "pricing_plans_discounts",
        key: "discount_id",
      },
      onDelete: "CASCADE",
    },
    orders: {
      type: INTEGER(10),
      defaultValue: null,
    },
    credit_rule_limit: {
      type: JSON,
      defaultValue: null,
    },
    product_in_deal: {
      type: INTEGER(10),
      defaultValue: null,
    },
    deal_limit:{
      type: INTEGER(10),
      defaultValue: null,
    },
    customer_in_deal: {
      type: INTEGER(10),
      defaultValue: null,
    },
    customised_deal_limit: {
      type: INTEGER(10),
      defaultValue: null,
    },
    amazon_review: {
      type: INTEGER(10),
      defaultValue: null,
    },
    amazon_reviews_limit: {
      type: INTEGER(10),
      defaultValue: null,
    },
    email_limit: {
      type: INTEGER(10),
      defaultValue: null,
    },
    integration_limit: {
      type: INTEGER(10),
      defaultValue: null,
    },
    plan_name: {
      type: STRING,
    },
    product_in_deal: {
      type: INTEGER(10),
      defaultValue: null,
    },
    price: {
      type: DOUBLE,
    },
    free_trial_days: {
      type: INTEGER(10),
      defaultValue: null,
    },
    customer_limit: {
      type: INTEGER,
      defaultValue: "0",
    },
    upsell_percentage: {
      type: INTEGER(10),
      defaultValue: "0",
    },
    order_threshold: {
      type: INTEGER(10),
      defaultValue: "0",
    },
    charge_per_100_orders: {
      type: INTEGER(10),
      defaultValue: "0",
    },
    stripe_product_id: {
      type: STRING,
    },
    stripe_price_id: {
      type: STRING,
    },
    description: {
      type: STRING,
    },
    is_active: {
      type: DataTypes.ENUM("0", "1"),
      defaultValue: "0",
    },
    plan_type: {
      type: DataTypes.ENUM("GLOBAL", "CUSTOM"),
      defaultValue: "GLOBAL",
    },
    capped_amount: {
      type: INTEGER(10),
    },
    annual_discount: {
      type: INTEGER(10),
      defaultValue: "0",
    },
    store_id: {
      type: INTEGER(11),
      references: {
        model: "stores",
        key: "id",
      },
      onDelete: "CASCADE",
    },
    store_tags: {
      type: JSON,
      references: {
        model: "stores_tags",
        key: "tag_id",
      },
      onDelete: "CASCADE",
    },
  });
};
