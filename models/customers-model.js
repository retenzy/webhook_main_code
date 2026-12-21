import { INTEGER, STRING, BOOLEAN, ENUM, DATEONLY, DATE } from "sequelize";

export default (sequelize) => {
  return sequelize.define("customer", {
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
      onDelete: 'CASCADE',
    },
    customer_id: {
      type: STRING(20),
      allowNull: false,
    },
    customer_email: {
      type: STRING(100),
      allowNull: true,
    },
    first_name: {
      type: STRING,
      defaultValue: null,
    },
    last_name: {
      type: STRING,
      defaultValue: null,
    },
    accepts_marketing: {
      type: BOOLEAN,
      defaultValue: false,
    },
    orders_count: {
      type: INTEGER(20),
      defaultValue: 0,
    },
    phone: {
      type: STRING(20),
      allowNull: true,
    },
    country_code: {
      type: INTEGER(44),
      defaultValue: null,
    },
    tags: {
      type: STRING,
      defaultValue: null,
    },
    is_credit: {
      type: ENUM('0', '1'),
      defaultValue: '0',
    },
    date_of_birth: {
      type: DATEONLY,
      allowNull: true,
    },
    gender: {
      type: STRING(8),
    },
    is_member: {
      type: ENUM('0', '1'),
      defaultValue: '0',
    },
    membership_expire_on: {
      type: DATEONLY,  
      allowNull: true,
    },
    member_since: {
      type: DATEONLY,   
      allowNull: true,
    },

    created_at: {
      type: DATE,
      defaultValue: sequelize.literal('CURRENT_TIMESTAMP'),
      allowNull: true,
    },
    updated_at: {
      type: DATE,
      allowNull: true,
    },
  },
  {
    collate: 'utf8mb4_unicode_ci',
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['store_id', 'customer_id'],
      },
    ],
  });
};
