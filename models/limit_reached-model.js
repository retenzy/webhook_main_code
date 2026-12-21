import { INTEGER, STRING, ENUM ,DATE} from "sequelize";
export default  (sequelize) => {
  return sequelize.define(
    "limit_reached",
    {
      id: {
        type: INTEGER(11),
        primaryKey: true,
        autoIncrement: true,
      },
      store_id: {
        type: INTEGER(11),
        allowNull: false,
        references: {
          model: "stores",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      type: {
        type: STRING(30),
        defaultValue: "email",
        comment: "(limit reached for email,order,customer)",
      },
      mail_sent_date: {
        type: DATE,
        allowNull: true,
      },
      is_mail_sent: {
        type: ENUM("0", "1"),
        defaultValue: "0",
      },
      created_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
        allowNull: true,
      },
    },
    {
      collate: "utf8mb4_unicode_ci",
      timestamps: false,
    }
  );
};
