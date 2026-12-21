import { INTEGER, STRING, ENUM, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("credit_rule", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    store_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'stores',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    comment: {
      type: STRING,
      allowNull: false,
    },
    type: {
      type: ENUM('Unlimited', 'Expired'),
      allowNull: false
    },
    expiry_days: {
      type: STRING,
      defaultValue: null,
    },
    value: {
      type: STRING,
      defaultValue: null,
    },
    point: {
      type: STRING,
      defaultValue: null,
    },
    rule_type: {
      type: ENUM("birthday", "quantity", "amount", 'signup', 'referral','facebook','instagram','twitter','tiktok')
    },
    is_active: {
      type: ENUM("0", "1")
    },
    points_delivery: {
      type: STRING(20),
      allowNull: true,
      defaultValue: "default_purchase",
    },
    point_after_days: {
      type: INTEGER(11),
      defaultValue: 0,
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
    })
};