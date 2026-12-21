import { INTEGER, STRING, TEXT } from "sequelize";
export default (sequelize) => {
  return sequelize.define("review_settings", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    store_id: {
      type: INTEGER(11),
      defaultValue: null,
      references: {
        model: 'stores',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    key: {
      type: STRING(30),
      defaultValue: null
    },
    value: {
      type: TEXT,
      defaultValue: null
    },
    otherData: {
      type: TEXT,
      defaultValue: null
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ['store_id', 'key']
        }
      ]
    })
};