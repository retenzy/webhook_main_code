import { INTEGER, STRING, DATE } from "sequelize";

export default (sequelize) => {
  return sequelize.define("superadmins", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    password: {
      type: STRING,
      allowNull: false
    },
    email: {
      type: STRING(320),
      allowNull: false
    },
    created_at: {
      type: DATE,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
      allowNull: true
    },
    updated_at: {
      type: DATE,
      allowNull: true,
      defaultValue: null
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false
    });
};