import { INTEGER, STRING, TEXT, ENUM, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("product", {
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
      type: STRING(20),
      allowNull: false
    },
    title: {
      type: STRING,
    },
    description: {
      type: TEXT
    },
    tags: {
      type: STRING,
    },
    handle: {
      type: STRING,
    },
    published_at: {
      type: STRING,
    },
    product_type: {
      type: STRING,
    },
    is_active: {
      type: ENUM('0', '1'),
      defaultValue: '1'
    },
    is_delete: {
      type: ENUM('0', '1'),
      defaultValue: '0'
    },
    asin_no:{
      type: STRING(20),
    },
    created_at: {
      type: DATE,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
      allowNull: true
    },
    domain: {
      type: STRING(40),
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
          fields: ['store_id', 'product_id']
        }
      ]
    })
};