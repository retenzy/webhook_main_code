import { INTEGER, STRING, DATE, BOOLEAN } from "sequelize";

export default (sequelize) => {
  return sequelize.define("referrals", {
    id: {
      type: INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    store_id: {
      type: INTEGER,
      allowNull: false,
      references: {
        model: 'stores',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    referral_sender_id: {
      type: INTEGER,
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    referral_receiver_id:  {
      type: INTEGER,
      allowNull: false,
      references: {
        model: 'customers',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    referral_type: {
      type: STRING,
      allowNull: false,
    },
    referrer_rewarded: {
      type: BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    receiver_rewarded: {
      type: BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    created_at: {
      type: DATE,
      allowNull: true,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
    },
    updated_at: {
      type: DATE,
      allowNull: true,
    },
  }, {
    collate: 'utf8mb4_unicode_ci',
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['store_id'], // ⚠️ This makes store_id unique — remove if multiple referrals per store are allowed
      },
    ],
  });
};
