import { INTEGER, STRING, TEXT, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define(
    "email_logs",
    {
      id: {
        type: INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
      },
      store_id: {
        type: INTEGER(11),
        allowNull: true,
        references: {
          model: "stores",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      email_type: {
        type: STRING(100),
      },
      sent_type: {
        type: STRING(100),
        allowNull: false,
      },
      message: {
        type: TEXT,
        defaultValue: null,
        allowNull: true,
      },
      email_sent_date: {
        type: DATE,
        allowNull: true,
      },
      order_id: {
        type: STRING(20), // Nullable, as not all emails are tied to orders
        allowNull: true,
        defaultValue: null,
        references: {
          model: "orders",
          key: "order_id",
        },
      },
      email_message_id: {
        type: STRING(100),
        defaultValue: null,
      },
      email_client: {
        type: STRING(20),
        defaultValue: "The Vital",
      },
      mail_status: {
        type: STRING(20),
        defaultValue: null,
      },
      event_type: {
        type: STRING(20),
        defaultValue: null,
      },
    },
    {
      collate: "utf8mb4_unicode_ci",
      timestamps: false,
    }
  );
};
