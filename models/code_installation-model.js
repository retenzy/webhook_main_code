import { INTEGER, STRING, TEXT } from "sequelize";
export default (sequelize) => {
  return sequelize.define("code_installation", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
    },
    store_id: {
      type: INTEGER(11),
      allowNull: true,
      references: {
        model: 'stores',
        key: 'id'
      },
      onDelete: 'CASCADE',
    },
    key_name: {
      type: STRING(50) , 
      allowNull:false
    },
    value: {
      type: TEXT('long')+ ' CHARSET utf8 COLLATE utf8_general_ci',
    },
  },
  {
    collate:"utf8mb4_general_ci",
    timestamps:false,
  })
};