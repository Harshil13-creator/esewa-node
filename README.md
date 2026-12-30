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

Everything here is sandbox-tested only. Before calling this production-ready,
the one thing left is a real transaction against eSewa's live API, not the
rc-epay sandbox. The checklist, once there's a real merchant account to test
with:

1. Register as an eSewa merchant and get a real `productCode` and `secretKey`
   — these are not the same as the public `EPAYTEST` sandbox credentials above.
2. Set `environment: "live"` in `EsewaConfig`. `ESEWA_ENDPOINTS.live` already
   points at `epay.esewa.com.np` instead of the `rc-epay`/`rc` sandbox hosts.
3. Keep the real `secretKey` in an env var or secret store — never commit it,
   never put it in client-side code.
4. Run one small real payment end to end: build the form, complete the
   payment as a customer would, then call `checkTransactionStatus` with the
   saved order details and confirm it returns `COMPLETE` with a real `ref_id`.
5. Update this section (and the one above) once that's done, with the date
   and what was tested.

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
