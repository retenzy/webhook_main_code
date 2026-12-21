import { INTEGER, STRING, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("error_log", {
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
    key: {
      type: STRING,
    },
    value: {
      type: STRING,
    },
    error: {
      type: STRING,
    },
    created_at: {
      type: DATE,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
      allowNull: true
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
    })
};