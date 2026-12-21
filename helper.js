import axios from "axios";
import db from "./models/index.js";
let webhookUrl='https://9u7w1jg6p5.execute-api.us-east-2.amazonaws.com/handle-store-api/'
export async function lambdaCall(object) {
  try {
    // console.log("In lambdaCall: ", object);
    // console.log("Lambda call will forward to below webhook URL:", `${webhookUrl}`);

    // Validate object before sending
    if (!object || typeof object !== 'object') {
      console.error("Invalid request payload:", object);
      throw new Error("Invalid request payload");
    }

    // Log payload for debugging
    // console.log("Sending payload:", JSON.stringify(object, null, 2));

    // Set a timeout for the request
    const response = await axios.post(`${webhookUrl}`, JSON.stringify(object, null, 2), { timeout: 1000000 }); // 10 seconds

    // Log detailed response information
    // console.log("Axios response status:", response.status);
    // console.log("Axios response headers:", response.headers);
    // console.log("Axios response data:", response.data);

    return response;
    
  } catch (err) {
    // Log detailed error information
    console.error("Error in exports.lambdaCall:", err.message);
    if (err.response) {
      console.error("Error response status:", err.response.status);
      console.error("Error response data:", err.response.data);
    }
    throw err;
  }
}


export async function chechNotify(object) {
  try {
    // console.log("In chechNotify: ", object)
   let data= await lambdaCall(object)
    // con.query('SELECT * FROM settings WHERE store_id = ' + object.store_id + ' AND `key` = "notify_customer" AND value = "1"', (err, response) => {
    //   console.log("response: ", response)
    //   if (response.length > 0) {
    //     this.lambdaCall(object)
    //   }
    // })
    //  console.log("response data===> ", data)
     return 
  } catch (error) {
    console.log("Error in exports.chechNotify", error);
  }
}