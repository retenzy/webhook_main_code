import { INTEGER, STRING, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("order_fulfillments", {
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
      onDelete: 'CASCADE'
    },
    order_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    line_item_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'order_items',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    fulfillment_id: {
      type: STRING(20),
      allowNull: false,
    },
    location_id: {
      type: STRING(20),
      allowNull: true,
      defaultValue: null
    },
    fulfillable_quantity: {
      type: INTEGER(20),
      allowNull: true,
      defaultValue: null
    },
    shipment_status: {
      type: INTEGER(20),
      allowNull: true,
      defaultValue: null
    },
    tracking_number: {
      type: STRING,
      allowNull: true,
    },
    tracking_company: {
      type: STRING,
      allowNull: true,
      defaultValue: null
    },
    tracking_url: {
      type: STRING(250),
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
      indexes: [
        {
          unique: true,
          fields: ['store_id', 'order_id', 'line_item_id', 'fulfillment_id']
        }
      ]
    })
};