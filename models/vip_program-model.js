import { INTEGER, STRING, DATE, BOOLEAN, DataTypes } from "sequelize";

export default (sequelize) => {
  return sequelize.define(
    "vip_program",
    {
      id: {
        type: INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
      },

      store_id: {
        type: INTEGER(11),
        allowNull: false,
        references: {
          model: "stores",
          key: "id",
        },
        onDelete: "CASCADE",
      },

      program_name: {
        type: STRING(100),
        allowNull: false,
      },

      milestoneType: {
        type: STRING(100),
        allowNull: false,
      },

      started_at: {
        type: DATE,
        allowNull: false,
      },

      expired_at: {
        type: STRING(100),
        allowNull: true,
      },

      created_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
        allowNull: true,
      },

      updated_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
        allowNull: true,
      },

      is_active: {
        type: BOOLEAN,
        defaultValue: true,
        allowNull: false,
      },

      icon: {
        type: STRING(100),
        allowNull: false,
      },
    },
    {
      tableName: "vip_program",
      collate: "utf8mb4_unicode_ci",

      // Enable Sequelize timestamps, but use custom field names
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",

      indexes: [
        { fields: ["store_id"] },
        { unique: true, fields: ["store_id", "program_name"] },
      ],
    }
  );
};
