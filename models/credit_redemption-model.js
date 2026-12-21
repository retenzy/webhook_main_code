import { INTEGER, STRING, ENUM, DATEONLY, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("credit_redemptions", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    store_id: {
      type: INTEGER(11),
      references: {
        model: 'stores',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    customer_id: {
      type: STRING(20),
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    customerId: {
      type: STRING(20),
      allowNull: false,
    },
    credits: {
      type: STRING,
      allowNull: false,
    },
    price_rule_id: {
      type: STRING,
      allowNull: false,
    },
    discount_code: {
      type: STRING,
      allowNull: false,
    },
    credits_left: {
      type: STRING,
      // allowNull: false,
    },
    is_redeemed: {
      type: ENUM('0', '1'),
      defaultValue: '0',
    },
    expires_on: {
      type: DATEONLY,
    },
    is_expired: {
      type: ENUM('0', '1'),
      defaultValue: '0',
    },
    createdAt: {
      type: DATE,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
      allowNull: true
    },
    updatedAt: {
      type: DATE,
      allowNull: true
    },
    coupon_medium : {
      type: STRING(20),
      defaultValue: null,
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: true,
    })
};