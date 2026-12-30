# esewa-node

Typed Node/TypeScript client for eSewa ePay v2 — the signing, the status check,
and the paisa rounding, so you don't have to write it from scratch every time.

I kept rewriting this same signing/verification code for different Inara Tech
projects, so I finally pulled it into its own package. Sandbox checkout example
included. Haven't run a real live merchant transaction through it yet, that's
next.

## Setup

```bash
npm install
npm test
npm run build
npm run typecheck:examples
npm run demo
# http://localhost:3000
```

Node 20+. Want to use it as a local package somewhere else before it's on npm?
Run `npm pack` here, install the `.tgz` in the other project. Examples below
assume the package is just called `esewa-node`.

## Build a payment form

Do this server-side. Keep real credentials in env vars / your secret store, not
in code.

```ts
import { buildPaymentForm, ESEWA_ENDPOINTS, type EsewaConfig } from "esewa-node";

const config: EsewaConfig = {
  productCode: "EPAYTEST",
  secretKey: "8gBm/:&EnhH.1/q", // public sandbox credential, not a real secret
  environment: "test",
};

const form = buildPaymentForm(config, {
  amount: 100,
  taxAmount: 10,
  transactionUuid: "order-42", // unique per attempt
  successUrl: "https://yourapp.com/esewa/success",
  failureUrl: "https://yourapp.com/esewa/failure",
});

// render `form` as hidden inputs (escape each value) and POST to
// ESEWA_ENDPOINTS[config.environment].form
```

Save the order ID and the expected `form.total_amount` before you redirect the
customer. You'll need both to verify later.

## Confirm a payment

A redirect back to your site proves nothing by itself. Pull the order from your
own storage and check it against what eSewa says happened:

```ts
import { checkTransactionStatus } from "esewa-node";

// these come from your saved order, never from the callback's query params
const status = await checkTransactionStatus(config, {
  transactionUuid: "order-42",
  totalAmount: 110,
});

if (status.status === "COMPLETE") {
  // record the reference, fulfill once, atomically
}
```

It checks status, product code, transaction ID, amount, and reference ID before
it hands anything back to you. If any of that is off, it throws instead of
guessing — an order should never get marked paid on a maybe. Requests time out
at 15s.

## Sandbox example

[`examples/express-checkout.ts`](examples/express-checkout.ts) — a fixed NPR
100 order, saves the expected total, escapes the form, verifies against the
saved order. Run it with `npm run demo`.

It's single-process, in-memory storage, orders die on restart or after 30
minutes. Fine for a demo, not for anything real — a real checkout needs
durable storage, auth, and fulfillment that can't double-fire.

## Going live

Still haven't run this against eSewa's real API, only the rc-epay sandbox.
What's actually left:

- A real merchant account, with a `productCode`/`secretKey` that aren't the
  `EPAYTEST` ones above.
- `environment: "live"` in the config — `ESEWA_ENDPOINTS.live` already points
  at `epay.esewa.com.np`, so that part's done.
- Keep that real secret key in an env var, obviously, never in code.
- One small real payment, start to finish — build the form, pay it like a
  customer would, then check it comes back `COMPLETE` with a real `ref_id`.

Once that's run once, this section (and the sandbox-only line above) gets
updated and this stops being a caveat.

## API

- `buildPaymentForm(config, request)` — signed form fields. Rejects negative,
  non-finite, or absurdly large amounts, and empty transaction IDs. The base
  amount has to round to at least one paisa.
- `checkTransactionStatus(config, request, fetchImpl?)` — checks and validates
  a transaction. The optional fetch arg is there for tests.
- `generateSignature(totalAmount, transactionUuid, productCode, secretKey)` —
  if you want to build your own form fields, this is the signing piece on its
  own.

Everything gets rounded before it's summed, so `1.005` → `1.01`, and `0.1` plus
a `0.2` charge comes out to `0.30`, not something weird from float drift.

## Tests

Covers signing against Node's own crypto output, the rounding edge cases,
bad input handling, and status-response validation. The network layer is
mocked, so green tests mean the logic is right, not that eSewa's real gateway
will behave exactly like the mock.

## License

MIT
