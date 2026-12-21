import { INTEGER, JSON, STRING, DATE, ENUM } from "sequelize";
export default (sequelize) => {
  return sequelize.define("order", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    store_id: {
      type: JSON,
      references: {
        model: 'stores',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    order_id: {
      type: STRING(20),
      allowNull: false,
    },
    order_name: {
      type: STRING(100),
      allowNull: true,
      defaultValue: null
    },
    order_created_at: {
      type: DATE
    },
    order_updated_at: {
      type: DATE,
      allowNull: true,
    },
    order_cancelled_at: {
      type: DATE,
      allowNull: true,
    },
    customer_email: {
      type: STRING(250),
      allowNull: true,
      
    },
    customer_id: {
      type: STRING(20),
      allowNull: false,
    },
    price: {
      type: STRING(20),
      allowNull: false
    },
    fulfillment_status: {
      type: STRING(20),
      allowNull: true
    },
    financial_status: {
      type: STRING(20),
      allowNull: true
    },
    is_cep_order: {
      type: ENUM("0", "1","2"),
      defaultValue: '0',
      comment: "(1=order from deal, 2=Order by reward coupon)",
    },
    gateway: {
      type: STRING(20),
      defaultValue: null
    },
    discount: {
      type: STRING(20),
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
    },
    discount_source: {
      type: STRING(20),
      defaultValue: null,
    },
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ['store_id', 'order_id']
        }
      ]
    })
};