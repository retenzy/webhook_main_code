import { INTEGER, STRING, ENUM, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("draft_order", {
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
      onDelete: 'CASCADE',
    },
    draft_order_id: {
      type: STRING(20),
      allowNull: false
    },
    customer_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    customer_email: {
      type: STRING(100),
      allowNull: false,
    },
    amount: {
      type: STRING(30),
    },
    status: {
      type: ENUM("pending", "completed"),
      defaultValue: "pending"
    },
    draftorder_created_at: {
      type: DATE
    },
    draftorder_updated_at: {
      type: DATE,
      allowNull: true,
    },
    credit: {
      type: INTEGER(20),
    },
    created_at: {
      type: DATE,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
      allowNull: true
    },
    updated_at: {
      type: DATE,
      allowNull: true
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
    })
};