import { INTEGER, ENUM, STRING, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define("credit-redeems", {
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
    redeem_type: {
      type: ENUM('social-media'),
      allowNull: false
    },
    target: {
      type: STRING,
      allowNull: false
    },
    target_value: {
      type: STRING,
      defaultValue: null,
    },
    redeemer_id: {
      type: INTEGER(11),
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    redeemer_email: {
      type: STRING,
      allowNull: false,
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