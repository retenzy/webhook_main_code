import { INTEGER, STRING } from "sequelize";

export default (sequelize) => {
  return sequelize.define("store_tags", {
    tag_id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    tag_name: {
        type: STRING(45),
        allowNull: false, 
    }
  },
    {
      collate: 'utf8mb4_unicode_ci',
      timestamps: true
    });
};