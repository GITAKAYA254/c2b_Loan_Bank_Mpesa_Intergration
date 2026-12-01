require('dotenv').config();

const BASE = 'https://sandbox.safaricom.co.ke';

// Swap your key + secret for a temporary access token.
async function getToken() {
  const auth = Buffer
    .from(`${process.env.CONSUMER_KEY}:${process.env.CONSUMER_SECRET}`)
    .toString('base64');

  const res = await fetch(`${BASE}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!res.ok) {
    throw new Error(`Token failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  return data.access_token;
}

// Tell Safaricom where to send validation and confirmation calls.
async function registerUrls() {
  const token = await getToken();

  const confirmationUrl = `${process.env.PUBLIC_URL}/c2b/confirmation`;
  const validationUrl = `${process.env.PUBLIC_URL}/c2b/validation`;
  console.log('Registering:', process.env.C2B_SHORTCODE, confirmationUrl, validationUrl);

  const res = await fetch(`${BASE}/mpesa/c2b/v2/registerurl`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ShortCode: process.env.C2B_SHORTCODE,
      ResponseType: 'Completed',
      ConfirmationURL: confirmationUrl,
      ValidationURL: validationUrl,
    }),
  });

  console.log('REGISTER:', res.status, await res.text());
}
// Sandbox only: pretend a customer paid at the paybill.
async function simulate(billRef, amount) {
  const token = await getToken();

  const res = await fetch(`${BASE}/mpesa/c2b/v2/simulate`, {   // use v1 or v2 to match register
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ShortCode: process.env.C2B_SHORTCODE,
      CommandID: 'CustomerPayBillOnline',
      Amount: Number(amount),
      Msisdn: '254708374149',
      BillRefNumber: billRef,
    }),
  });

  console.log('SIMULATE:', res.status, await res.text());
}

module.exports = { getToken, registerUrls, simulate };
