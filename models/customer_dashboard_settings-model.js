import { INTEGER, ENUM, JSON } from "sequelize";
export default (sequelize) => {
  return sequelize.define("customer_dashboard_settings", {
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
    is_display: {
      type: ENUM("0", "1"),
      defaultValue: "0"
    },
    customer_dashboard_settings: {
      type: JSON,
      defaultValue: null
    },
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