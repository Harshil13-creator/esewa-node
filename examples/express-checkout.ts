// Minimal Express checkout flow using esewa-node. Not part of the test suite,
// just showing how the two calls fit together in a real route.
// Run: npx tsx examples/express-checkout.ts (needs express + tsx installed)
import express from "express";
import { buildPaymentForm, checkTransactionStatus, type EsewaConfig } from "../src";

const app = express();

const esewaConfig: EsewaConfig = {
  productCode: "EPAYTEST",
  secretKey: "8gBm/:&EnhH.1/q", // eSewa's public sandbox secret, swap for the real merchant key in prod
  environment: "test",
};

// Step 1: build the signed form and auto-submit it to eSewa.
app.get("/checkout", (req, res) => {
  const orderId = `order-${Date.now()}`;
  const form = buildPaymentForm(esewaConfig, {
    amount: 100,
    taxAmount: 0,
    transactionUuid: orderId,
    successUrl: "http://localhost:3000/esewa/success",
    failureUrl: "http://localhost:3000/esewa/failure",
  });

  const inputs = Object.entries(form)
    .map(([key, value]) => `<input type="hidden" name="${key}" value="${value}">`)
    .join("\n");

  res.send(`
    <form id="esewa-form" method="POST" action="https://rc-epay.esewa.com.np/api/epay/main/v2/form">
      ${inputs}
    </form>
    <script>document.getElementById('esewa-form').submit();</script>
  `);
});

// Step 2: eSewa redirects back here. Still confirm server-side before marking it paid.
app.get("/esewa/success", async (req, res) => {
  const transactionUuid = req.query.transaction_uuid as string;
  const totalAmount = Number(req.query.total_amount);

  const status = await checkTransactionStatus(esewaConfig, { transactionUuid, totalAmount });

  if (status.status === "COMPLETE") {
    res.send(`Order ${transactionUuid} confirmed paid. ref_id: ${status.ref_id}`);
  } else {
    res.status(402).send(`Order ${transactionUuid} not confirmed: ${status.status}`);
  }
});

app.get("/esewa/failure", (_req, res) => {
  res.send("Payment failed or was cancelled.");
});

app.listen(3000, () => console.log("Listening on http://localhost:3000"));
