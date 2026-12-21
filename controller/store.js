import db from "./../models/index.js";
import axios from 'axios';
import { orderfloAPI } from "../config.js";

export async function storeData(store_id) {
    try {
        let storedetails = await db.Store.findOne({
    			where: {
    				id: store_id
    			}
    		})
        if (storedetails) {
            return { status: true, data: storedetails, message: 'SUCCESS' }
        } else {
            return { status: false, message: 'NO_DATA' }
        }
    } catch (error) {
        return { status: false, message: 'INTERNAL_SERVER_ERROR' }
    }
}


export async function orderfloDisconnect( store_id, domain, app_status) {
  try {
    let url = `${orderfloAPI.url}/connect/appstatus`
    let payload = {
      domain_name: domain,
      app_status: JSON.parse(app_status)
    }

    let orderfloResponse = await orderfloAPICall(url, 'post', payload)

    await db.errorLogs.create({ store_id, key: 'orderflo disconnect', value: `status_code:${orderfloResponse.data.status_code},status:${orderfloResponse.data.status}`, error: orderfloResponse.data.status })
    return { status: true, message: 'SUCCESS' }
  } catch (error) {
    console.log("storeUninstall error", error);
    await db.errorLogs.create({ store_id, key: 'orderflo disconnect', value: `status_code:500,status:failed`, error: "error to disconnect orderflo" })
    return { status: false, message: 'Internal server error' }
  }
}

const orderfloAPICall = async (url, method, data) => {
  try {
    let username = orderfloAPI.username
    let password = orderfloAPI.password
    let buff = Buffer.from(username + ':' + password);
    let base64data = buff.toString('base64');
    let headers = {
      "Accept": "application/json",
      "Authorization": 'Basic ' + base64data,
    }
    let options = {
      method: method,
      url: url,
      data: data,
      headers: headers
    }
    let apiResponse = await axios(options)
    return apiResponse
  } catch (error) {
    console.log("error", error.message);
    return {data:{status_code : 500, status : "Failed"}}
  }
}