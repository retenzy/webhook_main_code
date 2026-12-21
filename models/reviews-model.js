import { INTEGER, STRING, TEXT, ENUM, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("review", {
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
      onDelete: 'CASCADE'
    },
    customer_email: {
      type: STRING,
      allowNull: false,
    },
    customer_name: {
      type: STRING,
    },
    handle: {
      type: STRING,
      allowNull: false
    },
    product_id: {
      type: STRING(20),
      allowNull: true
    },
    review: {
      type: STRING(500),
    },
    product_id: {
      type: STRING(20),
    },
    rating: {
      type: INTEGER(5),
      defaultValue: 1,
    },
    review_images: {
      type: TEXT,
      defaultValue: '',
    },
    source: {
      type: STRING(50),
    },
    status: {
      type: ENUM('published', 'hidden'),
      allowNull: false
    },
    reply: {
      type: STRING(500)
    },
    reply_source: {
      type: STRING
    },
    reply_date: {
      type: DATE
    },
    review_date: {
      type: DATE
    },
    created_at: {
      type: DATE,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP')
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ['store_id', 'customer_name', 'customer_email', 'handle', 'review_date']
        },
        {
          index: true,
          fields: ['store_id', 'handle', 'product_id', 'status']
        },
        {
          index: true,
          fields: ['status', 'store_id', 'review_date']
        },
        {
          index: true,
          fields: ['rating', 'store_id', 'review_date']
        },
        {
          index: true,
          fields: ['store_id', 'review_date', 'source']
        },
        {
          index: true,
          fields: ['rating', 'store_id', 'review_date', 'status']
        }
      ]
    })
};