// import db from "./models/index.js";
// import moment from "moment";
// import {
//   checkEmailLimit,
//   sendEventToKlaviyo,
//   sendEventToOmnisend,
//   sendEventToMailchimp,
//   insertEmailLogs,
// } from "./helper/helper_functions.js";
// import { httpResponse } from "./httpResponse.js";
// import { sendCustomerEmail } from "./controller/sendgrid.js";

// // Buffer to store incoming customer requests
// let customerBuffer = [];
// const BATCH_SIZE = 5000; // Process in batches of 5,000
// const BUFFER_TIMEOUT = 1000; // 1 seconds timeout to process buffer if not full
// let processingTimeout = null;

// // Function to process a batch of customers
// const processCustomerBatch = async (batch) => {
//   try {
//     console.log(`Processing batch of ${batch.length} customers`);
//     await Promise.all(
//       batch.map(async (customerData) => {
//         const { customer, storeId, storeDetails, domain, sendgrid_list_id } =
//           customerData;
//         await processSingleCustomer(
//           customer,
//           storeId,
//           storeDetails,
//           domain,
//           sendgrid_list_id
//         );
//       })
//     );
//     console.log(`Batch of ${batch.length} customers processed successfully`);
//   } catch (error) {
//     console.log("Error processing customer batch", error);
//     throw error;
//   }
// };

// // Function to handle buffered customers
// const handleBufferedCustomers = async () => {
//   try {
//     if (customerBuffer.length === 0) return;
//     const batchToProcess = customerBuffer.splice(0, customerBuffer.length); // Take all buffered customers
//     await processCustomerBatch(batchToProcess);
//     // Clear timeout if buffer is processed
//     if (processingTimeout) {
//       clearTimeout(processingTimeout);
//       processingTimeout = null;
//     }
//   } catch (error) {
//   }
// };

// // Main function to handle Shopify customers with buffering
// export async function shopifyCustomer(
//   topic,
//   data,
//   storeId,
//   storeDetails,
//   domain,
//   sendgrid_list_id
// ) {
//   try {
//     console.log("In shopifyCustomer", data);

//     // Add customer data to buffer
//     customerBuffer.push({
//       customer: data,
//       storeId,
//       storeDetails,
//       domain,
//       sendgrid_list_id,
//     });

//     // If buffer reaches batch size, process immediately
//     if (customerBuffer.length >= BATCH_SIZE) {
//       await handleBufferedCustomers();
//     } else if (!processingTimeout) {
//       // Set a timeout to process the buffer if it doesn't reach batch size
//       processingTimeout = setTimeout(async () => {
//         await handleBufferedCustomers();
//       }, BUFFER_TIMEOUT);
//     }
//   } catch (error) {
//     console.log("Error in exports.shopifyCustomer", error);
//     throw error;
//   }
// }

// // Helper function to process a single customer
// const processSingleCustomer = async (
//   customer,
//   storeId,
//   storeDetails,
//   domain,
//   sendgrid_list_id
// ) => {
//   try {
//     let created_at = new Date().toISOString().slice(0, 19).replace("T", " ");
//     let acceptsMarketing = customer.accepts_marketing ? "1" : "0";

//     let customerObj = {
//       store_id: storeId,
//       customer_id: customer.id,
//       first_name: customer.first_name,
//       last_name: customer.last_name,
//       customer_email: customer.email,
//       accepts_marketing: acceptsMarketing,
//       orders_count: customer.orders_count,
//       total_spent: customer.total_spent,
//       phone: customer.phone,
//       tags: customer.tags,
//       updated_at: created_at,
//     };

//     await customerCRUD(
//       storeId,
//       storeDetails,
//       customer,
//       customerObj,
//       acceptsMarketing,
//       created_at,
//       customer,
//       domain,
//       sendgrid_list_id
//     );
//     await customerAddress(customer, storeId);
//   } catch (error) {
//   }
// };

// // Function to handle customer CRUD operations
// const customerCRUD = async (
//   storeId,
//   storeDetails,
//   customer,
//   customerObj,
//   acceptsMarketing,
//   created_at,
//   data,
//   domain,
//   sendgrid_list_id
// ) => {
//   try {
//     const customerDetails = await db.Customers.findOne({
//       where: { store_id: storeId, customer_id: customer.id },
//     });
//     if (customerDetails) {
//       console.log("Updating customer");
//       await customerDetails.update(customerObj);
//       console.log("Update successful");
//     } else {
//       console.log("Creating customer");
//       const newCustomer = await db.Customers.create(customerObj);
//       await creditOnSignUp(storeId, customer.id, storeDetails);
//       console.log("Create successful");
//     }
//   } catch (error) {
//     console.log(`Error in customerCRUD: ${error}`);
//     throw error;
//   }
// };

// // Function to handle customer addresses
// const customerAddress = async (data, storeId) => {
//   try {
//     let customer = data;
//     let customerAddress = customer.addresses || [];
//     const createdDate = customer.created_at
//       ? new Date(customer.created_at)
//           .toISOString()
//           .slice(0, 19)
//           .replace("T", " ")
//       : null;
//     const updatedDate = customer.updated_at
//       ? new Date(customer.updated_at)
//           .toISOString()
//           .slice(0, 19)
//           .replace("T", " ")
//       : null;

//     const customerDetails = await db.Customers.findOne({
//       where: { store_id: storeId, customer_id: customer.id },
//     });

//     if (customerDetails) {
//       let customerId = customerDetails.id;

//       await Promise.all(
//         customerAddress.map(async (element) => {
//           const defaultAddress = element.default ? "1" : "0";

//           const addressDetails = await db.CustomerAddress.findOne({
//             where: {
//               store_id: storeId,
//               customer_id: customerId,
//               address_id: element.id,
//             },
//           });

//           if (addressDetails) {
//             const addressObj = {
//               first_name: element.first_name,
//               last_name: element.last_name,
//               updated_at: updatedDate,
//             };
//             await addressDetails.update(addressObj);
//           } else {
//             await db.CustomerAddress.create({
//               store_id: storeId,
//               customer_id: customerId,
//               address_id: element.id,
//               first_name: element.first_name,
//               last_name: element.last_name,
//               address1: element.address1,
//               address2: element.address2,
//               city: element.city,
//               country: element.country,
//               phone: element.phone,
//               province_code: element.province_code,
//               country_code: element.country_code,
//               zip_code: element.zip,
//               is_default_address: defaultAddress,
//               created_at: createdDate,
//               updated_at: updatedDate,
//             });
//           }
//         })
//       );

//       const existingAddresses = await db.CustomerAddress.findAll({
//         where: { store_id: storeId, customer_id: customerId },
//       });

//       const addressData = existingAddresses.filter(
//         (o1) => !customerAddress.some((o2) => o1.address_id == o2.id)
//       );

//       await Promise.all(
//         addressData.map(async (res) => {
//           await db.CustomerAddress.destroy({
//             where: {
//               store_id: storeId,
//               customer_id: customerId,
//               address_id: res.address_id,
//             },
//           });
//         })
//       );
//     }
//   } catch (error) {
//     console.log("Error in customerAddress", error);
//     throw error;
//   }
// };

// // Function to handle customer deletion
// export async function deleteCustomer(data, storeId) {
//   try {
//     const customer = await db.Customers.findOne({
//       where: { store_id: storeId, customer_id: data.id },
//     });

//     if (customer) {
//       await db.CustomerAddress.destroy({
//         where: { customer_id: customer.id },
//       });
//       await customer.destroy();
//       console.log("Customer deleted successfully");
//     }
//   } catch (error) {
//     console.log("Error in exports.deleteCustomer", error);
//     throw error;
//   }
// }

// // Function to create SendGrid customer
// const createSendgridCustomer = async (data, store, sendgrid_list_id) => {
//   try {
//     let sendgridContacts = { contacts: [] };
//     if (
//       sendgrid_list_id &&
//       (store.email_notification == "retenzy" ||
//         store.email_notification == "sendgrid")
//     ) {
//       sendgridContacts.list_ids = [sendgrid_list_id];

//       try {
//         let object = {
//           first_name: data.first_name,
//           last_name: data.last_name,
//           email: data.email,
//           phone_number: data.phone,
//         };
//         sendgridContacts.contacts.push(object);
//       } catch (error) {
//         console.log("Error in createSendgridCustomer if", error);
//         throw error;
//       }
//     }
//   } catch (error) {
//     console.log("Error in createSendgridCustomer", error);
//     throw error;
//   }
// };

// // Function to handle credit on signup
// const creditOnSignUp = async (storeId, customerId, storeDetails) => {
//   try {
//     const creditRules = await db.

//     .findAll({
//       where: { store_id: storeId, is_active: "1", rule_type: "signup" },
//     });

//     if (creditRules.length != 0) {
//       await creditLogsInsert(customerId, creditRules, "credit", storeDetails);
//     }
//   } catch (error) {
//     console.log(`Error in creditOnSignUp: ${error}`);
//     throw error;
//   }
// };

// // Function to insert credit logs
// const creditLogsInsert = async (customer_id, element, type, store) => {
//   try {
//     const customerResponse = await db.Customers.findOne({
//       where: { store_id: store.id, customer_id: customer_id },
//     });

//     if (customerResponse) {
//       if (customerResponse.is_credit != "1") {
//         await customerResponse.update({ is_credit: "1" });
//       }

//       let expiryDate = null;
//       if (element[0].expiry_days && element[0].expiry_days > 0) {
//         let date = new Date();
//         let newDate = date.setDate(
//           date.getDate() + parseInt(element[0].expiry_days)
//         );
//         expiryDate = moment(new Date(newDate)).format("YYYY-MM-DD");
//       }

//       const resp = await db.CreditLogs.create({
//         store_id: store.id,
//         customer_credit_id: customerResponse.id,
//         customer_email: customerResponse.customer_email,
//         credit: element[0].point,
//         available: element[0].point,
//         is_expired: "0",
//         expiry_date: expiryDate,
//         action_type: "credit",
//         comment: element[0].comment,
//       });

//       let isLimitReached = await checkEmailLimit(store);
//       if (isLimitReached) return httpResponse("Email Limit Reached");

//       if (
//         resp &&
//         type == "credit" &&
//         parseInt(store.email_enable) &&
//         !isLimitReached
//       ) {
//         if (
//           store.email_notification == "retenzy" ||
//           store.email_notification == "sendgrid"
//         ) {
//           let creditRule = {
//             comment: element[0].comment,
//             expiry_days: parseInt(element[0].expiry_days),
//             point: element[0].point,
//             value: element[0].value ? element[0].value : null,
//             rule_type: element[0].rule_type,
//             store_id: store.id,
//           };
//           let mailObject = {
//             store: store,
//             customer: customerResponse,
//             id: resp.id,
//             rule: creditRule,
//             type: "signup_reward_earned",
//             customArgs: {
//               email_type: `signup_reward_earned`,
//               campaign_name: "reward_campaign",
//             },
//             category: [store?.username],
//             email_client:
//               store.email_notification == "retenzy" ? "Retenzy" : "Sendgrid",
//           };

//           let sendCreditMail = await sendCustomerEmail(mailObject);
//           return httpResponse(sendCreditMail.message);
//         } else {
//           let eventData = {
//             name: `Retenzy-${element[0].rule_type
//               .trim()[0]
//               .toUpperCase()}${element[0].rule_type.trim().slice(1)} Reward`,
//             email: customerResponse.customer_email,
//             properties: {
//               rewardName: `${element[0].rule_type
//                 .trim()[0]
//                 .toUpperCase()}${element[0].rule_type.trim().slice(1)} Reward`,
//               comment: element[0].comment,
//               expiry_days:
//                 element[0].expiry_days == 0
//                   ? "never expire"
//                   : element[0].expiry_days,
//               point: element[0].point,
//               first_name: customerResponse.first_name,
//               last_name: customerResponse.last_name,
//             },
//           };
//           let response;
//           if (store.email_notification == "klaviyo") {
//             response = await sendEventToKlaviyo(store.id, eventData);
//           }
//           if (store.email_notification == "omnisend") {
//             response = await sendEventToOmnisend(store.id, eventData);
//           }
//           if (store.email_notification == "mailchimp") {
//             response = await sendEventToMailchimp(store.id, eventData);
//           }
//           if (response?.status) {
//             await insertEmailLogs(
//               store.id,
//               "Reward",
//               "auto",
//               new Date(),
//               `Credit received - auto | Customer: ${customerResponse.customer_email} | Received ${element[0].point} for ${element[0].rule_type}`,
//               response.email_client
//             );
//           }
//           return httpResponse(response?.message);
//         }
//       }
//     }
//   } catch (error) {
//     console.log("Error in creditLogsInsert", error);
//     throw error;
//   }
// };

/////////////////////// Above code is webhook customer code with batching but it takes time to get point and sigup  /////////////////////////////////
/////////////////////////////////////////////////////////

import db from "./models/index.js";
import moment from "moment";
import {
  checkEmailLimit,
  sendEventToKlaviyo,
  sendEventToOmnisend,
  sendEventToMailchimp,
  insertEmailLogs,
  getMailSettings
} from "./helper/helper_functions.js";
import { httpResponse } from "./httpResponse.js";
import { sendCustomerEmail } from "./controller/sendgrid.js";
import vipCustomerEligibityCheckerandUpdater from "./vipTierCreaditAndSendMail.js";

// Commented batching logic
// let customerBuffer = [];
// const BATCH_SIZE = 5000;
// const BUFFER_TIMEOUT = 1000; // 1 second
// let processingTimeout = null;

// Function to process a batch of customers
// const processCustomerBatch = async (batch) => {
//   try {
//     console.log(`Processing batch of ${batch.length} customers`);
//     await Promise.all(
//       batch.map(async (customerData) => {
//         const { customer, storeId, storeDetails, domain, sendgrid_list_id } = customerData;
//         await processSingleCustomer(
//           customer,
//           storeId,
//           storeDetails,
//           domain,
//           sendgrid_list_id
//         );
//       })
//     );
//     console.log(`Batch of ${batch.length} customers processed successfully`);
//   } catch (error) {
//     console.log("Error processing customer batch", error);
//     throw error;
//   }
// };

// Function to handle buffered customers
// const handleBufferedCustomers = async () => {
//   try {
//     if (customerBuffer.length === 0) return;
//     const batchToProcess = customerBuffer.splice(0, customerBuffer.length); // Take all buffered customers
//     await processCustomerBatch(batchToProcess);
//     if (processingTimeout) {
//       clearTimeout(processingTimeout);
//       processingTimeout = null;
//     }
//   } catch (error) {
//   }
// };

// 🟢 Direct processing: Shopify customer webhook handler
export async function shopifyCustomer(
  topic,
  data,
  storeId,
  storeDetails,
  domain,
  sendgrid_list_id
) {
  try {
    // console.log("In shopifyCustomer", data);

    // 🟢 Process customer directly without batching
    console.log("Directly in shopify cutomer webhook",data);
    await processSingleCustomer(
      data,
      storeId,
      storeDetails,
      domain,
      sendgrid_list_id, topic
    );

    // 🔒 Commented out buffer batching logic
    /*
    customerBuffer.push({
      customer: data,
      storeId,
      storeDetails,
      domain,
      sendgrid_list_id,
    });

    if (customerBuffer.length >= BATCH_SIZE) {
      await handleBufferedCustomers();
    } else if (!processingTimeout) {
      processingTimeout = setTimeout(async () => {
        await handleBufferedCustomers();
      }, BUFFER_TIMEOUT);
    }
    */
  } catch (error) {
    console.log("Error in shopifyCustomer", error);
    throw error;
  }
}

const processSingleCustomer = async (
  customer,
  storeId,
  storeDetails,
  domain,
  sendgrid_list_id, topic
) => {
  try {
    let created_at = new Date().toISOString().slice(0, 19).replace("T", " ");
    let acceptsMarketing = customer.accepts_marketing ? "1" : "0";

    let customerObj = {
      store_id: storeId,
      customer_id: customer.id,
      first_name: customer.first_name,
      last_name: customer.last_name,
      customer_email: customer.email,
      accepts_marketing: acceptsMarketing,
      orders_count: customer.orders_count,
      total_spent: customer.total_spent,
      phone: customer.phone,
      tags: customer.tags,
      updated_at: created_at,
    };

    await customerCRUD(
      storeId,
      storeDetails,
      customer,
      customerObj,
      acceptsMarketing,
      created_at,
      customer,
      domain,
      sendgrid_list_id, topic
    );
    await customerAddress(customer, storeId);
  } catch (error) {
    console.error("Error in processSingleCustomer", error);
  }
};

const customerCRUD = async (
  storeId,
  storeDetails,
  customer,
  customerObj,
  acceptsMarketing,
  created_at,
  data,
  domain,
  sendgrid_list_id, topic
) => {
  try {
    const customerDetails = await db.Customers.findOne({
      where: { store_id: storeId, customer_id: customer.id },
    });

    if (customerDetails) {
      // console.log("Updating customer");
      await customerDetails.update(customerObj);
      // console.log("Update successful");
    } else {
      // console.log("Creating customer");
      const newCustomer = await db.Customers.create(customerObj);
      // await creditOnSignUp(storeId, customer.id, storeDetails);
      // console.log("Create successful");
    }
    if (topic == "customers/create") {
      await creditOnSignUp(storeId, customer.id, storeDetails);
    }
  } catch (error) {
    console.log(`Error in customerCRUD: ${error}`);
    throw error;
  }
};

const customerAddress = async (data, storeId) => {
  try {
    let customer = data;
    let customerAddress = customer.addresses || [];
    const createdDate = customer.created_at
      ? new Date(customer.created_at).toISOString().slice(0, 19).replace("T", " ")
      : null;
    const updatedDate = customer.updated_at
      ? new Date(customer.updated_at).toISOString().slice(0, 19).replace("T", " ")
      : null;

    const customerDetails = await db.Customers.findOne({
      where: { store_id: storeId, customer_id: customer.id },
    });

    if (customerDetails) {
      let customerId = customerDetails.id;

      await Promise.all(
        customerAddress.map(async (element) => {
          const defaultAddress = element.default ? "1" : "0";

          const addressDetails = await db.CustomerAddress.findOne({
            where: {
              store_id: storeId,
              customer_id: customerId,
              address_id: element.id,
            },
          });

          if (addressDetails) {
            const addressObj = {
              first_name: element.first_name,
              last_name: element.last_name,
              updated_at: updatedDate,
            };
            await addressDetails.update(addressObj);
          } else {
            await db.CustomerAddress.create({
              store_id: storeId,
              customer_id: customerId,
              address_id: element.id,
              first_name: element.first_name,
              last_name: element.last_name,
              address1: element.address1,
              address2: element.address2,
              city: element.city,
              country: element.country,
              phone: element.phone,
              province_code: element.province_code,
              country_code: element.country_code,
              zip_code: element.zip,
              is_default_address: defaultAddress,
              created_at: createdDate,
              updated_at: updatedDate,
            });
          }
        })
      );

      const existingAddresses = await db.CustomerAddress.findAll({
        where: { store_id: storeId, customer_id: customerId },
      });

      const addressData = existingAddresses.filter(
        (o1) => !customerAddress.some((o2) => o1.address_id == o2.id)
      );

      await Promise.all(
        addressData.map(async (res) => {
          await db.CustomerAddress.destroy({
            where: {
              store_id: storeId,
              customer_id: customerId,
              address_id: res.address_id,
            },
          });
        })
      );
    }
  } catch (error) {
    console.log("Error in customerAddress", error);
    throw error;
  }
};

export async function deleteCustomer(data, storeId) {
  try {
    const customer = await db.Customers.findOne({
      where: { store_id: storeId, customer_id: data.id },
    });

    if (customer) {
      await db.CustomerAddress.destroy({
        where: { customer_id: customer.id },
      });
      await customer.destroy();
      // console.log("Customer deleted successfully");
    }
  } catch (error) {
    console.log("Error in exports.deleteCustomer", error);
    throw error;
  }
}

const createSendgridCustomer = async (data, store, sendgrid_list_id) => {
  try {
    let sendgridContacts = { contacts: [] };
    if (
      sendgrid_list_id &&
      (store.email_notification == "retenzy" ||
        store.email_notification == "sendgrid")
    ) {
      sendgridContacts.list_ids = [sendgrid_list_id];

      let object = {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone_number: data.phone,
      };
      sendgridContacts.contacts.push(object);
    }
  } catch (error) {
    console.log("Error in createSendgridCustomer", error);
    throw error;
  }
};

const creditOnSignUp = async (storeId, customerId, storeDetails) => {
  try {
    console.log("Inside the creditOnSignUp............",
      storeId,
      customerId
    );
    const creditRules = await db.CreditRules.findAll({
      where: { store_id: storeId, is_active: "1", rule_type: "signup" },
    });

    if (creditRules.length != 0) {
      await creditLogsInsert(customerId, creditRules, "credit", storeDetails);
    }
  } catch (error) {
    console.log(`Error in creditOnSignUp: ${error}`);
    throw error;
  }
};

const creditLogsInsert = async (customer_id, element, type, store) => {
  try {

    console.log("Inside the creditLogsInsert............")

    const customerResponse = await db.Customers.findOne({
      where: { store_id: store.id, customer_id: customer_id },
    });

    if (customerResponse) {
      if (customerResponse.is_credit != "1") {
        await customerResponse.update({ is_credit: "1" });
      }

      let expiryDate = null;
      if (element[0].expiry_days && element[0].expiry_days > 0) {
        let date = new Date();
        let newDate = date.setDate(date.getDate() + parseInt(element[0].expiry_days));
        expiryDate = moment(new Date(newDate)).format("YYYY-MM-DD");
      }

      const resp = await db.CreditLogs.create({
        store_id: store.id,
        customer_credit_id: customerResponse.id,
        customer_email: customerResponse.customer_email,
        credit: element[0].point,
        available: element[0].point,
        is_expired: "0",
        expiry_date: expiryDate,
        action_type: "credit",
        comment: element[0].comment,
      });

      console.log("Customer Point the deck hit", element[0].point)
      console.log("resp creditlog Hit---------> ", resp)

      vipCustomerEligibityCheckerandUpdater(store.id, customerResponse)

      let isLimitReached = false
      if (isLimitReached) return httpResponse("Email Limit Reached");
      const mailSettings = await getMailSettings('RewardEmailSetup.Signup', store.id);

      if (
        resp &&
        type == "credit" &&
        parseInt(store.email_enable) &&
        mailSettings
      ) {
        if (
          store.email_notification == "retenzy" ||
          store.email_notification == "sendgrid"
        ) {
          let creditRule = {
            comment: element[0].comment,
            expiry_days: parseInt(element[0].expiry_days),
            point: element[0].point,
            value: element[0].value ? element[0].value : null,
            rule_type: element[0].rule_type,
            store_id: store.id,
          };
          let mailObject = {
            store: store,
            customer: customerResponse,
            id: resp.id,
            rule: creditRule,
            type: "signup_reward_earned",
            customArgs: {
              email_type: `signup_reward_earned`,
              campaign_name: "reward_campaign",
            },
            category: [store?.username],
            email_client:
              store.email_notification == "retenzy" ? "Retenzy" : "Sendgrid",
          };

          let sendCreditMail = await sendCustomerEmail(mailObject);
          console.log("this is mai from credit" ,sendCreditMail)
          return httpResponse(sendCreditMail.message);
        } else {
          let eventData = {
            name: `Retenzy-${element[0].rule_type
              .trim()[0]
              .toUpperCase()}${element[0].rule_type.trim().slice(1)} Reward`,
            email: customerResponse.customer_email,
            properties: {
              rewardName: `${element[0].rule_type
                .trim()[0]
                .toUpperCase()}${element[0].rule_type.trim().slice(1)} Reward`,
              comment: element[0].comment,
              expiry_days:
                element[0].expiry_days == 0
                  ? "never expire"
                  : element[0].expiry_days,
              point: element[0].point,
              first_name: customerResponse.first_name,
              last_name: customerResponse.last_name,
            },
          };
          let response;
          if (store.email_notification == "klaviyo") {
            response = await sendEventToKlaviyo(store.id, eventData);
          }
          if (store.email_notification == "omnisend") {
            response = await sendEventToOmnisend(store.id, eventData);
          }
          if (store.email_notification == "mailchimp") {
            response = await sendEventToMailchimp(store.id, eventData);
          }
          if (response?.status) {
            await insertEmailLogs(
              store.id,
              "Reward",
              "auto",
              new Date(),
              `Credit received - auto | Customer: ${customerResponse.customer_email} | Received ${element[0].point} for ${element[0].rule_type}`,
              response.email_client
            );
          }
          return httpResponse(response?.message);
        }
      }
    }
  } catch (error) {
    console.log("Error in creditLogsInsert", error);
    throw error;
  }
};
