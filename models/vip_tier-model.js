import { INTEGER, BIGINT, STRING, DATE } from "sequelize";

export default (sequelize) => {
  return sequelize.define(
    "vip_tier",
    {
      id: {
        type: BIGINT.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },

      store_id: {
        type: INTEGER,
        allowNull: false,
        references: {
          model: "stores",
          key: "id",
        },
        onDelete: "CASCADE",
      },

      vip_program_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: {
          model: "vip_program",
          key: "id",
        },
        onDelete: "CASCADE",
      },

      tier_name: {
        type: STRING(100),
        allowNull: false,
      },

      milestone: {
        type: STRING(100),
        allowNull: false,
      },

      icon: {
        type: STRING(250),
        allowNull: false,
      },

      created_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
        allowNull: false,
      },

      updated_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
        allowNull: true,
      },
    },
    {
      tableName: "vip_tiers",
      collate: "utf8mb4_unicode_ci",
      timestamps: false,

      indexes: [
        { fields: ["store_id"] },
        { fields: ["vip_program_id"] },
      ],
    }
  );
};
