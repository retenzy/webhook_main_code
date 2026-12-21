import { INTEGER, STRING, TEXT, ENUM } from "sequelize";
export default (sequelize) => {
  return sequelize.define("integration", {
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
    app: {
      type: STRING(30),
      defaultValue: null
    },
    credential: {
      type: TEXT,
      defaultValue: null
    },
    otherData: {
      type: TEXT,
      defaultValue: null
    },
    is_connected: {
      type: ENUM('1', '0'),
      defaultValue: '0'
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ['store_id', 'app']
        }
      ]
    })
};