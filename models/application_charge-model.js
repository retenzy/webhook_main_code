import { INTEGER, STRING, TEXT, DATEONLY, ENUM } from "sequelize";

export default (sequelize) => {
  return sequelize.define("application_charge", {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    store_id: {
      type: INTEGER,
      references: {
        model: 'stores',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    charge_id: {
      type: STRING
    },
    status: {
      type: STRING
    },
    transaction_data: {
      type: TEXT
    },
    priceplan_billing_on: {
      type: DATEONLY
    },
    priceplan_activated_on: {
      type: DATEONLY
    },
    plan_expiry_date: {
      type: DATEONLY
    },
    is_private: {
      type: ENUM("0", "1"),
      defaultValue: "0"
    },
    billed_on: {
      type: DATEONLY
    },
    is_annual: {
      type: ENUM("0", "1"),
      defaultValue: "0"
    },
    order_count: {
      type: INTEGER,
      defaultValue: "0"
    },
    order_count_from: {
      type: DATEONLY
    }
  }, {
    indexes: [{
      unique: true,
      fields: ['store_id', 'charge_id']
    }]
  });
};