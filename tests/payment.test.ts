import { describe, expect, it } from "vitest";
import { buildPaymentForm } from "../src/payment";
import type { EsewaConfig, PaymentRequest } from "../src/types";

const config: EsewaConfig = {
  productCode: "EPAYTEST",
  secretKey: "8gBm/:&EnhH.1/q",
  environment: "test",
};

const baseRequest: PaymentRequest = {
  amount: 100,
  taxAmount: 10,
  transactionUuid: "order-42",
  successUrl: "https://example.com/success",
  failureUrl: "https://example.com/failure",
};

describe("buildPaymentForm", () => {
  it("sums amount + tax + charges into total_amount", () => {
    const form = buildPaymentForm(config, {
      ...baseRequest,
      productServiceCharge: 5,
      productDeliveryCharge: 2,
    });
    expect(form.total_amount).toBe("117.00");
    expect(form.amount).toBe("100.00");
    expect(form.tax_amount).toBe("10.00");
  });

  it("defaults optional charges to zero", () => {
    const form = buildPaymentForm(config, baseRequest);
    expect(form.total_amount).toBe("110.00");
    expect(form.product_service_charge).toBe("0.00");
    expect(form.product_delivery_charge).toBe("0.00");
  });

  it("carries the product code and signed field names through", () => {
    const form = buildPaymentForm(config, baseRequest);
    expect(form.product_code).toBe("EPAYTEST");
    expect(form.signed_field_names).toBe("total_amount,transaction_uuid,product_code");
  });

  it("produces a signature consistent with the signed total_amount", () => {
    const form = buildPaymentForm(config, baseRequest);
    // Changing total_amount (via tax) must change the signature — otherwise
    // a client could tamper with the price after signing.
    const formWithMoreTax = buildPaymentForm(config, { ...baseRequest, taxAmount: 20 });
    expect(form.signature).not.toBe(formWithMoreTax.signature);
  });

  it("rejects a non-positive amount", () => {
    expect(() => buildPaymentForm(config, { ...baseRequest, amount: 0 })).toThrow();
    expect(() => buildPaymentForm(config, { ...baseRequest, amount: -5 })).toThrow();
  });

  it("rejects an empty transaction UUID", () => {
    expect(() => buildPaymentForm(config, { ...baseRequest, transactionUuid: "  " })).toThrow();
  });
});
