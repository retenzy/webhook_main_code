import { BIGINT, STRING, DATE } from "sequelize";

export default (sequelize) => {
  return sequelize.define(
    "vip_customer",
    {
      id: {
        type: BIGINT.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },

      customer_id: {
        type: STRING(50),
        allowNull: false,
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

      tier_id: {
        type: BIGINT.UNSIGNED,
        allowNull: false,
        references: {
          model: "vip_tiers",
          key: "id",
        },
      },

      created_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
        allowNull: true,
      },

      expire_at: {
        type: DATE,
        defaultValue: null,
        allowNull: true,
      },

      points: {
        type: STRING(100),
        allowNull: false,
        defaultValue: "0",
      },

      updated_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
        allowNull: true,
      },
    },
    {
      tableName: "vip_customers",
      collate: "utf8mb4_unicode_ci",
      timestamps: false,

      indexes: [
        { fields: ["customer_id"] },
        { fields: ["vip_program_id"] },
        { fields: ["tier_id"] },
      ],
    }
  );
};
