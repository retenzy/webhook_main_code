import { INTEGER, STRING, DataTypes } from "sequelize";

export default (sequelize) => {
  return sequelize.define("platform", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: STRING
    },
    status: {
      type: DataTypes.ENUM('Active', 'Inactive', 'Beta'),
      allowNull: false,
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: false,
    });
};