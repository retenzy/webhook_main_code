import db from "../models/index.js";
import { EMAIL, defaultImage } from "../config.js";
import { Op } from "sequelize";
import { customerData } from "./customer.js";
import sgMail from "@sendgrid/mail";
import {
  decrypt,
  reviewRequestMailTamplate,
  customername,
  insertEmailLogs,
} from "../helper/helper_functions.js";

export async function reviewRequestFunc(data) {
  try {
    // data = { shop:username,domain,store_id,customer_id,line_items:[{line_item_id,product_id,review_status}]}
    console.log("data=>>>>", data);
    let orderItems = [];
    let products = [];

    for (let item of data.line_items) {
      //findAll product details
      orderItems.push(item.line_item_id); // line item array
      if (item.review_status == "0") {
        let responseData = await db.Products.findOne({
          where: { store_id: data.store_id, product_id: item.product_id },
          attributes: ["id", "title", "product_id", "handle", "description"],
          include: [
            {
              model: db.ProductImages,
              attributes: ["image_url"],
              limit: 1,
            },
          ],
        });
        if (responseData) {
          // product objcet
          let object = {
            handle: responseData.handle,
            product_id: responseData.product_id,
            description: responseData.description,
            title: responseData.title,
            image_url: responseData.product_images[0]
              ? responseData.product_images[0].image_url
              : null,
            line_item_id: item.line_item_id,
          };
          products.push(object);
        }
      }
    }
    if (orderItems.length > 0 && products.length > 0) {
      console.log("data before maiobjectl===>", data);
      let customerResponse = await db.Customers.findOne({
        where: { store_id: data.store_id, customer_id: data.customer_id },
        attributes: ["first_name", "last_name", "customer_email"],
      });

      console.log("customerResponse", customerResponse);
      if (customerResponse && customerResponse.customer_email) {
        let customer_name = customername(
          customerResponse.first_name,
          customerResponse.last_name
        );
        let mailObject = {
          store_id: data.store_id,
          shop: data.shop,
          customer_email: customerResponse.customer_email,
          order_name: data.order_name,
          domain: data.domain,
          first_name: customer_name,
          products: products,
          customer_id: data.customer_id,
        };
        console.log("mail object===>", mailObject);
        let mail_sended = await reviewRequest(mailObject);
        if (mail_sended.status) {
          await insertEmailLogs(
            mailObject.store_id,
            "review",
            "auto",
            new Date(),
            `Send by lambda | order: ${mailObject.order_name} | customer: ${mailObject.customer_email}`
          );
          await db.OrderItems.update(
            {
              review_status: "1",
              email_sent_date: new Date(),
              review_date: new Date(),
            },
            { where: { line_item_id: { [Op.in]: orderItems } } }
          );
        }
      }
    }
    return { status: true, message: "SUCCESS" };
  } catch (error) {
    console.log("error reviewRequestFunc", error);
    return { status: true, message: "INTERNAL_SERVER_ERROR" };
  }
}

export async function reviewRequest(mailObject) {
  try {
    const { html, status } = await reviewRequestMailTamplate(
      mailObject,
      "email_request_template"
    );
    if (!status) throw new Error("HTML not found");
    const sendgridObject = {
      to: `${mailObject.customer_email}`,
      from: `${mailObject.shop} <${EMAIL.SENDERMAIL}>`,
      subject: `Hey ${mailObject.first_name}! Order placed review`,
      html: html,
    };
    let response = await sendgridSendMail(sendgridObject);
    console.log("sendgridObject:", sendgridObject);
    console.log("Status", response.status);
    if (!response.status) throw new Error(response.error);
    return { status: true, message: "SUCCESS" };
  } catch (error) {
    console.log("error reviewRequest", error);
    return { status: false, error };
  }
}

export async function sendCreateCustomerEmail(mailObject) {
  try {
    let { store_id, shop, domain, body, mail } = mailObject;
    console.log("mail object:", mailObject);
    let { customer_email, customer_id } = body;
    console.log("customer_id: ", customer_id);

    let customerdetails = await customerData(store_id, customer_id);
    if (!customerdetails.status) {
      return customerdetails;
    }

    let customer = customerdetails.data;
    let customer_name = customername(customer.first_name, customer.last_name);

    const sendgridObject = {
      to: `${customer_email}`,
      from: `${shop} <${EMAIL.SENDERMAIL}>`,
      subject: `Welcome to ${shop}`,
      html: `<html>
      <head>
      <style>
               .container {
      max-width: 50%;
            margin:0 auto;
            text-align: center;
            background-color: #f8f8f8;
            padding: 20px;
            border-radius: 10px;
      }
          @media only screen and (max-width: 600px) {
            .container {
                max-width: 100%;
            }
        }
      </style>
      </head>
<body>
        <div class="container">
            <h1>Thank You </h1>
            <p>Dear <b>${customer_name}</b>,</p>
            <p>We extend our warmest greetings and express our sincere gratitude for choosing <strong>${shop}</strong> as your preferred shopping destination.</p>
            <p>Thank you for creating an account with us. As a valued community member, you now have exclusive access to a range of benefits designed to enhance your shopping experience.</p>
            <div>
                <a href="https://${domain}/account" style='text-decoration: none;
            font-size: 14px;
            background-color: black;
            color: white;
            text-decoration: none;
            padding: 8px 20px;
            display: inline-block;
            margin-top: 15px;'><strong>Shop Now</strong></a>
            </div>
                        <p>please do not hesitate to send an email to ${mail} if you have any questions at all.</p>
            <p>Many Thanks</p>
            <p>Team ${shop}</p>
        </div>
        <p style='font-size: 12px; color:#747474; text-align:center'>Sent by <a href="https://retenzy.com/" style='color:black;'>Retenzy</a> on behalf of ${shop} </p>
</body>
</html>`,
    };

    console.log("sendgridObject: ", sendgridObject);

    let response = await sendgridSendMail(sendgridObject);
    console.log("Status", response.status);
    if (!response.status) throw new Error(response.error);
    return { status: true, message: "SUCCESS" };
  } catch (error) {
    console.log("error,sendCreateCustomerEmail ", error);
    return { status: false, message: "Internal server error" };
  }
}

export async function sendCreateOrderEmail(mailObject) {
  try {
    let {
      customer_email,
      store_id,
      order_name,
      cusotmer_state,
      shop,
      domain,
      mail,
      body,
      customer_id,
    } = mailObject;
    // let { store_id, customer_id } = body
    console.log("mailObject:", mailObject);
    console.log("in sendCreateOrderEmail");
    let customerdetails = await customerData(store_id, customer_id);
    console.log("customerdetails", customerdetails);
    if (!customerdetails.status) {
      return customerdetails;
    }

    let customer = customerdetails.data;
    let customer_name = customername(customer.first_name, customer.last_name);

    const sendgridObject = {
      to: `${customerdetails.data.customer_email}`,
      from: `${shop} <${EMAIL.SENDERMAIL}>`,
    };
    if (cusotmer_state == "enabled") {
      sendgridObject.subject = `${shop} | Action Required`;
      sendgridObject.html = `<html>

<head>
    <style>
        .container {
            max-width: 50%;
            margin: 0 auto;
            text-align: center;
            background-color: #f8f8f8;
            padding: 20px;
            border-radius: 10px;
        }

        @media only screen and (max-width: 600px) {
            .container {
                max-width: 100%;
            }
        }
    </style>
</head>

<body>
      <div class="container">
        <h1> Order Confirmation </h1>
    <p>Hey <b>${customer_name},</b></p>
    <p>Thank you for your recent purchase with us! Your order for ${order_name} has been received. </p>
    <p>We also thank you for creating an account as well. This is critical to you getting the most out of your experience and purchase. </p>
    <div>
      <p>You can follow the status of your order by clicking the button below: </p>
        <a href="https://${domain}/account#/orders" style="text-decoration: none;
            background-color: black;
            color: white;
            text-decoration: none;
            padding: 8px 20px;
            display: inline-block;
            margin-top: 15px;">
           <b> View order status </b>
        </a>
    </div>
              <p style='font-size: 14px;'>Tracking Details for your Order will also be visible on your order status page once the dispatch is done.</p>
       <p> If there's anything else you need answers to, please do not hesitate to send an email to ${mail} if you have any questions at all.</p>
        <p>Many thanks,</p>
        <p>${shop}</p> 
   </div>
      <p style='font-size: 12px; color:#747474; text-align:center'>Sent by <a href="https://retenzy.com/" style='color:black;'>Retenzy</a> on behalf of ${shop} </p>
</body>

</html>`;
    } else {
      sendgridObject.subject = `${shop} | Action Required For Order ${order_name}`;
      sendgridObject.html = `<html>

<head>
    <style>
        .container {
            max-width: 50%;
            margin: 0 auto;
            text-align: center;
            background-color: #f8f8f8;
            padding: 20px;
            border-radius: 10px;
        }

        @media only screen and (max-width: 600px) {
            .container {
                max-width: 100%;
            }
        }
    </style>
</head>

<body>
    <div class="container">
        <h1> Order Confirmation </h1>
        <p>Hey <b> ${customer_name},</b></p>
        <p>Thank you for your recent purchase with us! Your order for ${order_name} has been received. </p>
        <p>The next step is to create an account where we will send you all the updates about your order.</p>
        <p>You will also receive exclusive deals that you will only findAll there.</p>
        <p>To create an account, simply visit our website and click on the "Create Account" button
        </p>
        <div class="product-button">
            <a href="https://${domain}/account/register" style="text-decoration: none;
            background-color: black;
            color: white;
            text-decoration: none;
            padding: 8px 20px;
            display: inline-block;
            margin-top: 15px;">
                <b>Create account </b>
            </a>
        </div>
        <p> If there's anything else you need answers to, please do not hesitate to send an email to ${mail} at all.</p>
        <p>Many thanks,</p>
        <p>Team ${shop}</p>
    </div>
          <p style='font-size: 12px; color:#747474; text-align:center'>Sent by <a href="https://retenzy.com/" style='color:black;'>Retenzy</a> on behalf of ${shop} </p>
</body>

</html>
        `;
    }

    let response = await sendgridSendMail(sendgridObject);
    console.log("sendgridSendMail response: ", sendgridObject);
    if (!response.status) throw new Error(response.error);
    return { status: true, message: "SUCCESS" };
  } catch (error) {
    console.log("error,sendCreateOrderEmail ", error);
    return { status: false, message: "Internal server error" };
  }
}

export async function sendgridSendMail(tepmlateObject) {
  try {
    // let sendGridData = await db.Integration.findOne({
    //   where: { store_id: null, app: "sendgrid" },
    // });
    // if (sendGridData) {
    //   console.log(sendGridData.credential);
    //   let key =
    //   sgMail.setApiKey(key);
    let sendgridData = await getSendGridDetails(Obj.store.id);
    sgMail.setApiKey(sendgridData.apikey);
    let template = {
      to: `${tepmlateObject.to}`,
      from: `${tepmlateObject.from}`,
      subject: `${tepmlateObject.subject}`,
      html: `${tepmlateObject.html}`,
      bcc: EMAIL.BCC_MAIL,
    };
    // if (sendgridData?.suppression_id) {
    //   template.asm = {
    //     group_id: sendgridData?.suppression_id, // Replace with your Unsubscribe Group ID
    //   };
    // }
    if (parseInt(sendgridData?.suppression_id)) {
      template.asm = {
        group_id: parseInt(sendgridData?.suppression_id), // Replace with your Unsubscribe Group ID
      };
    }

    if (tepmlateObject.cc) template.cc = tepmlateObject.cc;

    let response = await sgMail.send(template);

    console.log("sendSengridMail response: ", response);
    if (response.error) throw new Error("Mail not sended");

    return { status: true, message: "SUCCESS" };
  } catch (error) {
    console.log("error sendgridSendMail", error.response.body || error);
    return { status: false, message: "Internal server error" };
  }
}

//coment this code after testing
export async function sendgridSendDynamicMail(Obj) {
  console.log("inside sendgridSendDynamicMail");
  try {
    let sendgridData = await getSendGridDetails(Obj.store.id);
    sgMail.setApiKey(sendgridData.apikey);
    console.log("beforee data from getmail template");
    let data = await getMailTemplate(Obj);
    console.log("data from getmail template", data);
    // let template = {
    //   to: Obj.referTo ? `${Obj.referTo}` : `${Obj.customer?.customer_email || Obj.customer?.email}`,
    //   from: `${sendgridData.sender_mail}`,
    //   subject: `${data.subject}`,
    //   html: `${data.html}`,
    // };
    // if (Obj.cc) template.cc = Obj.cc;
    let sender_mail = Obj.store?.sender_name ? Obj.store?.sender_name.split(" ").join("").toLowerCase() : ""

    let template = {
      to: Obj.referTo
        ? `${Obj.referTo}`
        : `${Obj.customer?.customer_email || Obj.customer?.email}`,
      from: {
        // email: `${sendgridData.sender_mail}`,
        email: `${sender_mail || 'store'}@retenzy.app`,
        name: Obj.store?.sender_name,
      },
      subject: `${data.subject}`,
      html: `${data.html}`,
      bcc: EMAIL.BCC_MAIL,
    };

    if (Obj.store.support_email) template.replyTo = Obj.store.support_email;
    if (Obj.cc) template.cc = Obj.cc;
    if (Obj?.category) template.category = Obj?.category;
    if (Obj?.customArgs) template.customArgs = Obj?.customArgs;

    // if (sendgridData?.suppression_id) {
    //   template.asm = {
    //     group_id: sendgridData?.suppression_id, // Replace with your Unsubscribe Group ID
    //   };
    // }

    // if (parseInt(sendgridData?.suppression_id)) {
    //   template.asm = {
    //     group_id: parseInt(sendgridData?.suppression_id), // Replace with your Unsubscribe Group ID
    //   };
    // }

    console.log("Obj.store.support_email==", Obj.store.support_email);
    console.log("template object==", template);
    let response = await sgMail.send(template);
    console.log("sengrid dynamic Mail response: ", response);
    if (response.error)
      console.log("error in sendgridSendDynamicMail", response.error);
    if (response.error) throw new Error("Mail not sended");
    // }
    return {
      status: true,
      message: "SUCCESS",
      message_id: response[0]?.headers["x-message-id"],
      email_client: sendgridData?.email_client,
    };
  } catch (error) {
    console.log("error in sendgridSendDynamicMail", error);
    return { status: false, message: "Internal server error" };
  }
}

export async function getSendGridDetails(store_id) {
  try {
    console.log("store id inside getSendGridDetails", store_id);
    let sendgridObj = {};
    let integration;
    let email_client = "Sendgrid";
    integration = await db.Integration.findOne({
      where: { store_id: store_id, app: "sendgrid" },
    });
    if (!integration) {
      integration = await db.Integration.findOne({
        where: { store_id: null, app: "sendgrid" },
      });
      email_client = "Retenzy";
    }
    console.log("integrationnn", integration);
    if (integration) {
      let data = JSON.parse(integration.dataValues.otherData);
      sendgridObj.sender_id = data.sender_id;
      sendgridObj.suppression_id = data.suppression_id;

      sendgridObj.sender_mail = data.sender_mail;

      sendgridObj.apikey = JSON.parse(
        decrypt(integration.dataValues.credential)
      );
    }
    sendgridObj.email_client = email_client;
    return sendgridObj;
  } catch (error) {
    console.log("error in getSendGridDetails", error);
    throw new Error(error);
  }
}

export function getProductsHtml(mailObject) {
  try {
    let html = `<div  style="flex-wrap: wrap; display: flex; justify-content: space-evenly; padding: 4% 2% 2% 2%;">`;
    mailObject.products.map((product, index) => {
      html += `
        <div style="border: 2px solid #e5e2e2; border-radius: 4px; overflow: hidden; line-height:normal; width: 40%;
    margin-bottom: 2%;">
          <img alt='image_${index}'
            src="${product.image_url ? product.image_url : defaultImage}"
            style=" width: 120px; height:160px; max-height: 200px; object-fit: cover; border-radius: 4px;">
          <div >
            <p style="font-family: Arial; color: #010101; font-size: 14px; margin: 8px 0; text-align: center; padding:2% 4%">${product.title
        }</p>
            <div style="text-align: center;font-size: 14px;font-family: Arial; padding-bottom:4%">
              <a href="${product.product_url ? product.product_url : null
        }" target="_blank" style="display: inline-block; text-decoration: none; background-color: black; color: #FFFFFF; border-radius: 4px; padding: 8px 16px;">Write Review</a>
            </div>
          </div>
        </div>`;
    });
    html += `</div>`;
    return html;
  } catch (error) {
    console.log("getProductsHtml,error", error);
    return { success: false, error: error?.message || error };
  }
}

export async function getProductsHtmlForDeal(product_ids, store, isTestMail) {
  try {
    let productResponse;
    if (isTestMail) {
      productResponse = await db.Products.findAll({
        where: { store_id: store.id },
        attributes: ["id", "product_id", "title", "handle"],
        include: [
          {
            model: db.ProductVariants,
            attributes: ["id", "title", "price", "variant_id"],
            include: {
              model: db.ProductImages,
              attributes: ["image_url"],
            },
          },
        ],
        limit: 4,
      });
    } else {
      productResponse = await db.Products.findAll({
        where: { id: product_ids, store_id: store.id },
        attributes: ["id", "product_id", "title", "handle"],
        include: [
          {
            model: db.ProductVariants,
            attributes: ["id", "title", "price", "variant_id"],
            include: {
              model: db.ProductImages,
              attributes: ["image_url"],
            },
          },
        ],
      });
    }

    let html = `<div style="display: flex; flex-wrap: wrap;  padding: 4% 2% 2% 2%; justify-content: space-evenly;">`;
    productResponse.slice(0, 4).forEach((product, index) => {
      html += `
        <div style="border: 2px solid #e5e2e2; border-radius: 4px; overflow: hidden; line-height:normal; width: 40%;
    margin-bottom:2%;">
          <img alt='image_${index}'
            src="${product.product_variants[0].product_image?.image_url
          ? product.product_variants[0].product_image?.image_url
          : defaultImage
        }"
            style=" width: 120px; height:160px; max-height: 200px; object-fit: cover; border-radius: 4px;">
          <div >
            <p style="font-family: Arial; color: #010101; font-size: 14px; margin: 8px 0; text-align: center; padding:2% 4%">${product.title
        }</p>
            <div style="text-align: center;font-size: 14px;font-family: Arial; padding-bottom:4%">
              <a href="https://${store.domain
        }/account#/deals" target="_blank" style="display: inline-block; text-decoration: none; background-color: black; color: #FFFFFF; border-radius: 4px; padding: 8px 16px;">Buy Now</a>
            </div>
          </div>
        </div>`;
    });

    // If there are exactly 3 products, add an empty div to center the last one
    if (productResponse.length === 3) {
      html += '<div style="visibility: hidden;"></div>';
    }

    html += `</div>`;
    return html;
  } catch (error) {
    console.log("getProductsHtml, error", error);
    return { success: false, error: error?.message || error };
  }
}

export async function getMailTemplate(data) {
  try {
    // Fetch the HTML template and necessary data in a single query
    let html, subject, campaign_name;
    if (!data.isTestMail) {
      let htmlTemplate = await db.EmailTemplates.findOne({
        where: {
          store_id: data.store.id,
          template_key: data.type,
          is_active: "1",
        },
      });
      // If template is not found for specific store, fetch from default
      if (!htmlTemplate) {
        htmlTemplate = await db.EmailTemplates.findOne({
          where: {
            store_id: null,
            template_key: data.type,
          },
        });
      }
      // If template not found at all, return an error
      if (!htmlTemplate) {
        throw new Error("Template not found");
      }
      html = htmlTemplate.dataValues.value;
      subject = htmlTemplate.dataValues.subject;
      campaign_name = htmlTemplate.dataValues.campaign_name;
    } else {
      (html = data.html),
        (subject = data.subject),
        (campaign_name = "Test Mail Campaign");
    }

    const updatedHtmlTemplate = await replaceVariablesInTemplate(html, data);

    if (
      typeof updatedHtmlTemplate === "object" &&
      !updatedHtmlTemplate.success
    ) {
      throw new Error(updatedHtmlTemplate.error);
    }
    const updatedSubject = await replaceVariablesInTemplate(subject, data);
    if (typeof updatedSubject === "object" && !updatedSubject.success) {
      throw new Error(updatedSubject.error);
    }
    return {
      subject: updatedSubject,
      html: updatedHtmlTemplate,
      campaign_name,
      success: true,
    };
  } catch (error) {
    console.log("error in getMailTemplate", error);
    return { success: false, error: error?.message || error };
  }
}

const replaceVariablesInTemplate = async (htmlTemplate, data) => {
  try {
    const variableRegex = /{{([^}]+)}}/g;
    let match;
    const variables = [];
    while ((match = variableRegex.exec(htmlTemplate)) !== null) {
      variables.push(match[1]);
    }

    let updatedTemplate = htmlTemplate;
    for (const variable of variables) {
      const value = await getValueForVariable(variable, data);
      if (typeof value === "object" && !value.success) {
        throw new Error(value.error);
      }

      updatedTemplate = updatedTemplate.replace(`{{${variable}}}`, value);
    }
    return updatedTemplate;
  } catch (error) {
    console.log("errror in replaceVariablesInTemplate", error.message);
    return { success: false, error: error?.message || error };
  }
};

const getValueForVariable = async (variable, data) => {
  try {
    let { store, rule, deal, customer, order, products, vip, isTestMail } = data;
    switch (variable) {
      case 'store_name':
        return store?.username || '';
      case 'store_domain':
        return (store?.main_domain ? store?.main_domain : store?.domain) || '';
      case 'store_currency':
        return store?.currency || '';
      case 'store_currency_format':
        return store?.currency_format || '';
      case 'reward_point':
        return rule?.point || '';
      case 'reward_comment':
        return rule?.comment || '';
      case 'reward_name':
        return rule?.rule_type
          ? rule?.rule_type.charAt(0).toUpperCase() + rule?.rule_type.slice(1)
          : '';
      case 'reward_expire_in_days':
        return rule?.expiry_days || '';
      case 'reward_order_amount':
        return rule?.value || '';
      case 'reward_order_quantity':
        return rule?.value || '';

      case 'discount_coupon_value':
        return rule?.discount_coupon_value || '';
      case 'discount_condition':
        return rule?.discount_condition || '';
      case 'discount_coupon':
        return rule?.discount_coupon || '';
      case 'min_point_to_redeem':
        return store?.min_reward_to_redeem || '';
      case 'max_point_to_redeem':
        return store?.max_reward_to_redeem || '';
      case 'one_point_eq_to_amount':
        return store?.reward_redeem_amount || '';
      case 'min_cart_amount_to_redeem':
        return store?.min_cart_amount_to_redeem || '';
      case 'deal_name':
        return deal?.name || '';
      case 'deal_discount':
        return deal?.discount_value || '';
      case 'deal_discount_type':
        return deal?.type || '';
      case 'deal_expiry_date':
        return deal?.end_date?.split('T')[0] || '';
      case 'deal_expiry_time':
        return deal?.end_time || '';
      case 'deal_start_date':
        return deal?.start_date?.split('T')[0] || '';
      case 'deal_start_time':
        return deal?.start_time || '';
      case 'customer_email':
        return customer?.customer_email || '';
      case 'customer_name':
        return (
          `${customer?.first_name || ''} ${customer?.last_name || ''}`.trim() ||
          ' '
        );
      case 'customer_first_name':
        return customer?.first_name || 'User';
      case 'order_name':
        return order?.name || '';
      case 'order_amount':
        return order?.price || '';
      case 'tier_name':
        return vip?.tier_name.name || '';
      case 'order_discount':
        return order?.discount || '';
      case 'products':
        if (deal && deal?.product_id.length) {
          let data = await this.getProductsHtmlForDeal(
            deal.product_id,
            store,
            isTestMail
          );
          if (typeof data === 'object' && !data.success) {
            throw new Error(data.error);
          }
          return data ? data : '';
        } else if (!deal?.product_id?.length && isTestMail) {
          let data = this.getProductsHtml({ products, store });
          if (typeof data === 'object' && !data.success) {
            throw new Error(data.error);
          }
          return data ? data : '';
        } else {
          return products ? products : '';
        }
      default:
        return '';
    }

  } catch (error) {
    console.log('error in getValueForVariableww', error.message);
    return { success: false, error: error?.message || error };
  }
};
