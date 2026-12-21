import { INTEGER, STRING, BOOLEAN, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("customer_address", {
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
      onDelete: 'CASCADE',
    },
    address_id: {
      type: STRING(20),
      allowNull: false,
    },
    first_name: {
      type: STRING,
      defaultValue: null
    },
    last_name: {
      type: STRING,
      defaultValue: null
    },
    address1: {
      type: STRING,
    },
    address2: {
      type: STRING,
    },
    city: {
      type: STRING,
    },
    country: {
      type: STRING,
    },
    phone: {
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
    is_default_address: {
      type: BOOLEAN,
      defaultValue: false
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
          fields: ['store_id', 'customer_id', 'address_id']
        }
      ]
    })
};