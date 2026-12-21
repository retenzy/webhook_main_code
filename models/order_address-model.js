import { INTEGER, ENUM, STRING, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("order_address", {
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
    order_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    address_type: {
      type: ENUM('shipping', 'billing'),
      allowNull: false
    },
    address1: {
      type: STRING,
      allowNull: false,
    },
    address2: {
      type: STRING,
    },
    city: {
      type: STRING,
      allowNull: false,
    },
    country: {
      type: STRING,
      allowNull: false,
    },
    first_name: {
      type: STRING,
    },
    last_name: {
      type: STRING,
    },
    phone: {
      type: STRING(20),
    },
    province: {
      type: STRING(20),
    },
    province_code: {
      type: STRING(20),
    },
    country_code: {
      type: STRING(20),
    },
    zip_code: {
      type: STRING(20),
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
          fields: ['store_id', 'order_id', 'address_type']
        }
      ]
    })
};