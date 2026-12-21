import { INTEGER, TEXT } from "sequelize";
export default (sequelize) => {
  return sequelize.define("installed_themes", {
    id: {
      type: INTEGER(11),
      primaryKey: true,
      autoIncrement: true,
      unique: true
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
    theme_ids: {
      type: TEXT,
      allowNull: false
    },
    script_tag_ids: {
      type: TEXT
    }
  },
    {
      collate: 'latin1_swedish_ci',
      timestamps: false,
    })

};