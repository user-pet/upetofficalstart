import { finishConnect } from './donate.js';

// PayPal sends people here after "Connect PayPal". Register this address
// (https://<host>/api/paypal-callback) as a Return URL in the PayPal app.
export default function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  return finishConnect(request, response);
}
