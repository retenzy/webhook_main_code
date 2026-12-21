import { INTEGER, STRING, ENUM, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define(
    "order_item",
    {
      id: {
        type: INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
      },
      store_id: {
        type: INTEGER(11),
        references: {
          model: "stores",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      order_id: {
        type: INTEGER(11),
        allowNull: false,
        references: {
          model: "orders",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      line_item_id: {
        type: STRING(20),
        allowNull: false,
      },
      artwork_url: {
        type: STRING(100),
      },
      product_id: {
        type: STRING(20),
        allowNull: true,
      },
      variant_id: {
        type: STRING(20),
        allowNull: true,
      },
      product_title: {
        type: STRING,
        allowNull: true,
        defaultValue: null,
      },
      variant_title: {
        type: STRING,
        allowNull: true,
        defaultValue: null,
      },
      quantity: {
        type: INTEGER(20),
        allowNull: true,
      },
      fulfillment_status: {
        type: STRING(50),
        allowNull: true,
      },
      price: {
        type: STRING(20),
        defaultValue: "0.00",
      },
      sku: {
        type: STRING,
        allowNull: true,
        defaultValue: null,
      },
      item_discount_amount: {
        type: STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      // approve_artwork: {
      //   type: Sequelize.ENUM('0', '1'),
      //   allowNull: false,
      //   defaultValue: '0',
      //   comment: '(0=not approved, 1=approved)'
      // },
      shipment_status: {
        type: STRING(50),
        allowNull: true,
        defaultValue: null,
      },
      is_review: {
        type: ENUM("0", "1"),
        allowNull: false,
        defaultValue: "0",
        
      },
      review_status: {
        type: ENUM("0", "1", "2"),
        allowNull: false,
        defaultValue: "0",
        comment: "(0=Email not sended, 1=Email sended, 2=Review submited)",
      },
      review_date: {
        type: DATE,
        allowNull: true,
      },
      review_received_date: {
        type: DATE,
        allowNull: true,
      },
      email_sent_date: {
        type: DATE,
        allowNull: true,
      },
      email_reminder_date: {
        type: DATE,
        allowNull: true,
      },
      email_reminder_count: {
        type: INTEGER(5),
        allowNull: true,
        defaultValue: 0,
      },
      fulfillment_date: {
        type: DATE,
        allowNull: true,
      },
      delivery_date: {
        type: DATE,
        allowNull: true,
      },
      created_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
        allowNull: true,
      },
      updated_at: {
        type: DATE,
        allowNull: true,
      },
    },
    {
      collate: "utf8mb4_unicode_ci",
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ["store_id", "order_id", "line_item_id"],
        },
        {
          index: true,
          fields: ["store_id", "review_date", "review_status"],
        },
      ],
    }
  );
};