import { INTEGER, STRING } from "sequelize";
export default (sequelize) => {
  return sequelize.define("setting", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    store_id: {
      type: INTEGER(11),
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
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
    })
};