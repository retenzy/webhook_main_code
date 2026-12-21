import { INTEGER, STRING, TEXT, ENUM, DATE } from "sequelize";
export default (sequelize) => {
  return sequelize.define(
    "amazon_reviews",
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
      customer_email: {
        type: STRING,
        allowNull: false,
      },
      customer_name: {
        type: STRING,
      },
      handle: {
        type: STRING,
        allowNull: false,
      },
      product_id: {
        type: STRING(20),
        allowNull: true,
      },
      review: {
        type: TEXT,
      },
      rating: {
        type: INTEGER(5),
      },
      review_images: {
        type: TEXT,
        defaultValue: "",
      },
      source: {
        type: STRING(50),
      },
      status: {
        type: ENUM("published", "hidden"),
        allowNull: false,
      },
      reply: {
        type: STRING(500),
      },
      reply_source: {
        type: STRING,
      },
      reply_date: {
        type: DATE,
      },
      review_date: {
        type: DATE,
      },
      created_at: {
        type: DATE,
        defaultValue: sequelize.literal("CURRENT_TIMESTAMP"),
      },
    },
    {
      collate: "utf8mb4_unicode_ci",
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ["store_id", "customer_name", "customer_email", "handle", "review_date"],
        },
        {
          index: true,
          fields: ["store_id", "handle", "product_id", "status"],
        },
        {
          index: true,
          fields: ["status", "store_id", "review_date"],
        },
        {
          index: true,
          fields: ["rating", "store_id", "review_date"],
        },
        {
          index: true,
          fields: ["store_id", "review_date", "source"],
        },
        {
          index: true,
          fields: ["rating", "store_id", "review_date", "status"],
        },
      ],
    }
  );
};
//-----------------------------------------------------
// const Sequelize = require("sequelize");

// module.exports = (sequelize) => {
//   return sequelize.define("test_amzn_reviews", {
//     id: {
//       type: Sequelize.INTEGER,
//       primaryKey: true,
//       autoIncrement: true,
//     },
//     title: {
//       type: Sequelize.STRING(45),
//     },
//     author: {
//       type: Sequelize.STRING(45),
//     },
//     rating: {
//       type: Sequelize.FLOAT,
//     },
//     text: {
//       type: Sequelize.STRING(45),
//     },
//     date: {
//       type: Sequelize.DATE,
//     },
//     verified_purchase: {
//       type: Sequelize.ENUM('0', '1'),
//     },
//     helpful: {
//       type: Sequelize.INTEGER,
//     },
//     product_id:{
//       type:Sequelize.INTEGER,
//     },
//     is_amzn_review:{
//       type: Sequelize.ENUM('0', '1'),
//     }
    
//   },
//   {
//     timestamps:false
//   }
//   );
// };
