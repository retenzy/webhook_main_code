import { INTEGER, STRING } from "sequelize";

export default (sequelize) => {
  return sequelize.define("plan_features", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
      unique: true
    },
    key: {
      type: STRING,
      allowNull: false,
    },
    name: {
      type: STRING,
      allowNull: false,
    },
    description: {
      type: STRING,
      allowNull: true,
      defaultValue: null
    },
    plan_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'pricing_plans',
        key: 'id'
      },
      onDelete: 'CASCADE',
    }
  },
  {
    collate: 'utf8mb4_unicode_ci',
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['key', 'plan_id']
      }
    ]
  });
};