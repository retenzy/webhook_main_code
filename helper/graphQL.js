// // Graphql.js
// import {Shopify} from 'shopify-api-node';
// import {helper} from './helper_functions.js';
// import {shopify} from '../config.js';

// export default class Graphql {
//     constructor(shop, token) {
//         this.shopify = new Shopify({
//             shopName: shop,
//             accessToken: helper.decrypt(token),
//             apiVersion: CONFIG.shopify.api_version,
//         });
//     }

//     async query(query) {
//         try {
//             const response = await this.shopify.graphql(query);
//             return { data: response };
//         } catch (error) {
//             return { error };
//         }
//     }
// }
