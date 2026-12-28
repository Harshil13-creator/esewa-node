# esewa-node

A small Node.js/TypeScript client for eSewa ePay v2, the payment gateway most Nepali e-commerce
and SaaS products use. Covers the three parts that actually trip people up when integrating eSewa
by hand: generating the HMAC-SHA256 signature correctly, building the exact field set the payment
form expects, and verifying the transaction status server-side afterward instead of trusting the
redirect.

I built this because I was writing the same signing/verification code across different client
projects at Inara Tech and kept copy-pasting it between repos, so I pulled it out into something
reusable.

## Install

```bash
npm install esewa-node
```

## Usage

### 1. Build a signed payment form

```ts
import { buildPaymentForm, ESEWA_ENDPOINTS, type EsewaConfig } from "esewa-node";

const config: EsewaConfig = {
  productCode: "EPAYTEST",      // eSewa's public sandbox merchant code
  secretKey: "8gBm/:&EnhH.1/q", // eSewa's public sandbox secret, use your real merchant key in prod
  environment: "test",          // "live" for production
};

const form = buildPaymentForm(config, {
  amount: 100,
  taxAmount: 10,
  transactionUuid: "order-42",  // must be unique per attempt
  successUrl: "https://yourapp.com/esewa/success",
  failureUrl: "https://yourapp.com/esewa/failure",
});

// render `form` as hidden inputs and POST them to:
console.log(ESEWA_ENDPOINTS.test.form);
// https://rc-epay.esewa.com.np/api/epay/main/v2/form
```

### 2. Verify the transaction server-side

```ts
import { checkTransactionStatus } from "esewa-node";

const status = await checkTransactionStatus(config, {
  transactionUuid: "order-42",
  totalAmount: 110,
});

if (status.status === "COMPLETE") {
  // mark the order paid
}
```

Full flow in [`examples/express-checkout.ts`](examples/express-checkout.ts).

## Why bother verifying server-side

eSewa redirects the customer's browser back to your `success_url` after payment, but nothing
stops someone from hitting that URL directly without ever paying. `checkTransactionStatus` hits
eSewa's own status endpoint so you're confirming what actually happened, not trusting the client.

## API

- `buildPaymentForm(config, request)` - computes `total_amount` + the signature, returns the field set eSewa's form expects
- `checkTransactionStatus(config, request)` - server-side check against eSewa's status endpoint
- `generateSignature(totalAmount, transactionUuid, productCode, secretKey)` - the raw signature function if you need it directly

## Dev

```bash
npm install
npm test     # 13 tests
npm run build
```

The signature tests check the output against an HMAC-SHA256/base64 digest computed independently
with Node's `crypto` module, not against a live eSewa call (I only have the public sandbox key
from their docs, not a real merchant account to test against).

## License

MIT
