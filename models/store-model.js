import { INTEGER, STRING, TEXT, JSON, DataTypes, DATE } from "sequelize";

// Expiring Shopify token columns. Retenzy-new owns them (same definitions as its
// store.model.js). Read and write them through helper/shopify/token/ only.
const TOKEN_COLUMNS = [
  "newAccessToken",
  "newAccessTokenExp",
  "refreshToken",
  "refreshTokenExp",
  "tokenStatus",
];

export default (sequelize) => {
  return sequelize.define(
    "store",
    {
      id: {
        type: INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
      },
      store_id: {
        type: STRING(14),
        allowNull: false,
      },
      platform_id: {
        type: INTEGER(11),
        allowNull: false,
        references: {
          model: "platforms",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      username: {
        type: STRING,
      },
      sender_name: {
        type: STRING,
      },
      email: {
        type: STRING(320),
      },
      support_email: {
        type: STRING(320),
      },
      domain: {
        type: STRING,
      },
      main_domain: {
        type: STRING,
      },
      social_media: {
        type: JSON,
        defaultValue: null,
      },
      shop_created_at: {
        type: STRING,
      },
      shop_owner: {
        type: STRING,
      },
      api_key: {
        type: STRING(500),
        defaultValue: null,
      },
      token: {
        type: STRING(500),
      },
      iana_timezone: {
        type: STRING,
        defaultValue: null,
      },
      guid: {
        type: STRING(20),
        allowNull: true,
        defaultValue: null,
      },
      status: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=inactive, 1 =active)",
      },
      is_deleted: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      currency: {
        type: STRING(10),
        defaultValue: null,
      },
      currency_format: {
        type: STRING(50) + " CHARSET utf8 COLLATE utf8_general_ci",
        defaultValue: null,
      },
      pricing_plan_id: {
        type: INTEGER(11),
        allowNull: true,
        defaultValue: null,
        references: {
          model: "pricing_plans",
          key: "id",
        },
      },
      is_paid: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      is_freetrial_used: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      is_enable: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "1",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      is_uninstalled: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      is_test_store: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      is_send_mail: {
        type: DataTypes.INTEGER(2),
        defaultValue: "0",
      },
      email_notification: {
        type: STRING,
        defaultValue: "thevital",
      },
      sendgrid_list_id: {
        type: STRING,
      },
      is_private: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      is_script_added: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      stripe_customer_id: {
        type: STRING(50),
      },
      stripe_client_secret: {
        type: STRING(500),
      },
      stripe_payment_connected: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      stripe_payment_connected: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      tags: {
        type: JSON,
        allowNull: true,
        defaultValue: null,
      },
      updated_at: {
        type: DATE,
        allowNull: true,
        defaultValue: null,
      },
      reward_redeem_amount: {
        type: STRING(10),
        defaultValue: 0.25,
      },
      min_reward_to_redeem: {
        type: STRING(10),
        defaultValue: 20,
      },
      max_reward_to_redeem: {
        type: STRING(10),
        defaultValue: 50,
      },
      min_cart_amount_to_redeem: {
        type: STRING(10),
        defaultValue: 100,
      },
      is_redeem_edited: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      reward_expiry_days: {
        type: STRING(10),
        defaultValue: 0,
      },
      email_enable: {
        type: DataTypes.ENUM("0", "1"),
        defaultValue: "0",
        allowNull: false,
        comment: "(0=no,1=yes)",
      },
      test_email_count: {
        type: DataTypes.INTEGER(2),
        defaultValue: "0",
      },
      created_at: {
        type: DATE,
        defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
        allowNull: true
      },
      // Encrypted (Cryptr). TEXT because ciphertext exceeds 255 chars.
      newAccessToken: {
        type: TEXT,
        allowNull: true,
        defaultValue: null,
      },
      newAccessTokenExp: {
        type: DATE,
        allowNull: true,
        defaultValue: null,
      },
      refreshToken: {
        type: TEXT,
        allowNull: true,
        defaultValue: null,
      },
      refreshTokenExp: {
        type: DATE,
        allowNull: true,
        defaultValue: null,
      },
      // legacy | expiring | reauth_required
      tokenStatus: {
        type: STRING(20),
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      collate: "utf8mb4_unicode_ci",
      timestamps: false,
      // Not selected by default: normal store queries keep working before the DB
      // migration has run, and tokens stay out of store rows passed around or logged.
      defaultScope: { attributes: { exclude: TOKEN_COLUMNS } },
    }
  );
};