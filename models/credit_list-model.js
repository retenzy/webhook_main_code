import { INTEGER, STRING, DATE, ENUM } from "sequelize";
export default (sequelize) => {
  return sequelize.define("credit_list", {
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
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id'
      },
    },
    customer_email: {
      type: STRING,
    },
    credit: {
      type: STRING(500),
      allowNull: false,
    },
    credit_expiry_date: {
      type: DATE,
      allowNull: true
    },
    is_credit_expired: {
      type: ENUM('0', '1'),
      allowNull: false,
    },
    created_at: {
      type: DATE,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
      allowNull: true
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
    })
};