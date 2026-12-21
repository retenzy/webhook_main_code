import { INTEGER, STRING, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("product_image", {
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
    product_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'products',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    image_id: {
      type: STRING(20),
      allowNull: false,
    },
    image_url: {
      type: STRING(500)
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
      indexes: [
        {
          unique: true,
          fields: ['store_id', 'product_id', 'image_id']
        }
      ]
    })
};