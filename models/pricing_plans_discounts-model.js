import { INTEGER, STRING, DOUBLE, ENUM, DATE, TINYINT, JSON } from "sequelize";

export default (sequelize) => {
  return sequelize.define("pricing_plans_discounts", {
    discount_id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
      unique: true
    },
    discount_name: {
      type: STRING(45),
      allowNull: false
    },
    discount_code: {
      type: STRING(45),
      allowNull: false
    },
    discount_amount: {
      type: DOUBLE,
      allowNull: false
    },
    discount_type: {
      type: ENUM('percentage', 'amount'),
      allowNull: false
    },
    duration_limit_in_intervals: {
      type: INTEGER,
      allowNull: false
    },
    expires_on: {
      type: DATE,
      allowNull: true,
      defaultValue: null
    },
    store_id: {
      type: INTEGER,
      allowNull: true,
      defaultValue: null
    },
    is_used: {
      type: TINYINT,
      allowNull: false,
      defaultValue: '0'
    },
    plans: {
      type: JSON,
      allowNull: true,
      defaultValue: null
    },
    created_at: {
        type: DATE,
        defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
        allowNull: true
    },
    updated_at: {
        type: DATE,
        allowNull: true
    }
  },
    {
        collate: 'utf8mb4_unicode_ci',
        timestamps: false,
    });
};