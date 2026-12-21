import db from "../models/index.js";

export async function customerData(store_id, customer_id) {
    try {
        let customerDetails = await db.Customers.findOne({
			where: {
				store_id: store_id,
				customer_id : customer_id
			}
		})
		console.log("Customerdetails:", customerDetails)
        if (customerDetails) {
            return { status: true, data: customerDetails, message: 'SUCCESS' }
        } else {
            return { status: false, message: 'NO_DATA' }
        }
    } catch (error) {
        console.log("Error customerData--->", error.message);
        return { status: false, message: 'INTERNAL_SERVER_ERROR' }
    }
}