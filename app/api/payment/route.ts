// app/api/payment/route.ts
import { NextResponse } from "next/server";
import axios from "axios";
import crypto from "crypto";

const PHONEPE_BASE_URL = process.env.PHONEPE_BASE_URL;
const MERCHANT_ID = process.env.PHONEPE_MERCHANT_ID;
const SALT_KEY = process.env.PHONEPE_SALT_KEY;
const SALT_INDEX = process.env.PHONEPE_SALT_INDEX;

export async function POST(req: Request) {
  try {
    console.log(PHONEPE_BASE_URL, MERCHANT_ID, SALT_KEY, SALT_INDEX);

    // Parse the request body to get payment details
    const { amount, orderId, customerEmail, customerPhone } = await req.json();
    console.log("data", amount);

    // Create the payload for PhonePe
    const payload = {
      merchantId: MERCHANT_ID,
      merchantTransactionId: orderId,
      merchantUserId: customerPhone,
      amount: amount * 100, // Convert amount to paise
      redirectUrl: "/",
      redirectMode: "REDIRECT",
      callbackUrl: "https://europass.in/",
      mobileNumber: customerPhone,
      paymentInstrument: {
        type: "PAY_PAGE",
      },
    };

    // Generate the checksum for the request
    const payloadStr = JSON.stringify(payload);

    // Base64 encode the payload
    const base64Payload = Buffer.from(payloadStr).toString("base64");

    // Construct the string for hashing: base64 payload + endpoint + salt key
    const stringToHash = `${base64Payload}/pg/v1/pay${SALT_KEY}`;

    // Generate the SHA256 hash of the constructed string
    const checksum = crypto
      .createHash("sha256")
      .update(stringToHash)
      .digest("hex");

    // Construct the X-VERIFY header: SHA256 hash + ### + salt index
    const xVerifyHeader = `${checksum}###${SALT_INDEX}`;

    // Make the request to PhonePe API
    const response = await axios.post(
      `${PHONEPE_BASE_URL}`, // Ensure you are hitting the correct endpoint
      { request: base64Payload },
      {
        headers: {
          "Content-Type": "application/json",
          "X-VERIFY": xVerifyHeader,
        },
      }
    );

    // Return the response data
    return NextResponse.json({ data: response.data });
  } catch (error) {
    console.error("Error processing payment:", error);
    return NextResponse.json(
      { message: "Error processing payment" },
      { status: 500 }
    );
  }
}
