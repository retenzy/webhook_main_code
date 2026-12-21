import { config } from "dotenv";
config();
// dotenv.config({
//     path: `./local.env`
// });
export const NODE_ENV = process.env.NODE_ENV;
export const HOST = process.env.HOST;
export const PORT = process.env.PORT;
export const JWT_TOKEN = process.env.JWT_TOKEN;
export const shopify = {
  api_key: process.env.api_key,
  secret_key: process.env.secret_key,
  redirect_url: process.env.redirect_url,
  scopes: process.env.scopes,
  private_app_scopes: process.env.private_app_scopes,
  appUrl: process.env.appUrl,
  webhookUrl: process.env.webhookUrl,
  api_version: process.env.api_version,
  privateWebhookUrl: process.env.privateWebhookUrl,
};
// export const CUSTOM_PLAN = {
//     mail_id: process.env.mail_id
// };
export const script_urls = {
  review: process.env.review,
  rating: process.env.rating,
};
export const database = {
  host: process.env.db_host,
  user: process.env.db_user,
  password: process.env.db_password,
  db: process.env.db_name,
  dialect: process.env.db_dialect,
  logging: process.env.db_logging,
  pool: {
    max: 1,
    min: 0,
    acquire: 10000,
    idle: 10000,
  },
};
export const defaultImage = process.env.defaultImage;
export const KLAVIYO = {
  klaviyo_url: process.env.klaviyoUrl,
};
export const redis = {
    url: process.env.cache_db_url,
  };
export const EMAIL = {
  SENDERMAIL: process.env.EMAIL,
  BCC_MAIL: process.env.BCC_MAIL,
};
export const CUSTOM_PLAN = {
  mail_id: process.env.contact_mail_id,
  cc_mail_id: process.env.cc_mail_id,
  BCC_MAIL: process.env.BCC_MAIL,
};
export const orderfloAPI = {
  url: process.env.url,
  username: process.env.user_name,
  password: process.env.customer_password,
};
export const AWS = {
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  bucket: process.env.BUCKET,
};
export const sendgrid = {
  apikey: process.env.SENDGRID_API_KEY,
};
export const brevo = {
  api_key: process.env.BREVO_API_KEY,
  install_list_id: process.env.INSTALL_LIST_ID,
};
export const oxylabs = {
  username: process.env.Oxylabs_username,
  password: process.env.Oxylabs_password,
};
export const cryptrPassword = process.env.cryptr_password;
export const cryptoPassword = process.env.crypto_password;
export const extension = {
  extension_id: process.env.extension_id,
  app_name: process.env.app_name,
};

export const firstpromoter_key = process.env.firstpromoter_api_key;
export const review_widget_script = process.env.review_widget_script;
export const rating_widget_script = process.env.rating_widget_script;
