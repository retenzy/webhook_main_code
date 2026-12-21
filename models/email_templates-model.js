import { INTEGER, STRING, TEXT, JSON, DataTypes } from "sequelize";
export default (sequelize) => {
  return sequelize.define(
    "email_templates",
    {
      id: {
        type: INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
      },
      store_id: {
        type: INTEGER(11),
        defaultValue: null,
        references: {
          model: "stores",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      template_key: {
        type: STRING(30),
        defaultValue: null,
      },
      name: {
        type: STRING(255),
        defaultValue: null,
      },
      value: {
        type: TEXT,
        allowNull: false,
      },
      json_value: {
        type: JSON,
        allowNull: false,
      },
      subject: {
        type: TEXT,
        defaultValue: null,
      },
      campaign_name: {
        type: STRING(255),
        defaultValue: null,
      },
      is_active:{
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
      }
    },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
    }
  );
};