import { generateSignature, SIGNED_FIELD_ORDER } from "./signature";
import type { EsewaConfig, EsewaFormFields, PaymentRequest } from "./types";

export const ESEWA_ENDPOINTS = {
  test: {
    form: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    status: "https://rc.esewa.com.np/api/epay/transaction/status/",
  },
  live: {
    form: "https://epay.esewa.com.np/api/epay/main/v2/form",
    status: "https://epay.esewa.com.np/api/epay/transaction/status/",
  },
} as const;

function round2(n: number): string {
  return n.toFixed(2);
}

/**
 * Builds the exact field set + signature eSewa's ePay v2 form POST requires.
 * Does not submit anything over the network — the caller renders these as
 * hidden form fields and POSTs them (or redirects) to `ESEWA_ENDPOINTS[env].form`.
 */
export function buildPaymentForm(config: EsewaConfig, req: PaymentRequest): EsewaFormFields {
  if (req.amount <= 0) {
    throw new Error("amount must be greater than 0");
  }
  if (!req.transactionUuid.trim()) {
    throw new Error("transactionUuid must not be empty");
  }

  const taxAmount = req.taxAmount ?? 0;
  const serviceCharge = req.productServiceCharge ?? 0;
  const deliveryCharge = req.productDeliveryCharge ?? 0;
  const totalAmount = req.amount + taxAmount + serviceCharge + deliveryCharge;

  const totalAmountStr = round2(totalAmount);
  const signature = generateSignature(
    totalAmountStr,
    req.transactionUuid,
    config.productCode,
    config.secretKey
  );

  return {
    amount: round2(req.amount),
    tax_amount: round2(taxAmount),
    total_amount: totalAmountStr,
    transaction_uuid: req.transactionUuid,
    product_code: config.productCode,
    product_service_charge: round2(serviceCharge),
    product_delivery_charge: round2(deliveryCharge),
    success_url: req.successUrl,
    failure_url: req.failureUrl,
    signed_field_names: SIGNED_FIELD_ORDER.join(","),
    signature,
  };
}
