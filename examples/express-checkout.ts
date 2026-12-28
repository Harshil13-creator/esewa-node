import { randomUUID } from "node:crypto";
import express from "express";
import { buildPaymentForm, checkTransactionStatus, ESEWA_ENDPOINTS, type EsewaConfig } from "../src";

const config: EsewaConfig = {
  productCode: "EPAYTEST",
  secretKey: "8gBm/:&EnhH.1/q", // Public sandbox credential; this demo never uses live payments.
  environment: "test",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;",
  })[char]!);
}

type Order = { totalAmount: number; paid: boolean; reference: string | null; createdAt: number };

// In-memory orders are suitable for a single-process local demo only.
// A deployed checkout needs durable storage, customer authorization, and atomic fulfillment.
export function createDemoApp(
  baseUrl = "http://localhost:3000",
  checkStatus: typeof checkTransactionStatus = checkTransactionStatus,
) {
  const app = express();
  const orders = new Map<string, Order>();
  const lifetime = 30 * 60 * 1000;

  app.get("/", (_req, res) => {
    res.type("html").send(`<!doctype html><html lang="en"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>eSewa sandbox checkout</title><style>
      body{font:18px/1.6 system-ui;background:#f4f8f5;color:#153a27;max-width:640px;margin:12vh auto;padding:24px}
      h1{line-height:1.15}button{font:inherit;background:#166534;color:white;border:0;border-radius:8px;padding:14px 24px;cursor:pointer}
      small{display:block;margin-top:24px}</style><main><p>esewa-node · Developer demo</p>
      <h1>Try a sandbox checkout.</h1><p>One sample order. NPR 100.00. Payments run in eSewa’s test environment.</p>
      <form action="/checkout" method="post"><button>Continue to eSewa sandbox</button></form>
      <small>Use eSewa’s current sandbox test credentials. Orders are held in memory for 30 minutes and are lost on restart.</small></main></html>`);
  });

  app.post("/checkout", (_req, res) => {
    for (const [id, order] of orders) {
      if (Date.now() - order.createdAt > lifetime) orders.delete(id);
    }
    if (orders.size >= 1000) {
      res.status(429).type("text").send("Demo order limit reached. Please try again later.");
      return;
    }
    const orderId = randomUUID();
    const successUrl = new URL("/esewa/success", baseUrl);
    successUrl.searchParams.set("orderId", orderId);
    const form = buildPaymentForm(config, {
      amount: 100,
      transactionUuid: orderId,
      successUrl: successUrl.toString(),
      failureUrl: new URL("/esewa/failure", baseUrl).toString(),
    });
    orders.set(orderId, {
      totalAmount: Number(form.total_amount), paid: false, reference: null, createdAt: Date.now(),
    });
    const inputs = Object.entries(form)
      .map(([key, value]) => `<input type="hidden" name="${escapeHtml(key)}" value="${escapeHtml(value)}">`)
      .join("\n");
    res.type("html").send(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Continue to eSewa</title>
      <form id="esewa-form" method="POST" action="${ESEWA_ENDPOINTS.test.form}">${inputs}
      <button>Continue to eSewa sandbox</button></form>
      <script>document.getElementById('esewa-form').submit();</script></html>`);
  });

  app.get("/esewa/success", async (req, res) => {
    const orderId = req.query.orderId;
    const order = typeof orderId === "string" ? orders.get(orderId) : undefined;
    if (!order || Date.now() - order.createdAt > lifetime) {
      res.status(404).type("text").send("Unknown or expired order. Start a new checkout.");
      return;
    }
    if (order.paid) {
      res.type("text").send(`Sandbox order ${orderId} already confirmed. Reference: ${order.reference}`);
      return;
    }
    try {
      // The amount comes from our saved order. Browser callback data is never proof of payment.
      const status = await checkStatus(config, {
        transactionUuid: orderId as string, totalAmount: order.totalAmount,
      });
      if (status.status !== "COMPLETE") {
        res.status(402).type("text").send(`Payment is not complete: ${status.status}. You can retry this page.`);
        return;
      }
      order.paid = true;
      order.reference = status.ref_id;
      res.type("text").send(`Sandbox order ${orderId} confirmed paid. Reference: ${status.ref_id}`);
    } catch {
      res.status(502).type("text").send("Payment could not be verified. Your order has not been marked paid. Retry this page shortly.");
    }
  });

  app.get("/esewa/failure", (_req, res) => {
    res.type("text").send("Payment was not confirmed. Return to / to try another sandbox checkout.");
  });
  return app;
}
