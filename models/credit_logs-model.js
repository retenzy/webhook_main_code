import { INTEGER, STRING, ENUM, DATEONLY, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("credit_log", {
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
    customer_credit_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    customer_email: {
      type: STRING,
    },
    credit: {
      type: STRING,
      allowNull: false,
    },
    available: {
      type: STRING,
      defaultValue: null
    },
    is_expired: {
      type: ENUM('0', '1'),
      defaultValue: '0',
    },
    expiry_date: {
      type: DATEONLY,
    },    
    order_id: {
      type: STRING(20),
      allowNull:true
    },
    action_type: {
      type: ENUM('credit', 'redeem', 'expired'),
      allowNull: false
    },
    comment: {
      type: STRING,
      defaultValue: null,
    },
    is_email_send:{
      type: ENUM('0','1'),
      defaultValue:'0'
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