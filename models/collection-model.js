import { INTEGER, STRING, TEXT, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define(
    "collection",
    {
      id: {
        type: INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
      },
      collection_id: {
        type: STRING(20),
        allowNull: false,
      },
      store_id: {
        type: INTEGER(11),
        references: {
          model: "stores",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      title: {
        type: STRING,
      },
      handle: {
        type: STRING,
      },
      description: {
        type: TEXT,
      },
      updatedAt: {
        type: DATE,
        allowNull: true,
      },
    },
    {
      collate: "utf8mb4_unicode_ci",
      timestamps: false,
    }
  );
};
