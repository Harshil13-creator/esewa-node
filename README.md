# esewa-node

A small, fully typed Node.js/TypeScript client for **eSewa ePay v2** — the payment gateway used by
most Nepali e-commerce and SaaS products. Handles the three parts that actually trip people up when
integrating eSewa by hand: generating the HMAC-SHA256 signature correctly, building the exact field
set the payment form POST requires, and verifying the transaction status server-side afterward (never
trust the client-side redirect alone).

Built out of real need: this is the same signing/verification logic used across client web apps built
at Inara Tech, published standalone so other Nepali developers don't have to reverse-engineer eSewa's
v2 spec from scratch.

## Install

```bash
npm install esewa-node
```

## Usage

### 1. Build a signed payment form

```ts
import { buildPaymentForm, ESEWA_ENDPOINTS, type EsewaConfig } from "esewa-node";

const config: EsewaConfig = {
  productCode: "EPAYTEST",       // eSewa's public sandbox merchant code
  secretKey: "8gBm/:&EnhH.1/q",  // eSewa's public sandbox secret — use your real merchant key in production
  environment: "test",           // "live" for production
};

const form = buildPaymentForm(config, {
  amount: 100,
  taxAmount: 10,
  transactionUuid: "order-42",   // must be unique per attempt
  successUrl: "https://yourapp.com/esewa/success",
  failureUrl: "https://yourapp.com/esewa/failure",
});

// Render `form` as hidden <input> fields and POST them to:
console.log(ESEWA_ENDPOINTS.test.form);
// → https://rc-epay.esewa.com.np/api/epay/main/v2/form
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

See [`examples/express-checkout.ts`](examples/express-checkout.ts) for a full checkout flow.

## Why verify server-side at all?

eSewa redirects the customer's browser to your `success_url` after payment — but a client can hit that
URL directly without ever paying. `checkTransactionStatus` calls eSewa's own transaction-status endpoint
to confirm what actually happened before you ship the order or unlock the feature.

## API

| Function | Purpose |
|---|---|
| `buildPaymentForm(config, request)` | Computes `total_amount` and the signature, returns the exact field set eSewa's form POST expects |
| `checkTransactionStatus(config, request)` | Server-side verification against eSewa's status endpoint |
| `generateSignature(totalAmount, transactionUuid, productCode, secretKey)` | Low-level signature primitive, if you need it directly |

## Development

```bash
npm install
npm test     # 13 tests — signature correctness, form field construction, status verification
npm run build
```

The signature tests check the HMAC-SHA256/base64 output against an independently computed digest using
Node's own `crypto` module — not against a live call to eSewa (which this repo has no credentials to make
beyond the public sandbox key documented in eSewa's own integration guide).

## License

MIT
