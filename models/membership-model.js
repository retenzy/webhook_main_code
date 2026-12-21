import { Sequelize } from 'sequelize';

export default (sequelize) => {
  return sequelize.define(
    'membership',
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      store_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'stores', // assumes you have a stores table
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      plan_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      product_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'products', // assumes you have a products table
          key: 'id',
        },
        onDelete: 'SET NULL',
      },
      duration: {
        type: Sequelize.INTEGER, // store in days (e.g. 30 = 30 days)
        allowNull: false,
      },
      is_active: {
        type: Sequelize.TINYINT,
        allowNull: true,
      },
    },
    {
      tableName: 'memberships',
      collate: 'utf8mb4_unicode_ci',
      timestamps: true, // will add createdAt, updatedAt
    }
  );
};
