import { INTEGER, STRING, ENUM, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("product_variant", {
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
    product_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'products',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    variant_id: {
      type: STRING(20),
      allowNull: false
    },
    title: {
      type: STRING,
      defaultValue: null
    },
    sku: {
      type: STRING
    },
    image_id: {
      type: INTEGER(11),
      references: {
        model: 'product_images',
        key: 'id'
      },
    },
    grams: {
      type: STRING(100),
      defaultValue: null
    },
    price: {
      type: STRING(100),
      allowNull: false,
      defaultValue: '0.00'
    },
    weight: {
      type: STRING(100),
      defaultValue: null
    },
    barcode: {
      type: STRING(100),
      defaultValue: null
    },
    option_1: {
      type: STRING(100),
      defaultValue: null
    },
    option_value_1: {
      type: STRING(100),
      defaultValue: null
    },
    option_2: {
      type: STRING(100),
      defaultValue: null
    },
    option_value_2: {
      type: STRING(100),
      defaultValue: null
    },
    option_3: {
      type: STRING(100),
      defaultValue: null
    },
    option_value_3: {
      type: STRING(100),
      defaultValue: null
    },
    position: {
      type: STRING(20),
      defaultValue: null
    },
    compared_at_price: {
      type: STRING(100),
      allowNull: false,
      defaultValue: '0.00'
    },
    inventory_management: {
      type: STRING(100),
      defaultValue: null
    },
    inventory_policy: {
      type: STRING(20),
      defaultValue: null
    },
    inventory_item_id: {
      type: STRING(20),
      defaultValue: null
    },
    inventory_quantity: {
      type: INTEGER(20),
      defaultValue: null
    },
    is_delete: {
      type: ENUM('0', '1'),
      defaultValue: '0'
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
          fields: ['store_id', 'product_id', 'variant_id']
        }
      ]
    }
  )
};