import { INTEGER, STRING, JSON, ENUM, DATEONLY, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define(
    "offer",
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
      name: {
        type: STRING,
        allowNull: false,
      },
      product_id: {
        type: JSON,
        allowNull: false,
        references: {
          model: "products",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      variant: {
        type: JSON,
        allowNull: true,
        references: {
          model: "products",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      customer_ids: {
        type: JSON,
        allowNull: true,
      },
      discount_value: {
        type: STRING(20),
        allowNull: false,
      },
      type: {
        type: ENUM("fixed", "percentage"),
        allowNull: false,
      },
      is_active: {
        type: ENUM("0", "1", "2"),
        allowNull: false,
      },
      is_draft: {
        type: STRING(20),
      },
      start_date: {
        type: DATEONLY,
        allowNull: false,
      },

      end_date: {
        type: DATEONLY,
        allowNull: true,
      },
      start_time: {
        type: STRING(20),
        default: "0.00",
      },
      end_time: {
        type: STRING(20),
        default: "0.00",
      },
      banner_img: {
        type: STRING,
        default: null,
      },
      deal_url: {
        type: STRING,
        default: null,
      },
      deal_type:{
        type: ENUM("all", "selected","page"),
        allowNull: false,
        default: "all",
      },
      page_settings:{
        type: JSON,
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
    }
  );
};
